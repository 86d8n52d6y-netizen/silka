import { useEffect, useState } from 'react'

/** Bieżący czas, odświeżany po powrocie do aplikacji: iPhone potrafi trzymać ją w pamięci przez noc. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') setNow(Date.now()) }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  return now
}
