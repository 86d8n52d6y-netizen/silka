import { useEffect } from 'react'

/** Ekran nie gaśnie, gdy liczy się czas; po powrocie do aplikacji blokadę trzeba wziąć od nowa. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return
    let lock: WakeLockSentinel | undefined
    let gone = false
    const take = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (gone) l.release(); else lock = l }, () => {})
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', take)
      lock?.release()
    }
  }, [on])
}
