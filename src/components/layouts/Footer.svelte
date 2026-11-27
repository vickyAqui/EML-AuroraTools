<script lang="ts">
  import type { Env } from '$lib/utils/types'
  import { getContext } from 'svelte'

  const env = getContext<Env>('env')
</script>

<footer>
  <hr />
  <p>
    Painel da equipe Aurora Studios, versão {env.version}.
    <a href="https://github.com/vickyAqui/EML-AuroraTools" target="_blank">Código do painel</a>
    <a href="https://github.com/vickyAqui/aurora-launcher/releases/tag/modpack" target="_blank">Modpack</a>
  </p>
</footer>

<style lang="scss">
  footer {
    margin-top: 70px;
    padding-bottom: 12px;
    width: 100%;
  }

  p {
    color: var(--text-muted);
    font-size: 12px;
    line-height: 1.5;
    text-align: center;
  }

  a + a {
    margin-left: 18px;
  }

  hr {
    background-color: var(--border-footer);
    border: 0;
    height: 1px;
    margin-bottom: 20px;
  }
</style>
