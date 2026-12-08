export const kgText = (kg: number) => String(kg).replace('.', ',')
export const parseKg = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')))
export const dayText = (t: number) => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })
