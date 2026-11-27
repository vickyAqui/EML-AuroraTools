import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import { MANIFEST_ASSET } from '$lib/server/modpack-manifest'
import {
  deleteAsset,
  findAssetById,
  getOrCreateRelease,
  listReleaseAssets,
  safeErrorMessage
} from '$lib/server/github-storage'

export const POST: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const body: unknown = await request.json().catch(() => null)
    const rawId =
      body && typeof body === 'object' && 'id' in body ? (body as { id: unknown }).id : null
    const id = typeof rawId === 'number' ? rawId : typeof rawId === 'string' && /^\d+$/.test(rawId) ? Number(rawId) : NaN

    if (!Number.isSafeInteger(id) || id <= 0) {
      return json({ success: false, message: 'Informe um id de asset válido.' }, { status: 400 })
    }

    const assets = await listReleaseAssets(await getOrCreateRelease())
    const asset = findAssetById(assets, id)
    if (!asset) return json({ success: false, message: 'Asset não encontrado na release.' }, { status: 404 })

    // O manifesto só pode ser substituído por /api/aurora/publish, nunca apagado daqui.
    if (asset.name.toLowerCase() === MANIFEST_ASSET.toLowerCase()) {
      return json({ success: false, message: 'modpack.json não pode ser excluído por aqui.' }, { status: 403 })
    }

    await deleteAsset(asset)
    return json({ success: true })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
