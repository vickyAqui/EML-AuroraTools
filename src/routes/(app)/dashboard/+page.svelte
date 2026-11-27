<script lang="ts">
  import { l } from '$lib/stores/language'
  import getUser from '$lib/utils/user'
  import type { PageProps } from './$types'
  import { onDestroy, onMount } from 'svelte'

  let { data }: PageProps = $props()

  const user = getUser()

  let displayTime = $state('')
  let interval: ReturnType<typeof setInterval>

  const timeDelta = data.timeInfo.time - Date.now()
  const clockFormatter = createDateFormatter({
    timeZone: data.timeInfo.zone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  function createDateFormatter(options: Intl.DateTimeFormatOptions) {
    try {
      return new Intl.DateTimeFormat('pt-BR', options)
    } catch {
      return new Intl.DateTimeFormat('en', options)
    }
  }

  function updateClock() {
    displayTime = clockFormatter.format(new Date(Date.now() + timeDelta))
  }
  updateClock()

  onMount(() => {
    interval = setInterval(updateClock, 1000)
  })

  onDestroy(() => {
    clearInterval(interval)
  })
</script>

<svelte:head>
  <title>Aurora Admin · Aurora Studios</title>
</svelte:head>

<header class="hero">
  <img src="/images/aurora-icon.png" alt="" />
  <div>
    <p class="eyebrow">Aurora Studios · Painel da equipe</p>
    <h2>Bem-vinda, {user.username} ✦</h2>
    <p>Publique o modpack e cuide dos arquivos do servidor. Tudo acontece no GitHub Releases.</p>
  </div>
</header>

<div class="quick-grid">
  <a class="quick-card featured" href="/dashboard/aurora">
    <i class="fa-solid fa-star"></i>
    <h3>Aurora Admin</h3>
    <p>Envie mods e configurações, depois publique o <code>modpack.json</code> da release.</p>
    <span class="go">Abrir painel <i class="fa-solid fa-arrow-right"></i></span>
  </a>

  {#if user.profilePermissions.length > 0 || user.isAdmin}
    <a class="quick-card" href="/dashboard/files-updater">
      <i class="fa-solid fa-folder-open"></i>
      <h3>Arquivos</h3>
      <p>Confira os arquivos publicados por perfil do jogo.</p>
      <span class="go">Ver arquivos <i class="fa-solid fa-arrow-right"></i></span>
    </a>
  {/if}

  {#if user.isAdmin}
    <a class="quick-card" href="/dashboard/profiles">
      <i class="fa-solid fa-window-restore"></i>
      <h3>Perfis</h3>
      <p>Configure os perfis usados pelo launcher.</p>
      <span class="go">Gerenciar <i class="fa-solid fa-arrow-right"></i></span>
    </a>

    <a class="quick-card" href="/dashboard/emlat-settings">
      <i class="fa-solid fa-users-gear"></i>
      <h3>Equipe</h3>
      <p>Usuários, PIN e permissões de acesso.</p>
      <span class="go">Gerenciar <i class="fa-solid fa-arrow-right"></i></span>
    </a>
  {/if}

  <a class="quick-card" href="/dashboard/account">
    <i class="fa-solid fa-circle-user"></i>
    <h3>Minha conta</h3>
    <p>Trocar usuário, senha, PIN ou tema do painel.</p>
    <span class="go">Abrir conta <i class="fa-solid fa-arrow-right"></i></span>
  </a>
</div>

<div class="info-row">
  <div class="info-card">
    <p class="label">{$l.dashboard.time}</p>
    <p class="time">{displayTime}</p>
    <p class="zone">{data.timeInfo.zone}</p>
  </div>
  <div class="info-card">
    <p class="label">Armazenamento do modpack</p>
    <p class="value"><i class="fa-brands fa-github"></i> GitHub Releases</p>
    <p class="zone">O launcher baixa o modpack direto da release <code>modpack</code>.</p>
  </div>
</div>

<style lang="scss">
  header.hero {
    align-items: center;
    background:
      radial-gradient(circle at 12% 15%, rgba(102, 210, 234, 0.2), transparent 45%),
      linear-gradient(135deg, #06041c 0%, #151141 55%, #0d0a2e 100%);
    border: 1px solid rgba(127, 119, 221, 0.32);
    border-radius: 18px;
    display: flex;
    gap: 22px;
    margin-bottom: 25px;
    padding: 28px 32px;

    img {
      border-radius: 12px;
      flex: 0 0 auto;
      height: 64px;
      width: 64px;
    }

    p {
      margin: 4px 0;
      max-width: 760px;
    }

    p.eyebrow {
      color: #66d2ea;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    h2 {
      color: #f3f0ff;
      font-size: 26px;
      margin: 4px 0 2px;
    }

    p:last-child {
      color: var(--text-secondary);
      font-size: 14px;
    }
  }

  div.quick-grid {
    display: grid;
    gap: 18px;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }

  a.quick-card {
    background: var(--surface-white);
    border: 1px solid var(--border-subtle);
    border-bottom: none;
    border-radius: 14px;
    color: var(--text-primary);
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 175px;
    padding: 22px;
    transition:
      border-color 0.2s,
      box-shadow 0.2s,
      transform 0.2s;

    &:hover {
      border-color: rgba(127, 119, 221, 0.5);
      box-shadow: 0 8px 24px rgba(127, 119, 221, 0.22);
      transform: translateY(-2px);
    }

    &.featured {
      background: linear-gradient(140deg, rgba(127, 119, 221, 0.24), rgba(13, 10, 46, 0.82));
      border-color: rgba(127, 119, 221, 0.45);
    }

    > i.fa-solid {
      color: #8a80de;
      font-size: 24px;
    }

    &.featured > i.fa-solid {
      color: #66d2ea;
    }

    h3 {
      color: var(--text-primary);
      font-size: 17px;
      margin: 0;
    }

    p {
      color: var(--text-secondary);
      flex: 1;
      font-size: 13px;
      line-height: 1.5;
      margin: 0;
    }

    code {
      background: rgba(255, 255, 255, 0.08);
      border-radius: 4px;
      color: #66d2ea;
      padding: 1px 4px;
    }

    span.go {
      color: #a6a0d6;
      font-size: 12px;
      font-weight: 600;
    }
  }

  div.info-row {
    display: flex;
    flex-wrap: wrap;
    gap: 18px;
    margin-top: 25px;
  }

  div.info-card {
    background: var(--surface-white);
    border: 1px solid var(--border-subtle);
    border-radius: 14px;
    flex: 1 1 240px;
    padding: 20px 22px;

    p {
      margin: 0;
    }

    p.label {
      color: var(--text-muted);
      font-size: 12px;
      margin: 0;
    }

    p.time {
      font-size: 26px;
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      text-align: center;
    }

    p.value {
      align-items: center;
      display: flex;
      font-size: 16px;
      font-weight: 600;
      gap: 8px;

      i {
        color: #66d2ea;
      }
    }

    p.zone {
      color: var(--text-muted);
      font-size: 12px;
      margin-top: 6px;
    }

    code {
      color: #a6a0d6;
    }
  }

  @media (max-width: 720px) {
    header.hero {
      align-items: flex-start;
      flex-direction: column;
      padding: 22px;
    }
  }
</style>
