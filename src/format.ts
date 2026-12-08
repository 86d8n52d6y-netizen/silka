export const kgText = (kg: number) => String(kg).replace('.', ',')
export const parseKg = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')))
export const dayText = (t: number) => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })
/** Dzisiejsza data lokalna jako 'rrrr-mm-dd'. */
export const isoDate = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
