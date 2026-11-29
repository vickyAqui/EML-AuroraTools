import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'

/**
 * Fluxo de resource pack removido: a host e a unica fonte dos audios e o
 * cliente nao carrega pack de servidor.
 */
export const POST: RequestHandler = ({ locals }) => {
  requireAuroraUser(locals.user)
  return json(
    {
      success: false,
      message: 'Resource pack de som foi removido. Use Publicar para enviar o audio a host.'
    },
    { status: 410 }
  )
}
