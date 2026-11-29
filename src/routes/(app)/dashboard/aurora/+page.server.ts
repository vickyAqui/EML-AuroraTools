import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { hasAuroraAccess, toAssetView } from '$lib/server/aurora'
import { listSounds } from '$lib/server/aurora-sounds-host'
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
    const sounds = Object.fromEntries(
      listSounds().map((sound) => [
        sound.id,
        { size: sound.size, sha1: sound.sha1, updatedAt: sound.updatedAt }
      ])
    )

    return {
      ...settings,
      forbidden: false,
      assets: overview.assets.map((asset) => toAssetView(asset, overview.manifest)),
      manifest: overview.manifest,
      sounds,
      soundsError: '',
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
