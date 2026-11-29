import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import {
  MAX_SOUND_BYTES,
  SOUND_ID_PATTERN
} from '$lib/server/aurora-sounds'
import {
  enqueue,
  listSounds,
  sha1Hex
} from '$lib/server/aurora-sounds-host'
import { safeErrorMessage } from '$lib/server/github-storage'

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && 'name' in value
}

function parseId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const id = value.trim().toLowerCase()
  return SOUND_ID_PATTERN.test(id) ? id : null
}

/** lista os sons que o painel espera encontrar na host */
export const GET: RequestHandler = ({ locals }) => {
  requireAuroraUser(locals.user)
  return json({ success: true, sounds: listSounds() })
}

/**
 * Envia um `.ogg` para a fila da host. O painel nao publica na release nem
 * monta resource pack: a host e o unico lugar persistente.
 */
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
      return json(
        { success: false, message: 'Sons da Aurora precisam ser .ogg (não .mp3).' },
        { status: 400 }
      )
    }
    if (file.size > MAX_SOUND_BYTES) {
      return json({ success: false, message: 'Som maior que o limite de 32 MB.' }, { status: 413 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    if (bytes.length < 4 || bytes.subarray(0, 4).toString('latin1') !== 'OggS') {
      return json({ success: false, message: 'O arquivo não parece ser um Ogg válido.' }, { status: 400 })
    }

    const sha1Field = form.get('sha1')
    const sha1 = sha1Hex(bytes)
    if (typeof sha1Field !== 'string' || sha1Field.toLowerCase() !== sha1) {
      return json(
        { success: false, message: 'O SHA-1 informado não confere com o arquivo enviado.' },
        { status: 400 }
      )
    }

    const command = enqueue('UPLOAD', id, { sha1, bytes })
    return json({
      success: true,
      sound: { id, sha1, size: bytes.length },
      commandId: command.id,
      sounds: listSounds()
    })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}

/** Enfileira a remoção do arquivo na host. */
export const DELETE: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const id = parseId(new URL(request.url).searchParams.get('id'))
    if (!id) {
      return json({ success: false, message: 'ID inválido.' }, { status: 400 })
    }

    const command = enqueue('DELETE', id)
    return json({ success: true, commandId: command.id, sounds: listSounds() })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
