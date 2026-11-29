import { error, json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { listCommands, requireHostToken } from '$lib/server/aurora-sounds-host'

/** A host consulted a fila com o token configurado no plugin. */
export const GET: RequestHandler = async ({ request, url }) => {
  try {
    requireHostToken(request)
  } catch (err) {
    throw error(401, err instanceof Error ? err.message : 'Token invalido.')
  }

  const after = Number(url.searchParams.get('after') ?? '0')
  const result = listCommands(Number.isFinite(after) && after > 0 ? after : 0)
  return json(result)
}
