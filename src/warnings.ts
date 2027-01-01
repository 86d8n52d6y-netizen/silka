// Sygnały Strażnika: pokazywane na starcie i na ekranie fazy, tylko przy włączonej redukcji.
import type { Data } from './db'
import { droppedExercises, weightSignal } from './logic'
import { exercises } from './plan'

export function warnings({ sets, weighings, settings }: Data, now: number): string[] {
  if (settings.phase !== 'redukcja') return []
  const out: string[] = []
  const dropped = droppedExercises(sets, now)
  // spadek w 2 ćwiczeniach głównych (sygnał 1 z PDF)
  if (dropped.length >= 2) out.push(`Spadek ciężaru 2 tygodnie z rzędu (${dropped.map((id) => exercises[id].name).join(', ')}): dodaj 200–300 kcal, głównie z węglowodanów.`)
  if (weightSignal(weighings, now)) out.push('Masa spada szybciej niż 0,7 kg na tydzień przez 2 tygodnie: dodaj 200 kcal.')
  return out
}
