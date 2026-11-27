<script lang="ts">
  import { setContext, type Snippet } from 'svelte'
  import type { LayoutData } from './$types'
  import LeftPanel from '../../../components/layouts/LeftPanel.svelte'
  import Footer from '../../../components/layouts/Footer.svelte'
  import getEnv from '$lib/utils/env'
  import { applyThemePreference } from '$lib/utils/theme'
  import UploadWidget from '../../../components/layouts/UploadWidget.svelte'
  import { customLoaderUploader, filesUpdaterUploader } from '$lib/stores/upload.svelte'

  interface Props {
    data: LayoutData
    children?: Snippet
  }

  let { data, children }: Props = $props()

  setContext('user', data.user)

  // Keep <html> in sync with the saved preference on client-side navigation (e.g. right after login)
  $effect(() => applyThemePreference(data.user.theme))

  const env = getEnv()

  let leftPanelOpen = $state(true)
</script>

<UploadWidget uploader={filesUpdaterUploader} />
<UploadWidget uploader={customLoaderUploader} />

<div class="container">
  <div class="nav" class:closed={!leftPanelOpen}>
    <LeftPanel bind:leftPanelOpen />
  </div>

  <div class="content" class:full-width={!leftPanelOpen}>
    {@render children?.()}
    <Footer />
  </div>
</div>

<style lang="scss">
  div.container {
    display: flex;
    flex-direction: row;
    min-height: 100vh;
  }

  div.nav {
    flex: 0 0 248px;
    transition: flex-basis 0.24s ease;
    width: 248px;

    &.closed {
      flex-basis: 76px;
      width: 76px;
    }
  }

  div.content {
    flex: 1;
    margin: 0 auto;
    max-width: 1360px;
    min-width: 0;
    padding: 46px 52px 24px;
    position: relative;
    width: 100%;

    &.full-width {
      max-width: none;
    }
  }

  @media (max-width: 900px) {
    div.content {
      padding: 32px 24px 20px;
    }
  }
</style>
