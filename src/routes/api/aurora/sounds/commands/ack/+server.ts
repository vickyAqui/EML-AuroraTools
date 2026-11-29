import { error, json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { ack, requireHostToken } from '$lib/server/aurora-sounds-host'

export const POST: RequestHandler = async ({ request }) => {
  try {
    requireHostToken(request)
  } catch (err) {
    throw error(401, err instanceof Error ? err.message : 'Token invalido.')
  }

  try {
    const body = (await request.json()) as { ids?: unknown }
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
      : []
    return json({ success: true, ack: ack(ids) })
  } catch (err) {
    return json(
      { success: false, message: err instanceof Error ? err.message : 'JSON invalido.' },
      { status: 400 }
    )
  }
}
