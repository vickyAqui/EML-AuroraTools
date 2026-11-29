/**
 * Resource pack `aurora_mortis` gerado pelo painel e publicado na release.
 *
 * O servidor baixa este ZIP, guarda uma cópia na host e envia o pack aos
 * clientes. Assim os áudios ficam salvos em três lugares: cliente (cache do
 * resource pack), servidor/host (plugins/AuroraSounds/) e release do GitHub.
 */
import { createHash } from 'node:crypto'
import { soundAssetName, type SoundMap } from './aurora-sounds'
import {
  deleteAsset,
  downloadAsset,
  findAssetByName,
  uploadAsset,
  type GitHubAsset,
  type GitHubRelease
} from './github-storage'

export const RESOURCE_PACK_NAMESPACE = 'aurora_mortis'
export const RESOURCE_PACK_ASSET_NAME = 'aurora_mortis_pack.zip'
export const RESOURCE_PACK_PATH = 'resourcepacks/'
/** pack_format do Minecraft 1.20.1. */
export const RESOURCE_PACK_FORMAT = 15

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let value = n
    for (let k = 0; k < 8; k++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[n] = value >>> 0
  }
  return table
})()

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

/** `sounds.json` dentro do resource pack, com o namespace aurora_mortis. */
export function resourcePackSoundsJson(sounds: SoundMap): string {
  const result: Record<string, unknown> = {}
  for (const id of Object.keys(sounds).sort()) {
    result[id] = {
      category: 'player',
      sounds: [{ name: `${RESOURCE_PACK_NAMESPACE}:${id}`, stream: false }]
    }

    // IDs antigos ja vinham com o prefixo no nome do arquivo. Mantemos o
    // atalho sem prefixo para nao quebrar quem chamava `playsound ...:entrada`.
    const legacyId = id.startsWith('aurora_mortis_')
      ? id.slice('aurora_mortis_'.length)
      : null
    if (legacyId && !sounds[legacyId]) {
      result[legacyId] = {
        category: 'player',
        sounds: [{ name: `${RESOURCE_PACK_NAMESPACE}:${id}`, stream: false }]
      }
    }
  }
  return `${JSON.stringify(result, null, 2)}\n`
}

type ZipEntry = { name: string; data: Buffer; crc: number }

/** ZIP mínimo (STORE) — não precisa de dependência externa. */
export function buildResourcePack(sounds: SoundMap, oggs: Map<string, Buffer>): Buffer {
  const entries: ZipEntry[] = []
  const add = (name: string, data: Buffer): void => {
    entries.push({ name, data, crc: crc32(data) })
  }

  add(
    'pack.mcmeta',
    Buffer.from(
      `${JSON.stringify(
        { pack: { pack_format: RESOURCE_PACK_FORMAT, description: 'Aurora Mortis Sounds' } },
        null,
        2
      )}\n`,
      'utf8'
    )
  )
  add('assets/aurora_mortis/sounds.json', Buffer.from(resourcePackSoundsJson(sounds), 'utf8'))

  for (const id of Object.keys(sounds).sort()) {
    const ogg = oggs.get(id)
    if (ogg) add(`assets/aurora_mortis/sounds/${id}.ogg`, ogg)
  }

  const locals: Buffer[] = []
  const centrals: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')

    const local = Buffer.alloc(30 + name.length)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0, 12)
    local.writeUInt32LE(entry.crc, 14)
    local.writeUInt32LE(entry.data.length, 18)
    local.writeUInt32LE(entry.data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    name.copy(local, 30)
    locals.push(local, entry.data)

    const central = Buffer.alloc(46 + name.length)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0, 14)
    central.writeUInt32LE(entry.crc, 16)
    central.writeUInt32LE(entry.data.length, 20)
    central.writeUInt32LE(entry.data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)
    name.copy(central, 46)
    centrals.push(central)

    offset += local.length + entry.data.length
  }

  const centralSize = centrals.reduce((sum, buffer) => sum + buffer.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  end.writeUInt16LE(0, 20)

  return Buffer.concat([...locals, ...centrals, end])
}

export type PublishedPack = {
  assetName: string
  url: string
  sha1: string
  size: number
}

/** (Re)publica o ZIP na release e devolve URL + hash para o plugin. */
export async function publishResourcePack(
  release: GitHubRelease,
  assets: GitHubAsset[],
  sounds: SoundMap,
  current?: { id: string; bytes: Buffer }
): Promise<PublishedPack> {
  const oggs = new Map<string, Buffer>()
  for (const id of Object.keys(sounds).sort()) {
    if (current?.id === id) {
      oggs.set(id, current.bytes)
      continue
    }
    const asset = findAssetByName(assets, soundAssetName(id))
    if (asset) oggs.set(id, await downloadAsset(asset))
  }

  const zip = buildResourcePack(sounds, oggs)
  const sha1 = createHash('sha1').update(zip).digest('hex')
  const previous = findAssetByName(assets, RESOURCE_PACK_ASSET_NAME)
  if (previous) await deleteAsset(previous)

  const uploaded = await uploadAsset(
    release,
    RESOURCE_PACK_ASSET_NAME,
    zip,
    'application/zip',
    JSON.stringify({ name: RESOURCE_PACK_ASSET_NAME, path: RESOURCE_PACK_PATH, sha1, type: 'CONFIG' })
  )

  return {
    assetName: uploaded.name,
    url: uploaded.browser_download_url,
    sha1,
    size: zip.length
  }
}
