import { useEffect, useRef, useState } from 'react'
import { RunForm } from './Calendar'
import { addActivity, saveWeighing, type Data } from './db'
import { isoDate, kgText } from './format'
import { Icon } from './Pic'
import { useNow } from './useNow'
import { WeightForm } from './Weight'

const KINDS = [['waga', 'Waga'], ['bieg', 'Bieg'], ['boks', 'Boks']] as const

type Props = { data: Data; save: (write: () => Promise<void>, text: string) => void; onClose: () => void }

/** „+” w menu: waga, bieg albo boks na dziś, z każdego ekranu. */
export default function Add({ data, save, onClose }: Props) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('waga')
  const now = useNow()
  const date = isoDate(now)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current!.showModal()
    dialog.current!.focus() // inaczej obwódka ląduje od razu na „Zamknij”
  }, [])

  return (
    <dialog className="sheet" ref={dialog} tabIndex={-1} aria-label="Dodaj na dziś" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div>
        <header><h2>Dodaj na dziś</h2><button className="round" aria-label="Zamknij" onClick={onClose}><Icon name="zamknij" /></button></header>
        <div className="kinds" role="group" aria-label="Co dodać">
          {KINDS.map(([id, name]) => <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)}><Icon name={id === 'waga' ? 'Waga' : id} />{name}</button>)}
        </div>
        {kind === 'waga' && <WeightForm data={data} now={now} onSave={(w) => save(() => saveWeighing(w), `Zapisane: ${kgText(w.kg)} kg`)} />}
        {kind === 'bieg' && <RunForm onSave={(run) => save(() => addActivity({ date, ...run }), `Zapisane: bieg ${kgText(run.km!)} km`)} />}
        {kind === 'boks' && <div className="choices"><button onClick={() => save(() => addActivity({ date, kind: 'boks' }), 'Zapisane: boks')}>Zapisz boks</button></div>}
      </div>
    </dialog>
  )
}
