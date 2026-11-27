import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { hasAuroraAccess, toAssetView } from '$lib/server/aurora'
import { readSounds } from '$lib/server/aurora-sounds'
import { getAuroraOverview, getGithubSettings, safeErrorMessage } from '$lib/server/github-storage'

export const load = (async ({ locals }) => {
  if (!locals.user) throw redirect(303, '/login')

  const settings = getGithubSettings()

  if (!hasAuroraAccess(locals.user)) {
    return {
      ...settings,
      forbidden: true,
      assets: [],
      manifest: null,
      sounds: {},
      soundsError: '',
      error: null
    }
  }

  try {
    const overview = await getAuroraOverview()
    let sounds = {}
    let soundsError = ''
    try {
      sounds = await readSounds(overview.assets)
    } catch (err) {
      soundsError = safeErrorMessage(err)
    }

    return {
      ...settings,
      forbidden: false,
      assets: overview.assets.map((asset) => toAssetView(asset, overview.manifest)),
      manifest: overview.manifest,
      sounds,
      soundsError,
      error: null
    }
  } catch (err) {
    // Sem GH_TOKEN (ou com a API indisponível) a página ainda abre e explica o motivo.
    return {
      ...settings,
      forbidden: false,
      assets: [],
      manifest: null,
      sounds: {},
      soundsError: '',
      error: safeErrorMessage(err)
    }
  }
}) satisfies PageServerLoad
