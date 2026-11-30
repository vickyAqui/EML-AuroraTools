import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { hasAuroraAccess, toAssetView } from '$lib/server/aurora'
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
      error: null
    }
  }

  try {
    const overview = await getAuroraOverview()

    return {
      ...settings,
      forbidden: false,
      assets: overview.assets.map((asset) => toAssetView(asset, overview.manifest)),
      manifest: overview.manifest,
      error: null
    }
  } catch (err) {
    // Sem GH_TOKEN (ou com a API indisponível) a página ainda abre e explica o motivo.
    return {
      ...settings,
      forbidden: false,
      assets: [],
      manifest: null,
      error: safeErrorMessage(err)
    }
  }
}) satisfies PageServerLoad
