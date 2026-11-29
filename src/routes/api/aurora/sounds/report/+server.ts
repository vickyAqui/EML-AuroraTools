import { error, json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { reportSounds, requireHostToken } from '$lib/server/aurora-sounds-host'

type ReportBody = { sounds?: unknown }

/** A host reporta os arquivos que possui; o painel nao guarda os bytes. */
export const POST: RequestHandler = async ({ request }) => {
  try {
    requireHostToken(request)
  } catch (err) {
    throw error(401, err instanceof Error ? err.message : 'Token invalido.')
  }

  try {
    const body = (await request.json()) as ReportBody
    const items = Array.isArray(body.sounds)
      ? body.sounds
          .filter(
            (item): item is { id: string; sha1: string; size: number } =>
              typeof item === 'object' &&
              item !== null &&
              typeof (item as { id?: unknown }).id === 'string' &&
              typeof (item as { sha1?: unknown }).sha1 === 'string' &&
              typeof (item as { size?: unknown }).size === 'number'
          )
          .map((item) => ({
            id: item.id,
            sha1: item.sha1,
            size: item.size
          }))
      : []

    reportSounds(items)
    return json({ success: true, count: items.length })
  } catch (err) {
    return json(
      { success: false, message: err instanceof Error ? err.message : 'JSON invalido.' },
      { status: 400 }
    )
  }
}
