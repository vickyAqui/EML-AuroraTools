<script lang="ts">
  import { fade } from 'svelte/transition'

  interface Props {
    size?: 's' | 'ms' | 'm' | 'ml' | 'l'
    show: boolean
    translateX?: string
    children?: import('svelte').Snippet
  }

  let { size = 'm', show = $bindable(), translateX = '0', children }: Props = $props()
</script>

<svelte:body
  onkeydown={(e) => {
    if (e.key === 'Escape') show = false
  }}
/>

<div class="modal-background" transition:fade={{ duration: 140 }}>
  <div class={'modal size-' + size} style="transform: translateX({translateX})" role="dialog" aria-modal="true">
    <button class="close" onclick={() => (show = false)} aria-label="Fechar">
      <i class="fa-solid fa-xmark"></i>
    </button>
    {@render children?.()}
  </div>
</div>

<style lang="scss">
  @use '../../../static/scss/modals.scss';

  div.modal-background {
    align-items: center;
    backdrop-filter: blur(8px);
    background: var(--overlay-modal);
    display: flex;
    inset: 0;
    justify-content: center;
    overflow: hidden;
    padding: 24px;
    position: fixed;
    z-index: 2000;
  }

  div.modal {
    backdrop-filter: blur(18px) saturate(140%);
    background-color: var(--surface-white);
    border: 1px solid var(--hairline-strong);
    border-radius: var(--radius-panel);
    box-shadow: 0 24px 64px var(--shadow-modal);
    margin: auto;
    max-height: calc(100vh - 48px);
    max-width: 100%;
    overflow-y: auto;
    padding: 36px 40px;
    position: relative;

    &.size-s { width: min(400px, 100%); }
    &.size-ms,
    &.size-m { width: min(750px, 100%); }
    &.size-ml { width: min(900px, 100%); }
    &.size-l {
      height: calc(100vh - 48px);
      width: min(1400px, 100%);
    }
  }

  button.close {
    background: var(--field);
    border-color: var(--hairline);
    color: var(--text-muted);
    min-height: 32px;
    padding: 6px 10px;
    position: absolute;
    right: 16px;
    top: 16px;
    width: 32px;

    &:hover {
      background: var(--surface-danger-soft);
      border-color: rgba(255, 122, 158, 0.4);
      color: var(--rose);
    }
  }

  @media (max-width: 700px) {
    div.modal {
      padding: 30px 22px;
    }
  }
</style>
