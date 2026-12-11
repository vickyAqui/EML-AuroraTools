<script lang="ts">
  import { page } from '$app/state'
  import { l } from '$lib/stores/language'
  import { sleep } from '$lib/utils/utils'
  import { slide } from 'svelte/transition'
  import getUser from '$lib/utils/user'
  import { applyAction, enhance } from '$app/forms'
  import type { SubmitFunction } from '@sveltejs/kit'
  import { addNotification } from '$lib/stores/notifications'
  import type { NotificationCode } from '$lib/utils/notifications'

  interface Props {
    leftPanelOpen?: boolean
  }

  let { leftPanelOpen = $bindable(true) }: Props = $props()

  const user = getUser()

  let accountDropdownOpen = $state(false)
  async function accountClick() {
    if (!accountDropdownOpen) {
      await sleep(200)
      accountDropdownOpen = true
    }
  }

  const enhanceForm: SubmitFunction = () => {
    return async ({ result, update }) => {
      await update({ reset: false })
      if (result.type === 'failure') {
        const message = $l.notifications[result.data?.failure as NotificationCode] ?? $l.notifications.INTERNAL_SERVER_ERROR
        addNotification('ERROR', message)
      }

      await applyAction(result)
    }
  }
</script>

<svelte:body onclick={() => (accountDropdownOpen = false)} />

<nav class:closed={!leftPanelOpen}>
  <div class="brand">
    <img src="/images/aurora-icon.png" alt="" />
    <span>Aurora Admin</span>
  </div>

  <div class="links">
    <a href="/dashboard" class:active={page.url.pathname == '/dashboard'} aria-label="Início">
      <i class="fa-solid fa-house"></i><span>Início</span>
    </a>

    {#if user.isAdmin}
      <a
        href="/dashboard/emlat-settings"
        class:active={page.url.pathname == '/dashboard/emlat-settings'}
        aria-label="Configurações da equipe"
      >
        <i class="fa-solid fa-users-gear"></i><span>Equipe</span>
      </a>
      <a
        href="/dashboard/profiles"
        class:active={page.url.pathname == '/dashboard/profiles'}
        aria-label="Perfis do launcher"
      >
        <i class="fa-solid fa-window-restore"></i><span>Perfis</span>
      </a>
    {/if}

    <div class="divider"></div>

    {#if user.p_filesUpdater > 0 || user.isAdmin}
      <a href="/dashboard/aurora" class:active={page.url.pathname == '/dashboard/aurora'} aria-label="Aurora Admin">
        <i class="fa-solid fa-star"></i><span>Aurora Admin</span>
      </a>
    {/if}

    {#if user.profilePermissions.length > 0 || user.isAdmin}
      <a
        href="/dashboard/files-updater"
        class:active={page.url.pathname == '/dashboard/files-updater'}
        aria-label="Arquivos"
      >
        <i class="fa-solid fa-folder-open"></i><span>Arquivos</span>
      </a>
    {/if}
  </div>

  <button class="collapse" onclick={() => (leftPanelOpen = !leftPanelOpen)} aria-label="Recolher ou expandir o menu">
    <i class="fa-solid" class:fa-chevron-left={leftPanelOpen} class:fa-chevron-right={!leftPanelOpen}></i>
  </button>

  <div class="account-area">
    {#if accountDropdownOpen}
      <div class="account-dropdown" transition:slide={{ duration: 180 }}>
        <a href="/dashboard/account" class:active={page.url.pathname == '/dashboard/account'}>
          <i class="fa-solid fa-user-gear"></i><span>Minha conta</span>
        </a>
        <form method="POST" action="/dashboard?/logout" use:enhance={enhanceForm}>
          <button type="submit" class="logout">
            <i class="fa-solid fa-right-from-bracket"></i><span>Sair</span>
          </button>
        </form>
      </div>
    {/if}

    <button class="account" onclick={accountClick} aria-label="Abrir menu da conta">
      <i class="fa-solid fa-circle-user"></i>
      <span class="username">{user.username}</span>
      <i class="fa-solid fa-chevron-up"></i>
    </button>
  </div>
</nav>

<style lang="scss">
  nav {
    backdrop-filter: blur(18px) saturate(140%);
    background: var(--surface-white);
    border-right: 1px solid var(--hairline);
    display: flex;
    flex-direction: column;
    height: 100%;
    left: 0;
    padding: 24px 14px 18px;
    position: fixed;
    top: 0;
    transition: width 0.24s ease;
    width: 248px;
    z-index: 10;

    &.closed {
      width: 76px;

      .brand span,
      .links a span,
      .account .username,
      .account > i.fa-chevron-up {
        display: none;
      }

      .brand img,
      .links a,
      .account {
        justify-content: center;
      }

      .links a i,
      .account i {
        margin-right: 0;
      }

      .collapse {
        align-self: center;
      }

      div.account-dropdown {
        width: 210px;
      }
    }
  }

  /* No celular a barra vira uma trilha só de ícones: o conteúdo ganha a largura da tela. */
  @media (max-width: 900px) {
    nav {
      padding: 20px 10px 14px;
      width: 76px;

      .brand span,
      .links a span,
      .account .username,
      .account > i.fa-chevron-up {
        display: none;
      }

      .brand img,
      .links a,
      .account {
        justify-content: center;
      }

      .links a i,
      .account i {
        margin-right: 0;
      }

      .links a {
        padding: 9px 6px;
      }

      button.collapse {
        display: none;
      }

      div.account-dropdown {
        width: 210px;
      }
    }
  }

  div.brand {
    align-items: center;
    display: flex;
    gap: 10px;
    margin-bottom: 30px;
    padding: 0 8px;

    img {
      border-radius: 8px;
      flex: 0 0 auto;
      height: 32px;
      width: 32px;
    }

    span {
      color: var(--starlight);
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.01em;
      white-space: nowrap;
    }
  }

  div.links {
    display: flex;
    flex-direction: column;
    gap: 4px;

    a {
      align-items: center;
      background: transparent;
      border: 1px solid transparent;
      border-radius: var(--radius-control);
      color: var(--text-secondary);
      display: flex;
      font-size: 13px;
      font-weight: 500;
      gap: 12px;
      min-height: 40px;
      padding: 9px 12px;
      text-decoration: none;
      white-space: nowrap;

      i {
        color: var(--text-muted);
        font-size: 15px;
        width: 18px;
      }

      &:hover {
        background: var(--field-hover);
        color: var(--starlight);
      }

      &.active {
        background: var(--accent-soft-background);
        border-color: rgba(127, 119, 221, 0.3);
        box-shadow: inset 2px 0 0 var(--aurora);
        color: var(--starlight);

        i {
          color: var(--glacier);
        }
      }
    }
  }

  div.divider {
    background: var(--hairline);
    height: 1px;
    margin: 16px 10px 12px;
  }

  button.collapse {
    align-self: flex-end;
    background: transparent;
    border-color: transparent;
    color: var(--text-muted);
    margin: 14px 6px 0;
    min-height: 30px;
    padding: 6px 10px;

    &:hover {
      background: var(--field-hover);
      color: var(--starlight);
    }
  }

  div.account-area {
    margin-top: auto;
    position: relative;
  }

  button.account {
    background: var(--field);
    border-color: var(--hairline);
    color: var(--text-primary);
    justify-content: flex-start;
    width: 100%;

    i.fa-circle-user {
      color: var(--glacier);
      font-size: 16px;
      margin-right: 10px;
    }

    span.username {
      flex: 1;
      overflow: hidden;
      text-align: left;
      text-overflow: ellipsis;
    }

    > i.fa-chevron-up {
      color: var(--text-muted);
      font-size: 10px;
    }
  }

  div.account-dropdown {
    backdrop-filter: blur(18px);
    background: var(--surface-medium);
    border: 1px solid var(--hairline-strong);
    border-radius: var(--radius-control);
    bottom: calc(100% + 8px);
    box-shadow: 0 12px 32px var(--shadow-raised-surface);
    left: 0;
    overflow: hidden;
    padding: 6px;
    position: absolute;
    width: 100%;
    z-index: 20;

    a,
    button.logout {
      align-items: center;
      background: transparent;
      border: 0;
      border-radius: 7px;
      color: var(--text-primary);
      display: flex;
      font-size: 13px;
      gap: 10px;
      min-height: 36px;
      padding: 8px 10px;
      text-align: left;
      text-decoration: none;
      width: 100%;

      i {
        color: var(--text-muted);
        width: 16px;
      }

      &:hover,
      &.active {
        background: var(--field-hover);
      }
    }

    button.logout {
      color: var(--rose);

      i {
        color: var(--rose);
      }
    }

    form {
      margin: 0;
    }
  }
</style>
