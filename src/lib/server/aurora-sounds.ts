/**
 * Sons custom da Aurora publicados pelo painel.
 *
 * Os arquivos viajam no mesmo manifesto do modpack, como CONFIG, dentro de
 * `kubejs/assets/aurora_vicky/`. O KubeJS carrega esses assets no cliente, então
 * não é preciso resource pack ativado manualmente nem rebuild do jar.
 */
import { assetNameFor } from './modpack-manifest'
import { downloadAsset, findAssetByName, type GitHubAsset } from './github-storage'

export const SOUND_NAMESPACE = 'aurora_vicky'
export const SOUNDS_MANIFEST_NAME = 'sounds.json'
export const SOUNDS_PATH = `kubejs/assets/${SOUND_NAMESPACE}/`
export const SOUND_FILES_PATH = `${SOUNDS_PATH}sounds/`

/** IDs simples evitam nomes de arquivo e comandos ambíguos. */
export const SOUND_ID_PATTERN = /^[a-z0-9_]+$/
export const MAX_SOUND_BYTES = 32 * 1024 * 1024

export type SoundDefinition = {
  category: 'player'
  sounds: Array<{ name: string; stream: false }>
}

export type SoundMap = Record<string, SoundDefinition>

/** Nome do asset no GitHub para `sounds.json`. */
export const SOUNDS_ASSET_NAME = assetNameFor({
  name: SOUNDS_MANIFEST_NAME,
  path: SOUNDS_PATH,
  rel: `${SOUNDS_PATH}${SOUNDS_MANIFEST_NAME}`
})

/** Nome do asset no GitHub para o `.ogg` de um ID. */
export function soundAssetName(id: string): string {
  const name = `${id}.ogg`
  return assetNameFor({ name, path: SOUND_FILES_PATH, rel: `${SOUND_FILES_PATH}${name}` })
}

/** Conteúdo do `sounds.json` mantido pelo painel. */
export function soundsToJson(sounds: SoundMap): string {
  return `${JSON.stringify(sounds, null, 2)}\n`
}

/** Lê um `sounds.json` existente, preservando entradas já personalizadas. */
export function parseSounds(raw: string): SoundMap {
  const parsed: unknown = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('O sounds.json da Aurora não é um objeto válido.')
  }

  const result: SoundMap = {}
  for (const [id, value] of Object.entries(parsed)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    const entries = (value as { sounds?: unknown }).sounds
    if (!Array.isArray(entries) || entries.length === 0) continue
    result[id] = value as SoundDefinition
  }
  return result
}

/** Lê o `sounds.json` da release. Retorna `{}` quando ainda não existe. */
export async function readSounds(assets: GitHubAsset[]): Promise<SoundMap> {
  const asset = findAssetByName(assets, SOUNDS_ASSET_NAME)
  if (!asset) return {}
  return parseSounds((await downloadAsset(asset)).toString('utf8'))
}

/** Adiciona ou substitui um ID, mantendo os demais. */
export function withSound(sounds: SoundMap, id: string): SoundMap {
  return {
    ...sounds,
    [id]: {
      category: 'player',
      sounds: [{ name: `${SOUND_NAMESPACE}:${id}`, stream: false }]
    }
  }
}
