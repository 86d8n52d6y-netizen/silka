import { useEffect, useState } from 'react'

/** Błysk na cały ekran na koniec przerwy i rozgrzewki (bez dźwięku, decyzja użytkownika). */
export function useFlash(text: string) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!on) return
    const id = setTimeout(() => setOn(false), 2000)
    return () => clearTimeout(id)
  }, [on])
  return [on && <div className="flash" role="status"><span>{text}</span></div>, setOn] as const
}
