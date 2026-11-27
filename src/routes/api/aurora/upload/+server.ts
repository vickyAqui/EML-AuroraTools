import { createHash } from 'node:crypto'
import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser, toAssetView } from '$lib/server/aurora'
import { SOUND_FILES_PATH, SOUNDS_MANIFEST_NAME, SOUNDS_PATH } from '$lib/server/aurora-sounds'
import {
  MANIFEST_ASSET,
  MODS_FOLDER,
  assetNameFor,
  type ManifestType
} from '$lib/server/modpack-manifest'
import {
  deleteAsset,
  findAssetByName,
  getOrCreateRelease,
  listReleaseAssets,
  safeErrorMessage,
  uploadAsset
} from '$lib/server/github-storage'

// O maior arquivo atual tem ~128 MB. O multipart é montado em memória pelo SvelteKit,
// então o host precisa ter RAM suficiente (documentado no README).
const MAX_UPLOAD_BYTES = 256 * 1024 * 1024

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && 'name' in value
}

/** Normaliza `mods`, `config/`, `kubejs/assets/minecraft/...` para `mods/`, etc. */
function normalizePath(value: FormDataEntryValue | null): string | null {
  if (typeof value !== 'string') return null
  const clean = value.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!clean) return ''
  if (/[\u0000-\u001f<>:|"?*]/.test(clean)) return null
  if (clean.split('/').some((part) => !part || part === '.' || part === '..')) return null
  return `${clean}/`
}

export const POST: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const form = await request.formData()
    const file = form.get('file')
    if (!isUploadedFile(file) || file.size === 0) {
      return json({ success: false, message: 'Envie um arquivo no campo "file".' }, { status: 400 })
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return json({ success: false, message: 'Arquivo maior que o limite de 256 MB.' }, { status: 413 })
    }
    if (!file.name || file.name.includes('/') || file.name.includes('\\')) {
      return json({ success: false, message: 'Nome de arquivo inválido.' }, { status: 400 })
    }
    if (file.name === MANIFEST_ASSET) {
      return json(
        { success: false, message: 'modpack.json só pode ser alterado por "Publicar modpack.json".' },
        { status: 400 }
      )
    }

    const path = normalizePath(form.get('path'))
    if (path === null) return json({ success: false, message: 'Caminho inválido.' }, { status: 400 })

    const rawType = form.get('type')
    if (rawType !== 'MOD' && rawType !== 'CONFIG') {
      return json({ success: false, message: 'Tipo deve ser MOD ou CONFIG.' }, { status: 400 })
    }
    const isManagedSound =
      (path === SOUNDS_PATH && file.name === SOUNDS_MANIFEST_NAME) ||
      (path === SOUND_FILES_PATH && file.name.toLowerCase().endsWith('.ogg'))
    if (isManagedSound) {
      return json(
        { success: false, message: 'Sons da Aurora são gerenciados pela seção "Sons do Aurora".' },
        { status: 400 }
      )
    }

    const type: ManifestType = rawType
    if (type === 'MOD' && path !== `${MODS_FOLDER}/`) {
      return json(
        { success: false, message: `MODs precisam ir em "${MODS_FOLDER}/". Use CONFIG para outros arquivos.` },
        { status: 400 }
      )
    }

    const sha1Field = form.get('sha1')
    if (typeof sha1Field !== 'string' || !/^[0-9a-f]{40}$/i.test(sha1Field)) {
      return json({ success: false, message: 'SHA-1 do arquivo é inválido.' }, { status: 400 })
    }
    const sha1 = sha1Field.toLowerCase()

    const bytes = Buffer.from(await file.arrayBuffer())
    const actual = createHash('sha1').update(bytes).digest('hex')
    if (actual !== sha1) {
      return json({ success: false, message: 'O SHA-1 informado não confere com o arquivo enviado.' }, { status: 400 })
    }

    const name = assetNameFor({ name: file.name, path, rel: `${path}${file.name}` })
    const label = JSON.stringify({ name: file.name, path, sha1, type })

    const release = await getOrCreateRelease()
    const assets = await listReleaseAssets(release)
    const previous = findAssetByName(assets, name)
    if (previous) await deleteAsset(previous)

    const created = await uploadAsset(release, name, bytes, file.type || 'application/octet-stream', label)
    return json({ success: true, asset: toAssetView(created) })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
