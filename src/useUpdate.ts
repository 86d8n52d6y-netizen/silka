import { useEffect, useRef } from 'react'

/** Nowa wersja włącza się sama po otwarciu i po powrocie do aplikacji, ale tylko gdy `idle`. */
export function useUpdate(idle: boolean, saved: () => Promise<unknown>) {
  const controlled = useRef(!!navigator.serviceWorker?.controller) // przy pierwszej wizycie nie ma czego odświeżać
  const ready = useRef(false) // nowa wersja jest w telefonie, na ekranie jeszcze stara
  useEffect(() => {
    const worker = navigator.serviceWorker
    if (!worker) return
    // otwarty dzień w kalendarzu albo panel „+”: coś jest właśnie wpisywane
    const apply = () => { if (ready.current && idle && !document.hidden && !document.querySelector('.sheet, .page:not([inert]) .day')) saved().then(() => location.reload()) }
    const changed = () => {
      ready.current = controlled.current
      controlled.current = true
      apply()
    }
    const back = () => {
      if (document.hidden) return
      apply()
      worker.getRegistration().then((r) => r?.update()).catch(() => {}) // bez internetu zostaje obecna wersja
    }
    worker.addEventListener('controllerchange', changed)
    document.addEventListener('visibilitychange', back)
    return () => {
      worker.removeEventListener('controllerchange', changed)
      document.removeEventListener('visibilitychange', back)
    }
  }, [idle, saved])
}
