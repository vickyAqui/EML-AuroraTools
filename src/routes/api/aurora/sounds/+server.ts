import { createHash } from 'node:crypto'
import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import { publishResourcePack } from '$lib/server/aurora-resource-pack'
import {
  MAX_SOUND_BYTES,
  SOUND_FILES_PATH,
  SOUND_ID_PATTERN,
  SOUNDS_ASSET_NAME,
  SOUNDS_MANIFEST_NAME,
  SOUNDS_PATH,
  readSounds,
  soundAssetName,
  soundsToJson,
  withSound
} from '$lib/server/aurora-sounds'
import {
  deleteAsset,
  findAssetByName,
  getOrCreateRelease,
  listReleaseAssets,
  safeErrorMessage,
  uploadAsset
} from '$lib/server/github-storage'

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && 'name' in value
}

function parseId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const id = value.trim().toLowerCase()
  return SOUND_ID_PATTERN.test(id) ? id : null
}

function metadata(name: string, path: string, sha1: string): string {
  return JSON.stringify({ name, path, sha1, type: 'CONFIG' })
}

/** Envia um `.ogg` e mantém o `sounds.json` atualizado na mesma release. */
export const POST: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const form = await request.formData()
    const id = parseId(form.get('id'))
    if (!id) {
      return json(
        { success: false, message: 'ID inválido. Use letras minúsculas, números e _.' },
        { status: 400 }
      )
    }

    const file = form.get('file')
    if (!isUploadedFile(file) || file.size === 0) {
      return json({ success: false, message: 'Escolha um arquivo .ogg.' }, { status: 400 })
    }
    if (!file.name.toLowerCase().endsWith('.ogg')) {
      return json({ success: false, message: 'Sons da Aurora precisam ser .ogg (não .mp3).' }, { status: 400 })
    }
    if (file.size > MAX_SOUND_BYTES) {
      return json({ success: false, message: 'Som maior que o limite de 32 MB.' }, { status: 413 })
    }

    const sha1Field = form.get('sha1')
    if (typeof sha1Field !== 'string' || !/^[0-9a-f]{40}$/i.test(sha1Field)) {
      return json({ success: false, message: 'SHA-1 do som é inválido.' }, { status: 400 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    if (bytes.length < 4 || bytes.subarray(0, 4).toString('latin1') !== 'OggS') {
      return json({ success: false, message: 'O arquivo não parece ser um Ogg válido.' }, { status: 400 })
    }
    const sha1 = sha1Field.toLowerCase()
    if (createHash('sha1').update(bytes).digest('hex') !== sha1) {
      return json({ success: false, message: 'O SHA-1 informado não confere com o arquivo enviado.' }, { status: 400 })
    }

    const release = await getOrCreateRelease()
    const assets = await listReleaseAssets(release)
    const sounds = await readSounds(assets)

    const oggName = soundAssetName(id)
    const previousOgg = findAssetByName(assets, oggName)
    if (previousOgg) await deleteAsset(previousOgg)
    await uploadAsset(
      release,
      oggName,
      bytes,
      'audio/ogg',
      metadata(`${id}.ogg`, SOUND_FILES_PATH, sha1)
    )

    const updated = withSound(sounds, id)
    const jsonBytes = Buffer.from(soundsToJson(updated), 'utf8')
    const jsonSha1 = createHash('sha1').update(jsonBytes).digest('hex')
    const previousJson = findAssetByName(assets, SOUNDS_ASSET_NAME)
    if (previousJson) await deleteAsset(previousJson)
    await uploadAsset(
      release,
      SOUNDS_ASSET_NAME,
      jsonBytes,
      'application/json',
      metadata(SOUNDS_MANIFEST_NAME, SOUNDS_PATH, jsonSha1)
    )

    const pack = await publishResourcePack(release, assets, updated, { id, bytes })

    return json({
      success: true,
      sound: { id, assetName: oggName, command: `/playsound aurora_mortis:${id} @a` },
      pack,
      sounds: updated
    })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}

/** Remove um ID do `sounds.json` e o `.ogg` correspondente da release. */
export const DELETE: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const id = parseId(new URL(request.url).searchParams.get('id'))
    if (!id) {
      return json({ success: false, message: 'ID inválido.' }, { status: 400 })
    }

    const release = await getOrCreateRelease()
    const assets = await listReleaseAssets(release)
    const sounds = await readSounds(assets)
    if (!(id in sounds)) {
      return json({ success: false, message: `O som "${id}" não existe na release.` }, { status: 404 })
    }

    const remaining: typeof sounds = { ...sounds }
    delete remaining[id]

    const ogg = findAssetByName(assets, soundAssetName(id))
    if (ogg) await deleteAsset(ogg)

    const jsonAsset = findAssetByName(assets, SOUNDS_ASSET_NAME)
    if (Object.keys(remaining).length === 0) {
      if (jsonAsset) await deleteAsset(jsonAsset)
    } else {
      const jsonBytes = Buffer.from(soundsToJson(remaining), 'utf8')
      const sha1 = createHash('sha1').update(jsonBytes).digest('hex')
      if (jsonAsset) await deleteAsset(jsonAsset)
      await uploadAsset(
        release,
        SOUNDS_ASSET_NAME,
        jsonBytes,
        'application/json',
        metadata(SOUNDS_MANIFEST_NAME, SOUNDS_PATH, sha1)
      )
    }

    const pack = await publishResourcePack(release, assets, remaining)

    return json({ success: true, pack, sounds: remaining })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
