export type PersistState = 'trwałe' | 'nietrwałe' | 'nieobsługiwane'

export function persistLabel(granted: boolean | undefined): PersistState {
  if (granted === undefined) return 'nieobsługiwane'
  return granted ? 'trwałe' : 'nietrwałe'
}

export async function requestPersist(): Promise<PersistState> {
  return persistLabel(await navigator.storage?.persist?.())
}
