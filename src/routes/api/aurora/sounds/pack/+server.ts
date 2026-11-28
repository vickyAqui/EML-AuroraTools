import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import { publishResourcePack } from '$lib/server/aurora-resource-pack'
import { readSounds } from '$lib/server/aurora-sounds'
import { getOrCreateRelease, listReleaseAssets, safeErrorMessage } from '$lib/server/github-storage'

/** Regenera o resource pack sem precisar reenviar um áudio. */
export const POST: RequestHandler = async ({ locals }) => {
  requireAuroraUser(locals.user)

  try {
    const release = await getOrCreateRelease()
    const assets = await listReleaseAssets(release)
    const sounds = await readSounds(assets)
    const pack = await publishResourcePack(release, assets, sounds)
    return json({ success: true, pack, sounds })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
