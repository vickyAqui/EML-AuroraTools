/** Regras de acesso e apresentação compartilhadas entre a página e as rotas Aurora. */
import { error } from '@sveltejs/kit'
import { readAssetMetadata, type GitHubAsset } from './github-storage'
import { assetNameFor, type Manifest } from './modpack-manifest'

type SessionUser = NonNullable<App.Locals['user']>

/** Mesma permissão do Files Updater nativo: `p_filesUpdater` ou administrador. */
export function hasAuroraAccess(user: SessionUser | undefined): boolean {
  return Boolean(user && (user.isAdmin || user.p_filesUpdater > 0))
}

/** Uso nas rotas API: responde 401/403 quando o usuário não pode gerenciar a Aurora. */
export function requireAuroraUser(user: SessionUser | undefined): SessionUser {
  if (!user) throw error(401, { message: 'Faça login para acessar o Aurora Admin.' })
  if (!hasAuroraAccess(user)) {
    throw error(403, { message: 'Permissão Files Updater necessária para usar o Aurora Admin.' })
  }
  return user
}

export type AuroraAssetView = {
  id: number
  /** Nome real do arquivo (antes da sanitização do GitHub). */
  name: string
  /** Nome sob o qual o asset está armazenado na release. */
  assetName: string
  size: number
  url: string
  path: string
  type: string
  sha1: string
  /** Se o asset tem metadados (label ou entry no manifesto atual) para entrar no manifesto. */
  known: boolean
}

/**
 * Achata os metadados guardados no `label` do asset para exibição na tabela.
 * Assets antigos (publicados pelo script do launcher) não têm label: quando possível,
 * os dados são recuperados do `modpack.json` atual pelo nome do asset.
 */
export function toAssetView(asset: GitHubAsset, manifest?: Manifest | null): AuroraAssetView {
  const metadata = readAssetMetadata(asset)
  const fallback = manifest?.files?.find((entry) => {
    if (typeof entry?.name !== 'string' || typeof entry?.path !== 'string') return false
    return assetNameFor({ name: entry.name, path: entry.path, rel: `${entry.path}${entry.name}` }) === asset.name
  })

  const path = metadata.path ?? fallback?.path ?? ''
  const type = metadata.type ?? (typeof fallback?.type === 'string' ? fallback.type : '')
  return {
    id: asset.id,
    name: metadata.name ?? fallback?.name ?? asset.name,
    assetName: asset.name,
    size: asset.size,
    url: asset.browser_download_url,
    path,
    type,
    sha1: metadata.sha1 ?? fallback?.sha1 ?? '',
    known: Boolean(path && type)
  }
}
