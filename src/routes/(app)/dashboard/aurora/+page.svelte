<script lang="ts">
  import { untrack } from 'svelte'
  import { invalidateAll } from '$app/navigation'
  import type { PageProps } from './$types'

  type AssetRow = {
    id: number
    name: string
    assetName: string
    size: number
    url: string
    path: string
    type: string
    sha1: string
    known: boolean
  }

  type ManifestFile = {
    name: string
    path: string
    url: string
    size?: number
    sha1?: string
    type?: string
  }

  type ManifestData = { files: ManifestFile[] }
  let { data }: PageProps = $props()
  let assets = $state<AssetRow[]>(untrack(() => data.assets))
  let manifest = $state<ManifestData | null>(untrack(() => data.manifest))
  let error = $state(untrack(() => data.error ?? ''))
  let success = $state('')
  let publishProblems = $state<string[]>([])
  let busy = $state(false)
  let busyAction = $state<'upload' | 'remove' | 'publish' | null>(null)
  let refreshing = $state(false)
  let search = $state('')
  let typeFilter = $state<'ALL' | 'MOD' | 'CONFIG' | 'UNKNOWN'>('ALL')
  let dragging = $state(false)

  function isManifestAsset(asset: AssetRow): boolean {
    return asset.assetName.toLowerCase() === 'modpack.json'
  }

  /** Arquivos que realmente entram no próximo modpack.json publicado. */
  const publishableAssets = $derived(assets.filter((asset) => asset.known && !isManifestAsset(asset)))
  /** Arquivos esquecidos pela publicação: sem caminho/tipo eles são ignorados em silêncio — avisamos aqui. */
  const excludedAssets = $derived(assets.filter((asset) => !asset.known && !isManifestAsset(asset)))
  const totalSize = $derived(assets.reduce((sum, asset) => sum + (asset.size || 0), 0))

  const visibleAssets = $derived.by(() => {
    let result = assets
    if (typeFilter === 'MOD' || typeFilter === 'CONFIG') {
      result = result.filter((asset) => asset.type === typeFilter)
    } else if (typeFilter === 'UNKNOWN') {
      result = result.filter((asset) => !asset.type)
    }
    const term = search.trim().toLowerCase()
    if (!term) return result
    return result.filter((asset) =>
      `${asset.name} ${asset.assetName} ${asset.path} ${asset.type}`.toLowerCase().includes(term)
    )
  })

  let uploadFile = $state<File | null>(null)
  let uploadPath = $state('mods/')
  let uploadType = $state<'MOD' | 'CONFIG'>('MOD')
  let fileInput = $state<HTMLInputElement | null>(null)

  const publishCount = $derived(buildPublishFiles().length)

  $effect(() => {
    assets = data.assets
    manifest = data.manifest
    error = data.error ?? ''
  })

  function messageFrom(err: unknown): string {
    return err instanceof Error && err.message ? err.message : 'Erro inesperado.'
  }

  function formatSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return '—'
    if (bytes < 1024) return `${bytes} B`
    const units = ['KB', 'MB', 'GB']
    let value = bytes / 1024
    let index = 0
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024
      index++
    }
    return `${value.toFixed(1)} ${units[index]}`
  }

  /** Recarrega a lista da release (usado pelo botão e depois de enviar/remover/publicar). */
  async function refresh(showMessage = true): Promise<void> {
    if (refreshing) return
    refreshing = true
    try {
      await invalidateAll()
      if (showMessage && !error) success = 'Lista atualizada com os arquivos da release.'
    } catch {
      error = 'Não foi possível atualizar a lista agora. Tente de novo em alguns segundos.'
    } finally {
      refreshing = false
    }
  }

  async function sha1Of(file: File): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-1', await file.arrayBuffer())
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  }

  function setUploadType(value: 'MOD' | 'CONFIG'): void {
    uploadType = value
    uploadPath = value === 'MOD' ? 'mods/' : 'config/'
  }

  function onFileChosen(event: Event): void {
    uploadFile = (event.currentTarget as HTMLInputElement).files?.[0] ?? null
  }

  function onDrop(event: DragEvent): void {
    event.preventDefault()
    dragging = false
    const file = event.dataTransfer?.files?.[0]
    if (!file) return
    uploadFile = file
    if (fileInput) {
      const transfer = new DataTransfer()
      transfer.items.add(file)
      fileInput.files = transfer.files
    }
  }

  async function upload(): Promise<void> {
    if (!uploadFile) {
      error = 'Escolha um arquivo para enviar.'
      return
    }

    // Valida aqui antes de gastar tempo calculando o SHA-1 de um arquivo grande à toa.
    const normalizedPath = uploadPath.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
    if (!normalizedPath) {
      error = 'Informe o caminho no jogo (ex.: mods/ ou config/). Sem caminho, o arquivo não entra no modpack.json.'
      return
    }
    if (uploadType === 'MOD' && normalizedPath !== 'mods') {
      error = 'MODs precisam estar em mods/. Para outros arquivos, troque o tipo para CONFIG.'
      return
    }
    if (uploadFile.name.toLowerCase() === 'modpack.json') {
      error = 'modpack.json não pode ser enviado aqui — ele é gerado pelo botão Publicar modpack.json.'
      return
    }

    busy = true
    busyAction = 'upload'
    error = ''
    success = ''
    publishProblems = []

    try {
      const sha1 = await sha1Of(uploadFile)
      const form = new FormData()
      form.set('file', uploadFile, uploadFile.name)
      form.set('path', `${normalizedPath}/`)
      form.set('type', uploadType)
      form.set('sha1', sha1)

      const response = await fetch('/api/aurora/upload', { method: 'POST', body: form })
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao enviar o arquivo.')

      success = `${uploadFile.name} enviado como ${body.asset.assetName}.`
      uploadFile = null
      if (fileInput) fileInput.value = ''
      await refresh(false)
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
      busyAction = null
    }
  }

  async function remove(asset: AssetRow): Promise<void> {
    if (!confirm(`Remover "${asset.name}" da release?`)) return

    busy = true
    busyAction = 'remove'
    error = ''
    success = ''

    try {
      const response = await fetch('/api/aurora/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: asset.id })
      })
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao remover o asset.')

      success = `${asset.name} removido da release.`
      await refresh(false)
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
      busyAction = null
    }
  }

  function buildPublishFiles(): ManifestFile[] {
    // O launcher usa entradas FOLDER para criar diretórios; preservamos as do manifesto atual.
    const folders = (manifest?.files ?? []).filter((file) => file.type === 'FOLDER')
    const uploaded = assets
      // Sem label e sem entrada no manifesto atual não sabemos onde o launcher deve gravar o arquivo.
      .filter((asset) => asset.known && asset.assetName.toLowerCase() !== 'modpack.json')
      .map((asset) => ({
        name: asset.name,
        path: asset.path,
        url: asset.url,
        size: asset.size,
        sha1: asset.sha1 || undefined,
        type: asset.type === 'MOD' || asset.type === 'CONFIG' ? asset.type : 'CONFIG'
      }))
    return [...folders, ...uploaded]
  }

  async function publish(): Promise<void> {
    const files = buildPublishFiles()
    if (files.length === 0) {
      error = 'Não há assets na release para publicar.'
      return
    }

    if (
      !confirm(
        `Publicar ${files.length} arquivo(s) no modpack.json? Os jogadores vão baixar exatamente esta lista.`
      )
    )
      return

    busy = true
    busyAction = 'publish'
    error = ''
    success = ''
    publishProblems = []

    try {
      const response = await fetch('/api/aurora/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ files })
      })
      const body = await response.json()
      if (!response.ok || !body.success) {
        publishProblems = Array.isArray(body.problems) ? body.problems : [body.message ?? 'Falha ao publicar.']
        error = 'O manifesto foi rejeitado. Corrija os problemas e tente novamente.'
        return
      }

      success = `${body.count} arquivo(s) publicados em modpack.json.`
      await refresh(false)
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
      busyAction = null
    }
  }
</script>

<svelte:head>
  <title>Aurora Admin · Aurora Studios</title>
</svelte:head>

<div class="aurora">
  <header class="hero">
    <h2>Aurora Admin</h2>
    <p>
      Painel oficial da Aurora para cuidar do modpack. Os arquivos ficam na release
      <code>{data.repo}</code> (<code>{data.tag}</code>) e o launcher continua baixando
      <code>modpack.json</code> direto do GitHub — sem disco persistente no servidor.
    </p>
    <p class="base-url"><i class="fa-solid fa-link"></i> {data.baseUrl}</p>
  </header>

  {#if data.forbidden}
    <section class="section">
      <p class="feedback error" role="alert">
        Você precisa da permissão <strong>Files Updater</strong> (ou ser administrador) para usar o Aurora Admin.
      </p>
    </section>
  {:else}
    {#if error}
      <p class="feedback error" role="alert">{error}</p>
    {/if}
    {#if success}
      <p class="feedback success" role="status">{success}</p>
    {/if}
    {#if publishProblems.length > 0}
      <ul class="problems" aria-label="Problemas de validação do manifesto">
        {#each publishProblems as problem}
          <li>{problem}</li>
        {/each}
      </ul>
    {/if}

    <section class="section">
      <div class="section-heading">
        <h3>Arquivos da release <span class="count">{assets.length}</span></h3>
        <div class="heading-actions">
          <input
            class="search"
            type="search"
            bind:value={search}
            placeholder="Buscar arquivo ou caminho"
            aria-label="Buscar arquivo ou caminho"
          />
          <select class="type-filter" bind:value={typeFilter} aria-label="Filtrar por tipo">
            <option value="ALL">Todos os tipos</option>
            <option value="MOD">Só MODs</option>
            <option value="CONFIG">Só CONFIG</option>
            <option value="UNKNOWN">Sem tipo</option>
          </select>
          <button class="secondary" onclick={() => refresh()} disabled={busy || refreshing}>
            <i class="fa-solid fa-rotate-right" class:spinning={refreshing}></i>&nbsp;&nbsp;{refreshing
              ? 'Atualizando…'
              : 'Atualizar lista'}
          </button>
        </div>
      </div>

      <div class="summary">
        <span><strong>{assets.length}</strong> arquivo(s) na release</span>
        <span><strong>{formatSize(totalSize)}</strong> no total</span>
        <span><strong>{publishableAssets.length}</strong> entram na próxima publicação</span>
        {#if search || typeFilter !== 'ALL'}
          <span class="muted">Mostrando {visibleAssets.length} deles</span>
        {/if}
      </div>

      {#if excludedAssets.length > 0}
        <p class="feedback warning" role="status">
          {excludedAssets.length} arquivo(s) ainda não entram no modpack.json porque não têm caminho/tipo:
          {excludedAssets.slice(0, 6).map((asset) => asset.name).join(', ')}{#if excludedAssets.length > 6}
            e mais {excludedAssets.length - 6}{/if}. Confira antes de publicar (reenvie marcando caminho e tipo).
        </p>
      {/if}

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tamanho</th>
              <th>Caminho / tipo</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {#each visibleAssets as asset (asset.id)}
              <tr>
                <td>
                  <a href={asset.url} target="_blank" rel="noreferrer">{asset.name}</a>
                  {#if asset.assetName !== asset.name}
                    <span class="muted">no GitHub: {asset.assetName}</span>
                  {/if}
                </td>
                <td>{formatSize(asset.size)}</td>
                <td>
                  <span class="badge">{asset.type || 'sem tipo'}</span>
                  <span class="path">{asset.path || 'raiz'}</span>
                  {#if isManifestAsset(asset)}
                    <span class="tag">gerado na publicação</span>
                  {:else if !asset.known}
                    <span class="tag warn">não entra na publicação</span>
                  {/if}
                  {#if asset.sha1}<span class="muted sha1">sha1 {asset.sha1.slice(0, 10)}…</span>{/if}
                </td>
                <td>
                  <button
                    class="secondary danger"
                    onclick={() => remove(asset)}
                    disabled={busy}
                    aria-label={`Remover ${asset.name}`}
                  >
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="4" class="muted">
                  {#if search || typeFilter !== 'ALL'}
                    Nenhum arquivo corresponde à busca ou ao filtro.
                    <button
                      class="secondary clear-filters"
                      onclick={() => {
                        search = ''
                        typeFilter = 'ALL'
                      }}
                    >
                      Limpar busca e filtro
                    </button>
                  {:else}
                    Nenhum asset encontrado.
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="hint">O <code>modpack.json</code> é gerenciado pelo botão de publicação e não pode ser excluído aqui.</p>
    </section>

    <section class="section">
      <h3>Enviar arquivo</h3>
      <div class="form-grid">
        <label
          class="dropzone"
          class:dragging
          ondragover={(e) => {
            e.preventDefault()
            dragging = true
          }}
          ondragleave={() => (dragging = false)}
          ondrop={onDrop}
        >
          <span>Arquivo <small class="muted">— ou arraste o arquivo aqui</small></span>
          <input bind:this={fileInput} type="file" onchange={onFileChosen} />
          {#if uploadFile}
            <span class="chosen-file">
              <i class="fa-solid fa-file-arrow-up"></i>
              {uploadFile.name} · {formatSize(uploadFile.size)}
            </span>
          {/if}
        </label>
        <label>
          <span>Caminho no jogo</span>
          <input type="text" bind:value={uploadPath} placeholder="mods/" />
        </label>
        <label>
          <span>Tipo</span>
          <select
            bind:value={uploadType}
            onchange={(e) => setUploadType(e.currentTarget.value as 'MOD' | 'CONFIG')}
          >
            <option value="MOD">MOD</option>
            <option value="CONFIG">CONFIG</option>
          </select>
        </label>
      </div>
      <p class="hint">
        MODs precisam estar em <code>mods/</code>. Para configurações e recursos do KubeJS use
        <code>config/</code>, <code>kubejs/assets/minecraft/…</code>, etc. Se já houver um arquivo com o
        mesmo nome na release, ele é substituído. O SHA-1 é calculado no navegador.
      </p>
      <button class="primary" onclick={upload} disabled={busy || !uploadFile}>
        <i class="fa-solid fa-upload"></i>&nbsp;&nbsp;{busyAction === 'upload' ? 'Enviando…' : 'Enviar arquivo'}
      </button>
    </section>

    <section class="section">
      <h3>Publicar modpack.json</h3>
      <p>
        O manifesto será montado com os {publishCount} arquivo(s) da release e publicado em
        <code>{data.baseUrl}/modpack.json</code>. Nada é alterado se a validação falhar.
      </p>
      <button class="primary publish" onclick={publish} disabled={busy || publishCount === 0}>
        <i class="fa-solid fa-paper-plane"></i>&nbsp;&nbsp;{busyAction === 'publish'
          ? 'Publicando…'
          : `Publicar modpack.json (${publishCount})`}
      </button>
    </section>
  {/if}
</div>

<style lang="scss">
  @use '../../../../../static/scss/dashboard.scss';

  .aurora {
    header.hero {
      border-bottom: 1px solid var(--hairline);
      margin-bottom: 26px;
      padding-bottom: 20px;

      h2 {
        margin-bottom: 8px;
      }

      p {
        color: var(--text-secondary);
        margin: 5px 0;
        max-width: 72ch;
      }

      p.base-url {
        color: var(--glacier);
        font-size: 12px;
      }
    }

    div.section-heading {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      justify-content: space-between;

      h3 {
        margin: 0;
      }

      span.count {
        background: var(--accent-soft-background);
        border: 1px solid rgba(127, 119, 221, 0.3);
        border-radius: 20px;
        color: var(--aurora-bright);
        font-size: 12px;
        margin-left: 6px;
        padding: 1px 9px;
        vertical-align: 2px;
      }
    }

    div.heading-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;

      button.secondary {
        margin: 0;
      }

      input.search {
        margin: 0;
        min-width: 240px;
        width: 260px;
      }
    }

    div.table-wrapper {
      border: 1px solid var(--hairline);
      border-radius: 12px;
      margin-top: 18px;
      max-height: 560px;
      max-width: 100%;
      overflow: auto;
    }

    table {
      border-collapse: separate;
      border-spacing: 0;
      width: 100%;

      th,
      td {
        border-bottom: 1px solid var(--hairline);
        padding: 10px 12px;
        text-align: left;
        vertical-align: top;
      }

      th {
        background: var(--surface-medium);
        color: var(--text-secondary);
        font-size: 12px;
        position: sticky;
        top: 0;
        z-index: 2;
      }

      tbody tr:hover td {
        background: var(--surface-hover-subtle);
      }

      td span {
        display: block;
      }
    }

    .badge {
      background: var(--accent-soft-background);
      border: 1px solid rgba(127, 119, 221, 0.3);
      border-radius: 5px;
      color: var(--aurora-bright);
      display: inline-block !important;
      font-size: 11px;
      font-weight: 600;
      margin-bottom: 3px;
      padding: 2px 8px;
    }

    .tag {
      border: 1px solid var(--hairline-strong);
      border-radius: 5px;
      color: var(--text-muted);
      display: inline-block !important;
      font-size: 11px;
      margin-bottom: 3px;
      padding: 1px 8px;

      &.warn {
        border-color: rgba(244, 196, 48, 0.45);
        color: var(--amber);
      }
    }

    div.summary {
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      font-size: 13px;
      gap: 6px 22px;
      margin-top: 14px;

      strong {
        color: var(--text-primary);
      }
    }

    .muted {
      color: var(--text-muted);
      font-size: 12px;
    }

    .sha1 {
      font-family: var(--font-mono);
    }

    div.form-grid {
      display: grid;
      gap: 15px;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      margin: 15px 0;

      label {
        display: flex;
        flex-direction: column;
        gap: 6px;

        span {
          color: var(--text-secondary);
          font-size: 13px;
        }
      }
    }

    p.hint {
      color: var(--text-secondary);
      font-size: 13px;
    }

    p.feedback,
    ul.problems {
      border-radius: var(--radius-control);
      border-left: 3px solid currentColor;
      margin-bottom: 16px;
      padding: 12px 16px;
    }

    p.feedback.error,
    ul.problems {
      background: var(--surface-danger-soft);
      color: var(--status-error-color);
    }

    p.feedback.success {
      background: var(--surface-success-soft);
      color: var(--management-success-text);
    }

    p.feedback.warning {
      background: var(--stats-warning-background);
      color: var(--dashboard-status-warning);
      margin-top: 14px;
    }

    button.clear-filters {
      margin-left: 10px;
      margin-top: 0;
      vertical-align: middle;
    }

    select.type-filter {
      margin-top: 0;
      min-width: 170px;
      width: auto;
    }

    label.dropzone {
      &.dragging {
        input[type='file'] {
          background-color: var(--field-hover);
          border-color: var(--glacier);
        }
      }

      span.chosen-file {
        color: var(--glacier);
        font-size: 13px;
      }
    }

    i.spinning {
      animation: aurora-spin 0.9s linear infinite;
    }

    @media (max-width: 640px) {
      div.heading-actions {
        width: 100%;

        input.search {
          flex: 1 1 160px;
          min-width: 0;
          width: auto;
        }

        select.type-filter {
          flex: 1 1 160px;
        }
      }
    }

    @media (prefers-reduced-motion: reduce) {
      i.spinning {
        animation: none;
      }
    }

    ul.problems {
      font-size: 13px;

      li {
        margin: 3px 0;
      }
    }

    button.publish {
      margin-top: 5px;
    }

    code {
      background: var(--surface-medium);
      border-radius: 4px;
      padding: 1px 5px;
    }
  }

  @keyframes aurora-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
