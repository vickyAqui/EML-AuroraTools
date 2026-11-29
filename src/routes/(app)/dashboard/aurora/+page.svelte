<script lang="ts">
  import { untrack } from 'svelte'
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
  type SoundMap = Record<string, { category?: string; sounds?: unknown[] }>

  const SOUND_ID_PATTERN = /^[a-z0-9_]+$/
  const SOUNDS_PATH = 'kubejs/assets/aurora_vicky/'
  const SOUND_FILES_PATH = `${SOUNDS_PATH}sounds/`

  let { data }: PageProps = $props()
  let assets = $state<AssetRow[]>(untrack(() => data.assets))
  let manifest = $state<ManifestData | null>(untrack(() => data.manifest))
  let sounds = $state<SoundMap>(untrack(() => data.sounds ?? {}))
  let soundsError = $state(untrack(() => data.soundsError ?? ''))
  let error = $state(untrack(() => data.error ?? ''))
  let success = $state('')
  let publishProblems = $state<string[]>([])
  let busy = $state(false)
  let refreshing = $state(false)
  let search = $state('')

  const visibleAssets = $derived.by(() => {
    const term = search.trim().toLowerCase()
    if (!term) return assets
    return assets.filter((asset) =>
      `${asset.name} ${asset.assetName} ${asset.path} ${asset.type}`.toLowerCase().includes(term)
    )
  })

  let uploadFile = $state<File | null>(null)
  let uploadPath = $state('mods/')
  let uploadType = $state<'MOD' | 'CONFIG'>('MOD')
  let fileInput = $state<HTMLInputElement | null>(null)

  let soundId = $state('')
  let soundFile = $state<File | null>(null)
  let soundInput = $state<HTMLInputElement | null>(null)

  const soundIds = $derived(Object.keys(sounds).sort())
  const publishCount = $derived(buildPublishFiles().length)

  /** Mesmo nome de asset usado por `soundAssetName()` no painel. */
  function soundAssetName(id: string): string {
    return `${SOUND_FILES_PATH}${id}.ogg`
      .replace(/[^\w.-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
  }

  /** URL do resource pack gerado a cada upload. O plugin usa essa URL no /aurorasounds sync. */
  const packAsset = $derived(assets.find((asset) => asset.assetName === 'aurora_mortis_pack.zip'))

  /** Toca em tempo real para todos; o som já está no client via resource pack. */
  function liveCommand(id: string): string {
    return `/aurorasounds play ${id}`
  }

  function syncCommand(): string {
    return '/aurorasounds sync'
  }

  $effect(() => {
    assets = data.assets
    manifest = data.manifest
    sounds = data.sounds ?? {}
    soundsError = data.soundsError ?? ''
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

  async function sha1Of(file: File): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-1', await file.arrayBuffer())
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  }

  async function regeneratePack(): Promise<void> {
    busy = true
    error = ''
    success = ''
    try {
      const response = await fetch('/api/aurora/sounds/pack', { method: 'POST' })
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao gerar o resource pack.')
      await refresh(false)
      success = 'Resource pack regenerado. Rode /aurorasounds sync no servidor.'
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
    }
  }

  async function refresh(announce = true): Promise<void> {
    refreshing = true
    try {
      const response = await fetch('/api/aurora/assets')
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao listar os assets.')
      assets = body.assets as AssetRow[]
      manifest = body.manifest as ManifestData | null
      sounds = (body.sounds as SoundMap | undefined) ?? sounds
      soundsError = body.soundsError ?? ''
      error = ''
      if (announce) success = 'Lista atualizada.'
    } catch (err) {
      error = messageFrom(err)
    } finally {
      refreshing = false
    }
  }

  async function upload(): Promise<void> {
    if (!uploadFile) {
      error = 'Escolha um arquivo para enviar.'
      return
    }

    busy = true
    error = ''
    success = ''
    publishProblems = []

    try {
      const sha1 = await sha1Of(uploadFile)
      const form = new FormData()
      form.set('file', uploadFile, uploadFile.name)
      form.set('path', uploadPath)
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
    }
  }

  function isManagedSound(asset: AssetRow): boolean {
    return (
      (asset.path === SOUNDS_PATH && asset.name === 'sounds.json') ||
      (asset.path === SOUND_FILES_PATH && asset.name.toLowerCase().endsWith('.ogg'))
    )
  }

  async function remove(asset: AssetRow): Promise<void> {
    if (isManagedSound(asset)) {
      error = 'Sons da Aurora devem ser removidos na seção "Sons do Aurora".'
      return
    }
    if (!confirm(`Remover "${asset.name}" da release?`)) return

    busy = true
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
    }
  }

  async function uploadSound(): Promise<void> {
    const id = soundId.trim().toLowerCase()
    if (!SOUND_ID_PATTERN.test(id)) {
      error = 'ID inválido. Use letras minúsculas, números e _.'
      return
    }
    if (!soundFile) {
      error = 'Escolha um arquivo .ogg.'
      return
    }
    if (!soundFile.name.toLowerCase().endsWith('.ogg')) {
      error = 'Sons da Aurora precisam ser .ogg (não .mp3).'
      return
    }

    busy = true
    error = ''
    success = ''
    publishProblems = []

    try {
      const sha1 = await sha1Of(soundFile)
      const form = new FormData()
      form.set('id', id)
      form.set('file', soundFile, `${id}.ogg`)
      form.set('sha1', sha1)

      const response = await fetch('/api/aurora/sounds', { method: 'POST', body: form })
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao enviar o som.')

      sounds = body.sounds as SoundMap
      soundId = ''
      soundFile = null
      if (soundInput) soundInput.value = ''
      success = `Som ${id} enviado e resource pack atualizado. Rode /aurorasounds sync no servidor, depois /aurorasounds play ${id}.`
      await refresh(false)
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
    }
  }

  async function removeSound(id: string): Promise<void> {
    if (!confirm(`Remover o som "${id}" da release?`)) return

    busy = true
    error = ''
    success = ''

    try {
      const response = await fetch(`/api/aurora/sounds?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const body = await response.json()
      if (!response.ok || !body.success) throw new Error(body.message ?? 'Falha ao remover o som.')

      sounds = body.sounds as SoundMap
      success = `Som ${id} removido e resource pack atualizado. Rode /aurorasounds sync no servidor.`
      await refresh(false)
    } catch (err) {
      error = messageFrom(err)
    } finally {
      busy = false
    }
  }

  async function copyCommand(command: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(command)
      success = 'Comando copiado.'
    } catch {
      error = 'Não foi possível copiar. Selecione o texto manualmente.'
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

    busy = true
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
          <button class="secondary" onclick={() => refresh()} disabled={busy || refreshing}>
            <i class="fa-solid fa-rotate-right"></i>&nbsp;&nbsp;Atualizar lista
          </button>
        </div>
      </div>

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
                  {search ? 'Nenhum arquivo corresponde à busca.' : 'Nenhum asset encontrado.'}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="hint">O <code>modpack.json</code> é gerenciado pelo botão de publicação e não pode ser excluído aqui.</p>
    </section>

    <section class="section sounds">
      <div class="section-heading">
        <h3>Sons do Aurora <span class="count">{soundIds.length}</span></h3>
      </div>
      <p>
        Envie um <code>.ogg</code> com um ID simples. O painel publica o arquivo, gera o resource pack
        <code>aurora_mortis_pack.zip</code> e mantém o <code>sounds.json</code> com os eventos
        <code>aurora_mortis:&lt;id&gt;</code>. No servidor, use <code>/aurorasounds sync</code> para baixar o
        pack, salvar uma cópia na host e enviá-lo a todos. Depois <code>/aurorasounds play &lt;id&gt;</code>
        toca em tempo real, sem relançar o modpack.
      </p>

      {#if packAsset}
        <p class="hint">
          Resource pack: <code>{packAsset.url}</code> · SHA-1 <code>{packAsset.sha1.slice(0, 12)}</code>
        </p>
        <p>
          <button class="secondary" onclick={() => copyCommand(syncCommand())}>
            <i class="fa-solid fa-copy"></i>&nbsp;&nbsp;Copiar /aurorasounds sync
          </button>
          <button class="secondary" onclick={regeneratePack} disabled={busy || refreshing}>
            <i class="fa-solid fa-rotate"></i>&nbsp;&nbsp;Regenerar resource pack
          </button>
        </p>
      {/if}

      {#if soundsError}
        <p class="feedback error" role="alert">{soundsError}</p>
      {/if}

      {#if soundIds.length > 0}
        <ul class="sound-list">
          {#each soundIds as id (id)}
            <li>
              <div class="sound-command">
                <strong>Tocar agora</strong>
                <code>{liveCommand(id)}</code>
                <small>
                  No cliente o evento fica disponível como
                  <code>/playsound aurora_mortis:{id} master @a</code> assim que o resource pack for aplicado.
                </small>
              </div>
              <div class="sound-actions">
                <button class="secondary" onclick={() => copyCommand(liveCommand(id))}>
                  <i class="fa-solid fa-copy"></i>&nbsp;&nbsp;Copiar comando
                </button>
                <button class="secondary" onclick={() => copyCommand(`/playsound aurora_mortis:${id} master @a`)}>
                  <i class="fa-solid fa-copy"></i>&nbsp;&nbsp;Copiar /playsound
                </button>
                <button
                  class="secondary danger"
                  onclick={() => removeSound(id)}
                  disabled={busy}
                  aria-label={`Remover som ${id}`}
                >
                  <i class="fa-solid fa-trash"></i>
                </button>
              </div>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">Nenhum som publicado ainda.</p>
      {/if}

      <div class="form-grid">
        <label>
          <span>ID do som</span>
          <input type="text" bind:value={soundId} placeholder="entrada" />
        </label>
        <label>
          <span>Arquivo .ogg</span>
          <input
            bind:this={soundInput}
            type="file"
            accept=".ogg,audio/ogg"
            onchange={(e) => (soundFile = e.currentTarget.files?.[0] ?? null)}
          />
        </label>
      </div>
      <p class="hint">
        Para tocar <strong>agora, para quem já está no jogo</strong>, copie o comando acima e rode no console do
        servidor (ou no chat de quem tem permissão). Ele usa o Soundtrackplayer em modo <code>url</code>: o cliente
        baixa o áudio direto da release, sem resource pack, sem <code>/reload</code> e sem relançar o modpack.
        Clique em <strong>Publicar modpack.json</strong> para que jogadores que entrarem depois também recebam o arquivo.
      </p>
      <button class="primary" onclick={uploadSound} disabled={busy || !soundFile || !soundId}>
        <i class="fa-solid fa-volume-up"></i>&nbsp;&nbsp;{busy ? 'Enviando…' : 'Enviar som'}
      </button>
    </section>

    <section class="section">
      <h3>Enviar arquivo</h3>
      <div class="form-grid">
        <label>
          <span>Arquivo</span>
          <input bind:this={fileInput} type="file" onchange={(e) => (uploadFile = e.currentTarget.files?.[0] ?? null)} />
        </label>
        <label>
          <span>Caminho no jogo</span>
          <input type="text" bind:value={uploadPath} placeholder="mods/" />
        </label>
        <label>
          <span>Tipo</span>
          <select bind:value={uploadType}>
            <option value="MOD">MOD</option>
            <option value="CONFIG">CONFIG</option>
          </select>
        </label>
      </div>
      <p class="hint">
        MODs precisam estar em <code>mods/</code>. Para configurações e recursos do KubeJS use
        <code>config/</code>, <code>kubejs/assets/minecraft/…</code>, etc. Sons da Aurora usam a seção
        acima. O SHA-1 é calculado no navegador.
      </p>
      <button class="primary" onclick={upload} disabled={busy || !uploadFile}>
        <i class="fa-solid fa-upload"></i>&nbsp;&nbsp;{busy ? 'Enviando…' : 'Enviar arquivo'}
      </button>
    </section>

    <section class="section">
      <h3>Publicar modpack.json</h3>
      <p>
        O manifesto será montado com os {publishCount} arquivo(s) da release e publicado em
        <code>{data.baseUrl}/modpack.json</code>. Nada é alterado se a validação falhar.
      </p>
      <button class="primary publish" onclick={publish} disabled={busy || publishCount === 0}>
        <i class="fa-solid fa-paper-plane"></i>&nbsp;&nbsp;Publicar modpack.json ({publishCount})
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

    ul.problems {
      font-size: 13px;

      li {
        margin: 3px 0;
      }
    }

    ul.sound-list {
      border: 1px solid var(--hairline);
      border-radius: var(--radius-control);
      list-style: none;
      margin: 18px 0 0;
      padding: 0;

      li {
        align-items: center;
        border-bottom: 1px solid var(--hairline);
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        justify-content: space-between;
        padding: 10px 14px;

        &:last-child {
          border-bottom: 0;
        }

        code {
          color: var(--glacier);
          font-family: var(--font-mono);
          font-size: 12px;
        }
      }
    }

    div.sound-command {
      align-items: flex-start;
      display: flex;
      flex: 1 1 100%;
      flex-direction: column;
      gap: 4px;
      min-width: 0;

      code {
        overflow-wrap: anywhere;
      }

      small {
        color: var(--text-muted);
      }
    }

    div.sound-actions {
      display: flex;
      gap: 8px;

      button {
        margin: 0;
        min-height: 30px;
        padding: 5px 10px;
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
</style>
