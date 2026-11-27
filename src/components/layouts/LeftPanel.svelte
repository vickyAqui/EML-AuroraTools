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
  <button class="toggle-left-panel" onclick={() => (leftPanelOpen = !leftPanelOpen)} aria-label="Toggle left panel">
    {#if leftPanelOpen}
      <i class="fa-solid fa-chevron-left"></i>
    {:else}
      <i class="fa-solid fa-chevron-right"></i>
    {/if}
  </button>

  <div class="toggle-left-panel"></div>

  <div class="hoverable"></div>

  <h1 class:collapsed={!leftPanelOpen}>
    <img src="/images/aurora-icon.png" alt="" />
    {#if leftPanelOpen}<span>Aurora Admin</span>{/if}
  </h1>

  <a href="/dashboard" class:active={page.url.pathname == '/dashboard'}><i class="fa-solid fa-house"></i>{$l.common.home}</a>
  {#if user.isAdmin}
    <a href="/dashboard/emlat-settings" class:active={page.url.pathname == '/dashboard/emlat-settings'}>
      <i class="fa-solid fa-gear"></i>{$l.leftPanel.settings}
    </a>
    <a href="/dashboard/profiles" class:active={page.url.pathname == '/dashboard/profiles'}>
      <i class="fa-solid fa-window-restore"></i>{$l.leftPanel.profiles}
    </a>
  {/if}

  {#if leftPanelOpen}
    <h4>{$l.leftPanel.features}</h4>
  {:else}
    <div class="h4"><hr style="border-color: var(--text-secondary); border-top: 0; position: relative; top: 5px;" /></div>
  {/if}

  {#if user.p_filesUpdater > 0 || user.isAdmin}
    <a href="/dashboard/aurora" class:active={page.url.pathname == '/dashboard/aurora'}>
      <i class="fa-solid fa-star"></i>Aurora Admin
    </a>
  {/if}

  {#if user.profilePermissions.length > 0 || user.isAdmin}
    <a href="/dashboard/files-updater" class:active={page.url.pathname == '/dashboard/files-updater'}>
      <i class="fa-solid fa-folder-open"></i>Arquivos
    </a>
  {/if}

  {#if leftPanelOpen}
    <button class="account" onclick={accountClick}>
      <i class="fa-solid fa-circle-user"></i>{user.username}<i class="fa-solid fa-caret-up"></i>
    </button>
  {:else}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="account closed" onclick={accountClick}>
      <i class="fa-solid fa-circle-user"></i>
    </button>
  {/if}

  {#if accountDropdownOpen}
    <div class="account-dropdown" id="account-dropdown" transition:slide={{ duration: 200 }}>
      <a href="/dashboard/account" class="account-settings" class:active={page.url.pathname == '/dashboard/account'}>
        <i class="fa-solid fa-gear"></i>{$l.leftPanel.settings}
      </a>
      <form method="POST" action="/dashboard?/logout" use:enhance={enhanceForm}>
        <button type="submit" class="account-logout"><i class="fa-solid fa-right-from-bracket"></i>{$l.leftPanel.logout}</button>
      </form>
    </div>
  {/if}
</nav>

<style lang="scss">
  nav {
    background: var(--surface-white);
    border-right: 1px solid var(--border-subtle);
    padding: 30px;
    position: fixed;
    left: 0;
    top: 0;
    width: 200px;
    height: 100%;
    transition: all 0.3s;

    &.closed {
      width: 46px;

      h1 {
        line-height: 1;
        max-height: 35px;
        margin-bottom: 35px;
        justify-content: flex-start;
        gap: 0;
      }

      a.account {
        width: 16px;

        i.fa-caret-up {
          display: none;
        }

        &:hover {
          color: var(--accent-hover-color);
          background: var(--surface-control-hover);
        }
      }
    }

    div.toggle-left-panel {
      width: 39px;
      height: 43px;
      background: var(--surface-white);
      position: absolute;
      right: 0;
    }

    div.hoverable {
      height: 100%;
      width: 39px;
      position: absolute;
      top: 0;
      right: -39px;
      z-index: -1;
    }

    button.toggle-left-panel {
      width: 39px;
      border: 1px solid var(--border-subtle);
      border-left: none;
      border-radius: 0 10px 10px 0;
      background: var(--surface-white);
      position: absolute;
      transition:
        right 0.3s,
        opacity 0.3s;
      right: 0;
    }

    &:hover button.toggle-left-panel,
    div.hoverable:hover button.toggle-left-panel,
    button.toggle-left-panel:hover {
      right: -39px;
    }
  }

  h1 {
    align-items: center;
    background: var(--surface-white);
    color: var(--text-primary);
    display: flex;
    font-size: 16px;
    gap: 10px;
    margin: 5px 0 40px 0;
    max-height: 42px;
    overflow: hidden;
    position: relative;
    transition: all 0.3s;
    white-space: nowrap;
    z-index: 100;

    img {
      border-radius: 6px;
      flex: 0 0 auto;
      height: 28px;
      width: 28px;
    }

    span {
      color: var(--text-primary);
      font-weight: 600;
      letter-spacing: 0.02em;
    }
  }

  h4 {
    color: var(--text-secondary);
    margin-top: 30px;
    font-size: 14px;
  }

  div.h4 {
    height: 21px;
    color: var(--text-secondary);
    margin-top: 30px;
    margin-bottom: 18.6px;
    font-size: 14px;
  }

  a {
    display: block;
    margin-top: 10px;
    border-bottom: none;
    color: var(--text-primary);
    border-radius: 5px;
    padding: 10px 15px !important;
    font-size: 14px;
    position: relative;
    overflow: hidden;
    white-space: nowrap;

    &:hover,
    &.active:hover {
      color: var(--accent-hover-color);
      background: var(--surface-control-hover);
    }

    &.active {
      background: var(--accent-soft-background);
      box-shadow: inset 3px 0 0 var(--accent-color);
      color: var(--text-primary);
    }

    i.fa-solid {
      display: inline-block;
      margin-right: 15px;
      height: 16px;
      width: 16px;
    }

    i.fa-solid.fa-caret-up {
      padding: 14px 15px 13px 15px;
      margin-right: 0;
      position: absolute;
      right: 0;
      top: 0;
      border-radius: 5px;
      transition: all 0.2s ease;
      width: auto;
      height: 14px;
    }

    &.account:hover {
      color: var(--text-primary);

      i.fa-caret-up {
        color: var(--accent-hover-color);
        background: var(--surface-control-hover);
      }
    }
  }

  button.account {
    display: block;
    margin-top: 10px;
    border-bottom: none;
    color: var(--text-primary);
    background: var(--transparent-color);
    border-radius: 5px;
    padding: 10px 15px;
    font-size: 14px;
    overflow: hidden;
    white-space: nowrap;
    position: absolute;
    bottom: 90px;
    width: 200px;
    text-align: left;
    height: 41px;

    &.closed {
      width: 46px;
      padding: 10px 15px 10px 15px;

      i.fa-caret-up {
        display: none;
      }

      &:hover {
        color: var(--accent-hover-color);
        background: var(--surface-control-hover);
      }
    }

    i.fa-solid.fa-caret-up {
      padding: 14px 15px 13px 15px;
      margin-right: 0;
      position: absolute;
      right: 0;
      top: 0;
      border-radius: 5px !important;
      transition: all 0.2s ease;
      width: auto;
      height: 14px;
    }

    &.account:hover {
      color: var(--text-primary);

      i.fa-caret-up {
        color: var(--accent-hover-color);
        background: var(--surface-control-hover);
      }
    }

    &.active {
      background: var(--accent-soft-background);
      box-shadow: inset 3px 0 0 var(--accent-color);
      color: var(--text-primary);
    }

    i.fa-solid {
      display: inline-block;
      margin-right: 15px;
      height: 16px;
      width: 16px;
    }
  }

  div.account-dropdown {
    overflow-y: hidden;
    border-radius: 5px;
    transition:
      opacity 0.2s,
      height 0.2s ease,
      display 0s;
    background: var(--surface-white);
    padding: 10px;
    border: 1px solid var(--border-subtle);
    z-index: 100;
    position: absolute;
    width: 178px;
    bottom: 142px;
    box-shadow: 0 0 20px var(--shadow-raised-surface);

    > a:nth-of-type(1) {
      margin-top: 0;
    }

    button.account-logout {
      display: block;
      margin-top: 10px;
      border-bottom: none;
      color: var(--text-primary);
      background: var(--transparent-color);
      border-radius: 5px;
      padding: 10px 15px;
      font-size: 14px;
      overflow: hidden;
      white-space: nowrap;
      position: relative;
      width: 178px;
      text-align: left;
      height: 41px;
      color: var(--status-error-color);

      &:hover {
        background: var(--surface-danger-soft);
      }

      i.fa-solid {
        display: inline-block;
        margin-right: 15px;
        height: 16px;
        width: 16px;
      }
    }
  }
</style>
