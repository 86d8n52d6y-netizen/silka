import { useState, type ReactNode } from 'react'

/** Działanie nieodwracalne: pierwsze tapnięcie pyta, drugie wykonuje; po 4 s pytanie znika. */
export function ConfirmButton({ children, confirm, onConfirm }: { children: ReactNode; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <button
      onClick={() => {
        if (asking) {
          setAsking(false)
          return onConfirm()
        }
        setAsking(true)
        setTimeout(() => setAsking(false), 4000)
      }}
    >
      {asking ? confirm : children}
    </button>
  )
}

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1>{title}</h1>
      {children}
    </>
  )
}
