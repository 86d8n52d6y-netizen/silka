import { expect, test } from 'vitest'
import { persistLabel } from './storage'

test('opis stanu przechowywania danych', () => {
  expect(persistLabel(true)).toBe('trwałe')
  expect(persistLabel(false)).toBe('nietrwałe')
  expect(persistLabel(undefined)).toBe('nieobsługiwane')
})
