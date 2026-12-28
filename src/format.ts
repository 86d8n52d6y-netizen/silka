export const kgText = (kg: number) => String(kg).replace('.', ',')
export const parseKg = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')))
/** Kilogramy jako tony z jednym miejscem po przecinku. */
export const tons = (kg: number) => kgText(Math.round(kg / 100) / 10)
/** Jedna seria w tabelach: bez obciążenia same powtórzenia. */
export const setText = (s: { kg: number; reps: number }) => (s.kg ? `${kgText(s.kg)} × ${s.reps}` : `${s.reps} powt.`)
/** Sekundy jako 'm:ss'. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const dayText = (t: number) => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })
/** Dzisiejsza data lokalna jako 'rrrr-mm-dd'. */
export const isoDate = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
