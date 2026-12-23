import { useEffect, useState } from 'react'
import { updateSettings, type Data } from './db'
import { clock } from './format'
import { WARMUP } from './plan'
import { Ring } from './ui'
import { useFlash } from './useFlash'
import { useWakeLock } from './useWakeLock'

/** Odliczanie rozgrzewki przed treningiem; godzina końca jest w bazie, więc zamknięcie aplikacji go nie przerywa. */
export default function Warmup({ data, run, next }: { data: Data; run: (write: () => Promise<void>) => void; next: string }) {
  const { warmupUntil: until, warmupMinutes: minutes = WARMUP } = data.settings
  const [now, setNow] = useState(() => Date.now())
  const [flash, setFlash] = useFlash('Rozgrzewka skończona')
  useWakeLock(until !== undefined)
  useEffect(() => {
    if (until === undefined) return
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t < until) return
      clearInterval(id)
      setFlash(true)
      run(() => updateSettings({ warmupUntil: undefined }))
    }, 250)
    return () => clearInterval(id)
  }, [until, run, setFlash])

  if (until === undefined) {
    return (
      <>
        <div className="choices">
          <button onClick={() => { const t = Date.now(); setNow(t); run(() => updateSettings({ warmupUntil: t + minutes * 60_000 })) }}>Rozgrzewka: {minutes} min</button>
        </div>
        {flash}
      </>
    )
  }
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <section className="hero" aria-label="Rozgrzewka">
      <Ring fraction={Math.min(1, left / (minutes * 60))}>
        <p>Rozgrzewka</p>
        <p className="target time" role="timer">{clock(left)}</p>
        <p>Potem: {next}</p>
      </Ring>
      <div className="choices"><button onClick={() => run(() => updateSettings({ warmupUntil: undefined }))}>Zakończ rozgrzewkę</button></div>
    </section>
  )
}
