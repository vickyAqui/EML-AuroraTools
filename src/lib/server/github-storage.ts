/**
 * Storage da Aurora: GitHub Releases em vez de disco local.
 *
 * Variáveis de ambiente (somente no servidor):
 *   GH_TOKEN        - token fine-grained com `Contents: read/write` no repo do modpack
 *   GH_REPO         - repo das releases (default: vickyAqui/aurora-launcher)
 *   MODPACK_TAG     - tag da release (default: modpack)
 *   GITHUB_API_URL  - opcional, para GitHub Enterprise (default: https://api.github.com)
 *
 * O token nunca é devolvido ao navegador, incluído em logs ou usado em mensagens de erro.
 * Os uploads usam `uploads.github.com`, como o script `publish-modpack.mjs` do launcher.
 */

import {
  MANIFEST_ASSET,
  type Manifest,
  type ManifestEntry,
  type ManifestType
} from './modpack-manifest'

import { createHash } from 'node:crypto'

const DEFAULT_API_URL = 'https://api.github.com'
const UPLOADS_URL = 'https://uploads.github.com'

export type GitHubAsset = {
  id: number
  name: string
  label?: string | null
  size: number
  content_type?: string
  browser_download_url: string
  created_at?: string
  updated_at?: string
}

export type GitHubRelease = {
  id: number
  tag_name: string
  html_url?: string
  name?: string
}

export type AssetMetadata = {
  name?: string
  path?: string
  sha1?: string
  type?: ManifestType
}

export type UploadBody = Buffer | Uint8Array | ArrayBuffer | string | Blob | ReadableStream<Uint8Array>

class GitHubError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'GitHubError'
  }
}

type Settings = { repo: string; tag: string; apiUrl: string; baseUrl: string }

function settings(): Settings {
  const repo = process.env.GH_REPO?.trim() || 'vickyAqui/aurora-launcher'
  const tag = process.env.MODPACK_TAG?.trim() || 'modpack'
  const apiUrl = (process.env.GITHUB_API_URL?.trim() || DEFAULT_API_URL).replace(/\/+$/, '')
  return { repo, tag, apiUrl, baseUrl: `https://github.com/${repo}/releases/download/${tag}` }
}

/** Configuração pública (sem token) para mostrar na página. */
export function getGithubSettings(): Pick<Settings, 'repo' | 'tag' | 'baseUrl'> {
  const { repo, tag, baseUrl } = settings()
  return { repo, tag, baseUrl }
}

function authHeaders(): Record<string, string> {
  const token = process.env.GH_TOKEN?.trim()
  if (!token) {
    throw new Error('GH_TOKEN não está configurado no servidor. Defina a variável de ambiente GH_TOKEN.')
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  }
}

/** Remove o token de qualquer texto antes de usá-lo em uma mensagem. */
function redact(value: string): string {
  const token = process.env.GH_TOKEN?.trim()
  return token ? value.replaceAll(token, '[REDACTED]') : value
}

/** Mensagem segura para ser exibida na API/página (nunca contém o token). */
export function safeErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return redact(err.message)
  return 'Erro interno ao acessar o GitHub.'
}

async function request(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = authHeaders()
  // Só repetimos requisições cujo corpo pode ser reaproveitado com segurança.
  const body = init.body
  const replayable = body == null || typeof body === 'string' || body instanceof Uint8Array
  const attempts = replayable ? 3 : 1

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(5 * 60 * 1000)
    })

    if ((res.status === 429 || res.status >= 500) && attempt < attempts) {
      const retryAfter = Number(res.headers.get('retry-after')) || attempt * 2
      await res.body?.cancel().catch(() => {})
      await new Promise((resolve) => setTimeout(resolve, Math.min(retryAfter, 8) * 1000))
      continue
    }

    if (!res.ok) {
      const details = redact((await res.text().catch(() => '')).slice(0, 500))
      throw new GitHubError(res.status, `GitHub API ${res.status} em ${new URL(url).pathname}${details ? `: ${details}` : ''}`)
    }

    return res
  }

  throw new Error('GitHub API falhou após várias tentativas.')
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await request(url, init)
  if (res.status === 204 || res.status === 205) return null as T
  return (await res.json()) as T
}

async function toBody(body: UploadBody): Promise<BodyInit> {
  if (typeof body === 'string' || body instanceof Blob) return body as BodyInit
  if (body instanceof ArrayBuffer) return new Uint8Array(body)
  if (body instanceof Uint8Array) return body as BodyInit
  if (body instanceof ReadableStream) {
    return new Uint8Array(await new Response(body).arrayBuffer())
  }
  throw new Error('Tipo de corpo de upload não suportado.')
}

/** Obtém a release da tag configurada, criando-a se ainda não existir. */
export async function getOrCreateRelease(): Promise<GitHubRelease> {
  const { apiUrl, repo, tag } = settings()

  try {
    return await requestJson<GitHubRelease>(`${apiUrl}/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`)
  } catch (err) {
    if (!(err instanceof GitHubError) || err.status !== 404) throw err

    return requestJson<GitHubRelease>(`${apiUrl}/repos/${repo}/releases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tag_name: tag,
        name: 'Modpack Aurora',
        body: 'Arquivos do modpack Aurora Studios. Não edite manualmente — use o Aurora Admin.'
      })
    })
  }
}

/** Lista TODOS os assets da release, seguindo a paginação da API. */
export async function listReleaseAssets(release: GitHubRelease | number): Promise<GitHubAsset[]> {
  const { apiUrl, repo } = settings()
  const releaseId = typeof release === 'number' ? release : release.id
  const assets: GitHubAsset[] = []

  for (let page = 1; ; page++) {
    const batch = await requestJson<GitHubAsset[]>(
      `${apiUrl}/repos/${repo}/releases/${releaseId}/assets?per_page=100&page=${page}`
    )
    if (!Array.isArray(batch)) throw new Error('A GitHub API retornou uma lista de assets inválida.')
    assets.push(...batch)
    if (batch.length < 100) break
  }

  return assets
}

export function findAssetByName(assets: GitHubAsset[], name: string): GitHubAsset | undefined {
  return assets.find((asset) => asset.name === name)
}

export function findAssetById(assets: GitHubAsset[], id: number): GitHubAsset | undefined {
  return assets.find((asset) => asset.id === id)
}

export function readAssetMetadata(asset: GitHubAsset): AssetMetadata {
  if (!asset.label) return {}
  try {
    const parsed: unknown = JSON.parse(asset.label)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const raw = parsed as Record<string, unknown>
    const metadata: AssetMetadata = {}
    for (const key of ['name', 'path', 'sha1'] as const) {
      if (typeof raw[key] === 'string') metadata[key] = raw[key] as string
    }
    if (raw.type === 'MOD' || raw.type === 'CONFIG' || raw.type === 'FOLDER') metadata.type = raw.type
    return metadata
  } catch {
    // Assets antigos podem não ter metadados; isso não impede listar/publicar.
    return {}
  }
}

/** Faz o download de um asset (usado para ler o modpack.json atual). */
export async function downloadAsset(asset: GitHubAsset): Promise<Buffer> {
  const { apiUrl, repo } = settings()
  const res = await request(`${apiUrl}/repos/${repo}/releases/assets/${asset.id}`, {
    headers: { Accept: 'application/octet-stream' }
  })
  return Buffer.from(await res.arrayBuffer())
}

/** Obtém e interpreta o `modpack.json` da release. Retorna null quando ainda não existe. */
export async function downloadManifest(assets?: GitHubAsset[]): Promise<{ asset: GitHubAsset; manifest: Manifest } | null> {
  const list = assets ?? (await listReleaseAssets(await getOrCreateRelease()))
  const asset = findAssetByName(list, MANIFEST_ASSET)
  if (!asset) return null

  const raw = (await downloadAsset(asset)).toString('utf8')
  let manifest: Manifest
  try {
    manifest = JSON.parse(raw) as Manifest
  } catch {
    throw new Error('O modpack.json da release não é um JSON válido.')
  }
  return { asset, manifest }
}

/** Faz upload de um asset para la release via uploads.github.com.
 * Aceita Buffer/Uint8Array (128 MB cabem em memória), string, Blob ou stream.
 */
export async function uploadAsset(
  release: GitHubRelease | number,
  name: string,
  body: UploadBody,
  contentType = 'application/octet-stream',
  label?: string
): Promise<GitHubAsset> {
  const { repo } = settings()
  const releaseId = typeof release === 'number' ? release : release.id
  const payload = await toBody(body)
  const query = new URLSearchParams({ name })
  if (label) query.set('label', label)

  return requestJson<GitHubAsset>(
    `${UPLOADS_URL}/repos/${repo}/releases/${releaseId}/assets?${query.toString()}`,
    {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: payload
    }
  )
}

export async function deleteAsset(asset: GitHubAsset | number): Promise<void> {
  const { apiUrl, repo } = settings()
  const id = typeof asset === 'number' ? asset : asset.id
  await request(`${apiUrl}/repos/${repo}/releases/assets/${id}`, { method: 'DELETE' })
}

/**
 * Publica o manifesto: validação é feita pelo chamador ANTES de chamar esta função.
 * O asset antigo é removido primeiro porque o GitHub não aceita dois assets com o mesmo nome.
 */
export async function uploadManifest(files: ManifestEntry[], release?: GitHubRelease): Promise<GitHubAsset> {
  const target = release ?? (await getOrCreateRelease())
  const assets = await listReleaseAssets(target)
  const previous = findAssetByName(assets, MANIFEST_ASSET)
  if (previous) await deleteAsset(previous)

  return uploadAsset(target, MANIFEST_ASSET, JSON.stringify({ files }, null, 2), 'application/json')
}

/**
 * Resultado da verificação cruzada de um entry do manifesto
 */
export type ManifestVerification = {
  ok: boolean
  problems: string[]
}

/**
 * Verifica se um entry do manifesto corresponde a um asset existente.
 * Conferem SHA-1 e tamanho contra os bytes do asset na release.
 */
export async function verifyManifestEntry(
  entry: ManifestEntry,
  assets: GitHubAsset[]
): Promise<ManifestVerification> {
  const problems: string[] = []

  if (!entry.type || entry.type === 'FOLDER') {
    return { ok: true, problems: [] }
  }

  // Calcular o nome do asset esperado
  const assetName = decodeURIComponent(entry.url.split('/').pop())
  const asset = findAssetByName(assets, assetName)

  if (!asset) {
    problems.push(`Asset "${assetName}" não encontrado na release`)
    return { ok: false, problems }
  }

  // Verificar tamanho
  if (typeof entry.size === 'number' && entry.size !== asset.size) {
    problems.push(`"${assetName}": tamanho no manifesto (${entry.size}) difere do asset (${asset.size})`)
  }

  // Verificar SHA-1 se houver metadados com SHA
  const metadata = readAssetMetadata(asset)
  if (metadata.sha1 && typeof entry.sha1 === 'string') {
    // Baixar o asset para conferir o SHA
    try {
      const bytes = await downloadAsset(asset)
      const actualSha1 = createHash('sha1').update(bytes).digest('hex')
      if (actualSha1 !== entry.sha1) {
        problems.push(`"${assetName}": SHA-1 do asset (${actualSha1.slice(0, 10)}...) difere do manifesto (${entry.sha1.slice(0, 10)}...)`)
      }
      if (typeof entry.size === 'number' && bytes.length !== entry.size) {
        problems.push(`"${assetName}": tamanho real (${bytes.length}) difere do manifesto (${entry.size})`)
      }
    } catch (e) {
      problems.push(`"${assetName}": falha ao baixar para verificar SHA`)
    }
  }

  return { ok: problems.length === 0, problems }
}

/**
 * Verifica cross-platform que todos os entries do manifesto correspondem a assets válidos.
 * Bloqueia a publicação se houver inconsistências.
 */
export async function verifyManifestConsistency(files: ManifestEntry[]): Promise<string[]> {
  const problems: string[] = []
  const release = await getOrCreateRelease()
  const assets = await listReleaseAssets(release)

  for (const entry of files) {
    if (!entry.name || !entry.url) continue
    const result = await verifyManifestEntry(entry, assets)
    if (!result.ok) problems.push(...result.problems)
  }

  return problems
}

export type AuroraOverview = {
  assets: GitHubAsset[]
  manifest: Manifest | null
  repo: string
  tag: string
  baseUrl: string
}

/** Dados necessários para a página e para a rota `/api/aurora/assets`. */
export async function getAuroraOverview(): Promise<AuroraOverview> {
  const { repo, tag, baseUrl } = settings()
  const release = await getOrCreateRelease()
  const assets = await listReleaseAssets(release)
  const manifest = await downloadManifest(assets)

  return { assets, manifest: manifest?.manifest ?? null, repo, tag, baseUrl }
}