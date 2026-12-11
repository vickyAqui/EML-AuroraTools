<script lang="ts">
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

<header class="page-head">
  <p class="kicker">Painel da equipe</p>
  <h2>Bem-vinda, {user.username}</h2>
  <p class="intro">Publique o modpack e cuide dos arquivos do servidor. Tudo acontece na release <code>modpack</code>.</p>
</header>

<div class="status-strip">
  <div>
    <span class="label">Armazenamento</span>
    <span class="value"><i class="fa-brands fa-github"></i> GitHub Releases</span>
  </div>
  <div>
    <span class="label">Perfil do launcher</span>
    <span class="value">aurora-studios</span>
  </div>
  <div>
    <span class="label">Horário do servidor</span>
    <span class="value time">{displayTime} <small>{data.timeInfo.zone}</small></span>
  </div>
</div>

{#if user.p_filesUpdater > 0 || user.isAdmin}
  <a class="main-action" href="/dashboard/aurora">
    <i class="fa-solid fa-star"></i>
    <span class="text">
      <strong>Aurora Admin</strong>
      <small>Envie mods e configurações, depois publique o modpack.json da release.</small>
    </span>
    <span class="go">Abrir painel</span>
  </a>
{/if}

<div class="shortcuts">
  {#if user.profilePermissions.length > 0 || user.isAdmin}
    <a href="/dashboard/files-updater">
      <i class="fa-solid fa-folder-open"></i>
      <span><strong>Arquivos</strong><small>Confira o que está publicado por perfil.</small></span>
    </a>
  {/if}

  {#if user.isAdmin}
    <a href="/dashboard/profiles">
      <i class="fa-solid fa-window-restore"></i>
      <span><strong>Perfis</strong><small>Configure os perfis usados pelo launcher.</small></span>
    </a>

    <a href="/dashboard/emlat-settings">
      <i class="fa-solid fa-users-gear"></i>
      <span><strong>Equipe</strong><small>Usuários, PIN e permissões de acesso.</small></span>
    </a>
  {/if}

  <a href="/dashboard/account">
    <i class="fa-solid fa-circle-user"></i>
    <span><strong>Minha conta</strong><small>Trocar usuário, senha, PIN ou tema.</small></span>
  </a>
</div>

<style lang="scss">
  header.page-head {
    margin-bottom: 30px;

    p.kicker {
      color: var(--glacier);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      margin-bottom: 8px;
    }

    h2 {
      margin-bottom: 10px;
    }

    p.intro {
      color: var(--text-secondary);
      margin: 0;
      max-width: 62ch;
    }
  }

  div.status-strip {
    border-bottom: 1px solid var(--hairline);
    border-top: 1px solid var(--hairline);
    display: flex;
    flex-wrap: wrap;
    gap: 12px 40px;
    padding: 18px 0;

    > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 170px;
    }

    span.label {
      color: var(--text-muted);
      font-size: 11px;
    }

    span.value {
      align-items: center;
      display: flex;
      font-size: 14px;
      font-weight: 500;
      gap: 8px;

      i {
        color: var(--glacier);
      }
    }

    small {
      color: var(--text-muted);
      font-size: 11px;
      font-weight: 400;
    }

    span.time {
      font-variant-numeric: tabular-nums;
    }
  }

  a.main-action {
    align-items: center;
    background: linear-gradient(100deg, rgba(127, 119, 221, 0.22), rgba(13, 10, 46, 0.5));
    border: 1px solid rgba(127, 119, 221, 0.4);
    border-left: 3px solid var(--aurora);
    border-radius: 12px;
    color: var(--starlight);
    display: flex;
    gap: 18px;
    margin-top: 32px;
    padding: 22px 24px;
    text-decoration: none;
    transition: border-color 0.16s ease, background-color 0.16s ease;

    &:hover {
      background: linear-gradient(100deg, rgba(127, 119, 221, 0.32), rgba(13, 10, 46, 0.6));
      border-color: rgba(168, 155, 255, 0.6);
      border-left-color: var(--glacier);
    }

    > i {
      color: var(--glacier);
      font-size: 22px;
    }

    span.text {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 17px;
        font-weight: 600;
      }

      small {
        color: var(--text-secondary);
        font-size: 13px;
      }
    }

    span.go {
      color: var(--glacier);
      font-size: 13px;
      font-weight: 600;
    }
  }

  div.shortcuts {
    display: grid;
    gap: 0 32px;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    margin-top: 24px;

    a {
      align-items: center;
      border-bottom: 1px solid var(--hairline);
      color: var(--text-primary);
      display: flex;
      gap: 14px;
      padding: 16px 4px;
      text-decoration: none;

      &:hover {
        background: var(--field);
      }

      i {
        color: var(--aurora-bright);
        font-size: 16px;
        width: 20px;
      }

      span {
        display: flex;
        flex-direction: column;
      }

      strong {
        font-size: 14px;
        font-weight: 600;
      }

      small {
        color: var(--text-muted);
        font-size: 12px;
      }
    }
  }

  @media (max-width: 700px) {
    a.main-action {
      align-items: flex-start;
      flex-wrap: wrap;

      span.go {
        margin-left: 40px;
      }
    }
  }
</style>
