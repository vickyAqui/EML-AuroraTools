import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { requireAuroraUser } from '$lib/server/aurora'
import { validateManifest, type ManifestEntry } from '$lib/server/modpack-manifest'
import {
  safeErrorMessage,
  uploadManifest,
  verifyManifestConsistency
} from '$lib/server/github-storage'

/**
 * Publica um novo `modpack.json`. A validação acontece ANTES de qualquer
 * exclusão/upload: um manifesto inválido nunca deixa os jogadores sem manifesto.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  requireAuroraUser(locals.user)

  try {
    const body: unknown = await request.json().catch(() => null)
    const files =
      body && typeof body === 'object' && 'files' in body ? (body as { files: unknown }).files : null

    // Validação estrutural do manifesto
    const problems = validateManifest(files)
    if (problems.length > 0) {
      return json({ success: false, problems }, { status: 400 })
    }
    if (!Array.isArray(files) || files.length === 0) {
      return json({ success: false, problems: ['o manifesto está vazio'] }, { status: 400 })
    }

    // Verificação cruzada com assets existentes
    // Esto impede publicar um manifesto com SHA/tamanho inconsistentes
    const consistencyProblems = await verifyManifestConsistency(files as ManifestEntry[])
    if (consistencyProblems.length > 0) {
      return json({
        success: false,
        problems: [
          'Inconsistência detectada entre o manifesto e os assets da release:',
          ...consistencyProblems
        ]
      }, { status: 400 })
    }

    const asset = await uploadManifest(files as ManifestEntry[])
    return json({ success: true, count: files.length, asset: asset.name })
  } catch (err) {
    return json({ success: false, message: safeErrorMessage(err) }, { status: 500 })
  }
}
