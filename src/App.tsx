import { useEffect, useState } from 'react'
import { requestPersist, type PersistState } from './storage'

export default function App() {
  const [persist, setPersist] = useState<PersistState | null>(null)
  useEffect(() => { requestPersist().then(setPersist, () => setPersist('nieobsługiwane')) }, [])

  return (
    <main>
      <h1>Siłka – etap E1</h1>
      <p>Przechowywanie danych: <strong>{persist ?? 'sprawdzam…'}</strong></p>
    </main>
  )
}
