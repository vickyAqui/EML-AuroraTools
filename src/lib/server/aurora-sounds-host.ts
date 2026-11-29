/**
 * Fila de comandos entre o painel e a host AuroraSounds.
 *
 * O painel so guarda o .ogg temporariamente, ate o plugin na host buscar e
 * confirmar. A host e o unico lugar persistente dos audios.
 */
import { createHash, timingSafeEqual } from 'node:crypto'

export type HostCommandType = 'UPLOAD' | 'PLAY' | 'STOP' | 'DELETE'

export type HostCommand = {
  id: number
  type: HostCommandType
  sound: string
  sha1?: string
  url?: string
}

export type SoundInfo = {
  id: string
  sha1: string
  size: number
  updatedAt: string
}

type Staged = { bytes: Buffer; sha1: string; sound: string }

let nextId = Date.now()
const commands: HostCommand[] = []
const staged = new Map<number, Staged>()
const sounds = new Map<string, SoundInfo>()

/** Token compartilhado com plugins/AuroraSounds/config.yml na host. */
export function requireHostToken(request: Request): void {
  const expected = process.env.AURORA_SOUNDS_HOST_TOKEN
  if (!expected) {
    throw new Error('AURORA_SOUNDS_HOST_TOKEN nao esta configurado no painel.')
  }

  const header = request.headers.get('authorization') ?? ''
  const provided = header.toLowerCase().startsWith('bearer ')
    ? header.slice(7).trim()
    : new URL(request.url).searchParams.get('token') ?? ''

  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error('Token da host invalido.')
  }
}

export function enqueue(
  type: HostCommandType,
  sound: string,
  options: { sha1?: string; bytes?: Buffer } = {}
): HostCommand {
  const id = ++nextId
  const command: HostCommand = {
    id,
    type,
    sound,
    sha1: options.sha1
  }

  if (type === 'UPLOAD' && options.bytes && options.sha1) {
    staged.set(id, { bytes: options.bytes, sha1: options.sha1, sound })
    command.url = `/api/aurora/sounds/staged/${id}`
    sounds.set(sound, {
      id: sound,
      sha1: options.sha1,
      size: options.bytes.length,
      updatedAt: new Date().toISOString()
    })
  }

  if (type === 'DELETE') sounds.delete(sound)
  commands.push(command)
  return command
}

export function listCommands(after: number): { commands: HostCommand[]; cursor: number } {
  const pending = commands.filter((command) => command.id > after)
  return { commands: pending, cursor: after }
}

export function getStaged(id: number): Staged | undefined {
  return staged.get(id)
}

export function ack(ids: number[]): number {
  const wanted = new Set(ids)
  for (const id of ids) staged.delete(id)
  for (let i = commands.length - 1; i >= 0; i--) {
    if (wanted.has(commands[i].id)) commands.splice(i, 1)
  }
  return ids.length
}

export function listSounds(): SoundInfo[] {
  return [...sounds.values()].sort((a, b) => a.id.localeCompare(b.id))
}

/** A host informa quais arquivos realmente estão nela, sem enviar os bytes. */
export function reportSounds(items: Array<{ id: string; sha1: string; size: number }>): void {
  const reported = new Set<string>()
  for (const item of items) {
    if (!/^[a-z0-9_]+$/.test(item.id) || !/^[0-9a-f]{40}$/i.test(item.sha1)) continue
    reported.add(item.id)
    const previous = sounds.get(item.id)
    sounds.set(item.id, {
      id: item.id,
      sha1: item.sha1.toLowerCase(),
      size: item.size,
      updatedAt: previous?.updatedAt ?? new Date().toISOString()
    })
  }
  for (const id of sounds.keys()) {
    if (!reported.has(id)) sounds.delete(id)
  }
}

export function sha1Hex(bytes: Buffer): string {
  return createHash('sha1').update(bytes).digest('hex')
}
