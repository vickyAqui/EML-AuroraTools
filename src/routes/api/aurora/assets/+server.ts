import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser, toAssetView } from '$lib/server/aurora'
import { readSounds } from '$lib/server/aurora-sounds'
import { getAuroraOverview, safeErrorMessage } from '$lib/server/github-storage'

/** Lista todos os assets da release `modpack` junto com o manifesto atual. */
export const GET: RequestHandler = async ({ locals }) => {
  requireAuroraUser(locals.user)

  try {
    const overview = await getAuroraOverview()
    let sounds = {}
    let soundsError = ''
    try {
      sounds = await readSounds(overview.assets)
    } catch (err) {
      soundsError = safeErrorMessage(err)
    }

    return json({
      success: true,
      assets: overview.assets.map((asset) => toAssetView(asset, overview.manifest)),
      manifest: overview.manifest,
      sounds,
      soundsError,
      repo: overview.repo,
      tag: overview.tag,
      baseUrl: overview.baseUrl
    })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
