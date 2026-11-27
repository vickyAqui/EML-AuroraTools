<script lang="ts">
  import type { PageProps } from './$types'
  import getEnv from '$lib/utils/env'
  import { l } from '$lib/stores/language'
  import { IUserStatus } from '$lib/utils/db'
  import UserManagement from '../../../../components/contents/UserManagement.svelte'
  import EditEMLAdminToolModal from '../../../../components/modals/EditEMLAdminToolModal.svelte'

  let { data = $bindable() }: PageProps = $props()

  const env = getEnv()

  let showEditAdminToolModal = $state(false)
  let selectedUserId = $state(data.users[0].id)

  function editAdminToolModal() {
    showEditAdminToolModal = true
  }
</script>

<svelte:head>
  <title>{$l.dashboard.emlatSettings.title} · Aurora Admin</title>
</svelte:head>

{#if showEditAdminToolModal}
  <EditEMLAdminToolModal bind:show={showEditAdminToolModal} />
{/if}

<h2>{$l.dashboard.emlatSettings.title}</h2>

<section class="section">
  <button class="secondary right" onclick={editAdminToolModal} aria-label="Edit EML AdminTool"><i class="fa-solid fa-pen"></i></button>
  <h3>{$l.dashboard.emlatSettings.info.title}</h3>

  <div class="container">
    <div>
      <p class="label">{$l.dashboard.emlatSettings.info.atName}</p>
      <p>{data.environment.name}</p>
    </div>

    <div>
      <p class="label">{$l.dashboard.emlatSettings.info.language}</p>
      <p>{$l.language}</p>
    </div>

    <div>
      <p class="label">{$l.dashboard.emlatSettings.info.pin}</p>
      <p><span class="pin">{data.environment.pin}</span></p>
    </div>

    <div>
      <p class="label">{$l.dashboard.emlatSettings.info.nbUsers}</p>
      <p>{data.users.length}</p>
    </div>
  </div>
</section>

<section class="section">
  <h3>{$l.dashboard.emlatSettings.userManagement.title}</h3>

  <div class="list-container">
    <div class="list">
      <p class="label">{$l.dashboard.emlatSettings.userManagement.users}</p>
      {#each data.users as u}
        {#if u.status === IUserStatus.ACTIVE}
          <button class="list" class:active={selectedUserId === u.id} onclick={() => (selectedUserId = u.id)}>
            {u.username}
          </button>
        {/if}
      {/each}

      <p class="label">{$l.dashboard.emlatSettings.userManagement.pendingUsers}</p>
      {#each data.users as u}
        {#if u.status === IUserStatus.PENDING}
          <button class="list" class:active={selectedUserId === u.id} onclick={() => (selectedUserId = u.id)}>
            {u.username}
          </button>
        {/if}
      {/each}

      <p class="label">{$l.dashboard.emlatSettings.userManagement.wrongPinUsers}</p>
      {#each data.users as u}
        {#if u.status === IUserStatus.SPAM}
          <button class="list" class:active={selectedUserId === u.id} onclick={() => (selectedUserId = u.id)}>
            {u.username}
          </button>
        {/if}
      {/each}

      <p class="label">{$l.dashboard.emlatSettings.userManagement.deletedUsers}</p>
      {#each data.users as u}
        {#if u.status === IUserStatus.DELETED}
          <button class="list" class:active={selectedUserId === u.id} onclick={() => (selectedUserId = u.id)}>
            {u.username}
          </button>
        {/if}
      {/each}
    </div>

    <div class="content-list">
      <UserManagement bind:selectedUserId {data} />
    </div>
  </div>
</section>

<style lang="scss">
  @use '../../../../../static/scss/dashboard.scss';
  @use '../../../../../static/scss/list.scss';

  div.splash {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    background-color: var(--surface-white);

    div {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: calc(100% - 100px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      background-color: var(--surface-white);
    }

    p {
      padding-top: 20px;
      z-index: 1100;
    }
  }

  span.pin {
    filter: blur(5px);
    transition: filter 0.3s;

    &:hover {
      filter: blur(0px);
    }
  }

  div.no-update {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-top: 30px;

    p {
      margin: 0;

      i {
        font-size: 20px;
        color: var(--status-error-color);
      }
    }
  }

  i.fa-solid.fa-star {
    cursor: help;
    font-size: 10px;
    color: var(--text-secondary);
  }

  div.updater {
    width: 100%;
    margin-top: 30px;
    display: flex;
    align-items: center;
    gap: 20px;

    p.release-name {
      font-size: 17px;
      margin-bottom: 3px;
    }

    p.release-date {
      font-size: 14px;
      color: var(--text-primary);
    }

    div.actions {
      display: flex;
      align-items: center;
      margin-left: auto;
      gap: 20px;

      button.secondary {
        margin-top: 0;
        display: inline-block;
      }

      p {
        margin: 0;
      }
    }

    img {
      width: 55px;
      height: 55px;
      border-radius: 50%;
      corner-shape: squircle;

      @supports not (corner-shape: squircle) {
        border-radius: 13px;
      }
    }
  }

  div.changelogs {
    margin-top: 20px;
    padding: 20px;
    border-radius: 5px;
    background: var(--surface-white);
    border: 1px solid var(--surface-secondary);
    height: 400px;
    overflow-y: auto;

    div.changelogs-in {
      max-width: 900px;
      margin: 0 auto;
    }
  }

  span.storage {
    display: inline-block;
    width: 200px;
    height: 1px;
    margin-bottom: 5px;
    background: var(--border-default);
    position: relative;
    margin-right: 10px;

    span.storage-progress {
      display: block;
      position: relative;
      height: 3px;
      top: -1px;
      background: var(--accent-color);
      border-radius: 3px;
    }
  }
</style>
