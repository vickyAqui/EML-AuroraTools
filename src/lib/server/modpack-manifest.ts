/**
 * Lógica do manifesto portada de `scripts/modpack-utils.mjs` do aurora-launcher.
 *
 * Estas funções são puras e vivem em `$lib/server` para que o navegador nunca receba
 * detalhes de implementação do storage. O launcher continua lendo o mesmo
 * `modpack.json` da release `modpack`.
 */

/** Pasta, relativa ao diretório do jogo, onde os mods devem ser gravados. */
export const MODS_FOLDER = 'mods'

/** Nome do asset que contém o manifesto lido pelo launcher. */
export const MANIFEST_ASSET = 'modpack.json'

/** Caracteres que o GitHub troca por um ponto quando armazena o nome de um asset. */
const GITHUB_REPLACED = /[\s()[\]]/g

/** Tipos de entrada aceitos no manifesto da Aurora. */
export type ManifestType = 'MOD' | 'CONFIG' | 'FOLDER'

export type ManifestEntry = {
  name: string
  /** Pasta relativa ao diretório do jogo, com barra no fim (ex.: `mods/`). */
  path: string
  /** URL pública de download do asset na release. */
  url: string
  size?: number
  sha1?: string
  type?: ManifestType | string
}

export type Manifest = { files: ManifestEntry[] }

/** Nome sob o qual o GitHub armazena o arquivo (ex.: `MOAdecor ART.jar` -> `MOAdecor.ART.jar`). */
export function sanitizeAssetName(name: string): string {
  return name.replace(GITHUB_REPLACED, '.').replace(/\.{2,}/g, '.').replace(/^\.|\.$/g, '')
}

/**
 * Nome do asset na release. Arquivos KubeJS repetem nomes (`logo.png`, etc.) em
 * várias pastas, então o caminho relativo é usado como prefixo para evitar colisão.
 */
export function assetNameFor(file: { name?: string; path?: string; rel?: string }): string {
  const rel = file.rel ?? `${file.path ?? ''}${file.name ?? ''}`
  if (rel.startsWith('kubejs/')) {
    return rel.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
  }
  return sanitizeAssetName(file.name ?? '')
}

/**
 * Valida um manifesto antes de qualquer upload/delete na release.
 * Retorna uma lista de problemas legíveis; lista vazia significa "pode publicar".
 */
export function validateManifest(manifest: unknown): string[] {
  const problems: string[] = []
  const files = Array.isArray(manifest)
    ? manifest
    : manifest && typeof manifest === 'object' && 'files' in manifest
      ? (manifest as { files?: unknown }).files
      : undefined

  if (!Array.isArray(files)) return ['o manifesto não contém um array "files"']

  const seen = new Map<string, boolean>()
  const assetNames = new Map<string, string>()
  const hashes = new Map<string, string>()

  for (const rawEntry of files) {
    const file: Record<string, unknown> =
      rawEntry && typeof rawEntry === 'object' ? (rawEntry as Record<string, unknown>) : {}
    const label = typeof file.name === 'string' && file.name ? file.name : '<sem nome>'

    if (typeof file.name !== 'string' || !file.name) problems.push('entrada sem nome')
    if (typeof file.url !== 'string' || !file.url) problems.push(`${label}: falta url`)

    if (file.type === 'MOD') {
      const expected = `${MODS_FOLDER}/`
      if (file.path !== expected) {
        problems.push(
          `${label}: o caminho de MOD deve ser "${expected}" (encontrado ${JSON.stringify(file.path)}) — o jar não carregaria`
        )
      }

      // Dois nomes locais que o GitHub transforma no mesmo nome de asset sobrescreveriam um ao outro.
      const asset = sanitizeAssetName(typeof file.name === 'string' ? file.name : '')
      const owner = assetNames.get(asset)
      if (owner && owner !== file.name) {
        problems.push(`${label}: o GitHub armazena como "${asset}", igual a "${owner}" — renomeie um deles`)
      } else {
        assetNames.set(asset, label)
      }

      // Bytes idênticos sob dois nomes é o mesmo mod duas vezes: o jogo carregaria ambos.
      if (typeof file.sha1 === 'string') {
        const twin = hashes.get(file.sha1.toLowerCase())
        if (twin && twin !== file.name) {
          problems.push(`${label}: mesmo arquivo já declarado como "${twin}" (sha1 idêntico) — mod duplicado`)
        } else {
          hashes.set(file.sha1.toLowerCase(), label)
        }
      }
    }

    if (typeof file.name === 'string' && typeof file.path === 'string') {
      const key = `${file.path}${file.name}`
      if (seen.has(key)) problems.push(`${label}: entrada duplicada`)
      else seen.set(key, true)
    }

    if (typeof file.size === 'number' && file.size <= 0) problems.push(`${label}: size deve ser maior que zero`)
    if (typeof file.sha1 === 'string' && file.sha1 && !/^[0-9a-f]{40}$/i.test(file.sha1)) {
      problems.push(`${label}: sha1 não é um digest hexadecimal de 40 caracteres`)
    }
  }

  return problems
}
