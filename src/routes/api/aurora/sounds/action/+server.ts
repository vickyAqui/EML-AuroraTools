import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import { enqueue } from '$lib/server/aurora-sounds-host'
import { SOUND_ID_PATTERN } from '$lib/server/aurora-sounds'

type ActionBody = { action?: unknown; id?: unknown }

/** Enfileira PLAY/STOP na host. Usado pelos botoes do painel. */
export const POST: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const body = (await request.json()) as ActionBody
    const action = typeof body.action === 'string' ? body.action.toUpperCase() : ''
    const id = typeof body.id === 'string' ? body.id.trim().toLowerCase() : ''

    if (action !== 'PLAY' && action !== 'STOP') {
      return json({ success: false, message: 'Acao invalida.' }, { status: 400 })
    }
    if (!SOUND_ID_PATTERN.test(id)) {
      return json({ success: false, message: 'ID invalido.' }, { status: 400 })
    }

    const command = enqueue(action, id)
    return json({ success: true, commandId: command.id, sound: id })
  } catch (err) {
    return json(
      { success: false, message: err instanceof Error ? err.message : 'Falha ao enfileirar.' },
      { status: 500 }
    )
  }
}
