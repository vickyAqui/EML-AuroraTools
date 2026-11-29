import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser, toAssetView } from '$lib/server/aurora'
import { listSounds } from '$lib/server/aurora-sounds-host'
import { getAuroraOverview, safeErrorMessage } from '$lib/server/github-storage'

/** Lista todos os assets da release `modpack` junto com o manifesto atual. */
export const GET: RequestHandler = async ({ locals }) => {
  requireAuroraUser(locals.user)

  try {
    const overview = await getAuroraOverview()
    const sounds = Object.fromEntries(
      listSounds().map((sound) => [
        sound.id,
        { size: sound.size, sha1: sound.sha1, updatedAt: sound.updatedAt }
      ])
    )

    return json({
      success: true,
      assets: overview.assets.map((asset) => toAssetView(asset, overview.manifest)),
      manifest: overview.manifest,
      sounds,
      soundsError: '',
      repo: overview.repo,
      tag: overview.tag,
      baseUrl: overview.baseUrl
    })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
