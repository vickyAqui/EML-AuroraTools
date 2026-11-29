import { error } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getStaged, requireHostToken } from '$lib/server/aurora-sounds-host'

/** Bytes temporarios do upload, buscados apenas pela host com token. */
export const GET: RequestHandler = async ({ request, params }) => {
  try {
    requireHostToken(request)
  } catch (err) {
    throw error(401, err instanceof Error ? err.message : 'Token invalido.')
  }

  const id = Number(params.id)
  const staged = Number.isFinite(id) ? getStaged(id) : undefined
  if (!staged) throw error(404, 'Arquivo temporario nao encontrado.')

  return new Response(new Uint8Array(staged.bytes), {
    headers: {
      'content-type': 'audio/ogg',
      'content-length': String(staged.bytes.length),
      'cache-control': 'no-store'
    }
  })
}
