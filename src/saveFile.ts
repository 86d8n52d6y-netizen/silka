import { toBackup } from './backup'
import type { Data } from './db'
import { isoDate } from './format'

/** Arkusz udostępniania iOS („Zachowaj w Plikach”), a gdy go nie ma, zwykłe pobranie. */
export async function saveFile(name: string, content: string, type: string) {
  const file = new File([content], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false // anulowane: kopii nie ma
    }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  return true
}

/** Kopia do Plików; true = zapisana. Wołać prosto z tapnięcia, bo tylko wtedy iPhone otwiera okno zapisu. */
export const saveBackup = (data: Data) => saveFile(`silka-kopia-${isoDate(Date.now())}.json`, toBackup(data), 'application/json')
