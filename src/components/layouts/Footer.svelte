<script lang="ts">
  import type { Env } from '$lib/utils/types'
  import { getContext } from 'svelte'

  const env = getContext<Env>('env')
</script>

<footer>
  <hr />
  <p>
    Aurora Studios · Painel da equipe v{env.version} –
    <a href="https://github.com/vickyAqui/EML-AuroraTools" target="_blank">GitHub</a> –
    <a href="https://github.com/vickyAqui/aurora-launcher/releases/tag/modpack" target="_blank">Modpack</a>
  </p>
</footer>

<style lang="scss">
  footer {
    width: calc(100% - 200px);
    text-align: center;
    margin-top: 75px;
    padding-bottom: 30px;
    position: absolute;
    bottom: -107px;
    z-index: 0;
  }

  p {
    font-size: 13px;
    line-height: 1.4;
    opacity: 0.8;
  }

  hr {
    background-color: var(--border-footer);
    height: 1px;
    border-width: 0px;
    margin-bottom: 30px;
  }

  i.fa-solid.fa-bug {
    font-size: 12px;
  }
</style>
