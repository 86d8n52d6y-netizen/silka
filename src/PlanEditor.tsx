import { useState, type ReactNode } from 'react'
import { updateSettings, type Data } from './db'
import { exercises, LIMIT, newItem, pdfPlans, plans, resize, without, type Plan, type PlanItem } from './plan'
import { ConfirmButton, Screen } from './ui'

type Props = { data: Data; run: (write: () => Promise<void>) => void; themeSwitch: ReactNode; onBack: () => void }

const REST = [45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300]
const restText = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`)
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

export default function PlanEditor({ data, run, themeSwitch, onBack }: Props) {
  const [id, setId] = useState<Plan['id']>('A')
  const [adding, setAdding] = useState('')
  const items = plans.find((p) => p.id === id)!.items
  const changed = data.settings.plans?.[id] !== undefined
  // zmiany liczone od tego, co jest w bazie, nie od tego, co akurat widać na ekranie
  const save = (next: (items: PlanItem[]) => PlanItem[]) =>
    run(() => updateSettings((s) => ({ plans: { ...s.plans, [id]: next(s.plans?.[id] ?? structuredClone(pdfPlans.find((p) => p.id === id)!.items)) } })))
  const change = (code: string, part: (item: PlanItem) => Partial<PlanItem>) => save((list) => list.map((i) => (i.code === code ? { ...i, ...part(i) } : i)))
  const free = Object.values(exercises).filter((e) => !items.some((i) => i.exercise === e.id))
  const full = items.length >= LIMIT.exercises

  const select = (label: string, value: string | number, options: (string | number)[], onPick: (v: string) => void, show: (v: string | number) => string = String) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onPick(e.target.value)}>
        {[...new Set([...options, value])].map((o) => <option key={o} value={o}>{show(o)}</option>)}
      </select>
    </label>
  )

  return (
    <Screen title="Edytuj plan" themeSwitch={themeSwitch} onBack={onBack}>
      <section className="tile" aria-label="Wybór treningu">
        <label className="swap">
          Który trening
          <select value={id} onChange={(e) => setId(e.target.value as Plan['id'])}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <p className="muted">Limit: {LIMIT.exercises} ćwiczeń po {LIMIT.sets} serie. Zmiany nie ruszają historii.</p>
        {changed && (
          <>
            <p className="warn">Ten trening różni się od planu z PDF.</p>
            <div className="choices">
              <ConfirmButton
                confirm="Tapnij jeszcze raz: przywróć"
                onConfirm={() => run(() => updateSettings((s) => {
                  const own = { ...s.plans }
                  delete own[id]
                  return { plans: own }
                }))}
              >
                Przywróć plan z PDF
              </ConfirmButton>
            </div>
          </>
        )}
      </section>

      {items.map((item) => {
        const name = exercises[item.exercise].name
        const partner = items.find((i) => i.code === item.superset)
        // w superserii przerwa jest jedna, po drugim ćwiczeniu pary
        const firstOfPair = partner && items.indexOf(partner) > items.indexOf(item)
        return (
          <section className="tile" key={item.code} aria-label={`${item.code} ${name}`}>
            <h2>{item.code} {name}</h2>
            <div className="fields">
              {select('Serie', item.rir.length, range(1, LIMIT.sets), (v) => change(item.code, (i) => ({ rir: resize(i.rir, Number(v)) })))}
              {select('Powt. od', item.reps[0], range(1, 30), (v) => change(item.code, (i) => ({ reps: [Number(v), Math.max(Number(v), i.reps[1])] })))}
              {select('Powt. do', item.reps[1], range(1, 30), (v) => change(item.code, (i) => ({ reps: [Math.min(Number(v), i.reps[0]), Number(v)] })))}
              {item.rir.map((rir, n) => (
                <span key={n}>{select(`RIR S${n + 1}`, rir, ['0', '1', '2', '3', '4'], (v) => change(item.code, (i) => ({ rir: i.rir.map((r, at) => (at === n ? v : r)) })))}</span>
              ))}
              <span className="full">
                {firstOfPair
                  ? <p className="muted">Superseria z {partner.code}: przerwę po parze ustawiasz przy {partner.code}.</p>
                  : select('Przerwa (od niej liczy timer)', item.rest[0], REST, (v) => change(item.code, () => ({ rest: [Number(v), Number(v)] })), (v) => restText(Number(v)))}
              </span>
            </div>
            {items.length > 1 && (
              <div className="choices">
                <ConfirmButton confirm="Tapnij jeszcze raz: usuń z planu" onConfirm={() => save((list) => without(list, item.code))}>Usuń z planu</ConfirmButton>
              </div>
            )}
          </section>
        )
      })}

      <section className="tile" aria-label="Dodaj ćwiczenie">
        {full ? (
          <p className="muted">Masz {items.length} ćwiczeń, to limit. Żeby dodać inne, najpierw usuń któreś.</p>
        ) : (
          <>
            <label className="swap">
              Dodaj ćwiczenie
              <select value={adding} onChange={(e) => setAdding(e.target.value)}>
                <option value="">Wybierz…</option>
                {free.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
            <div className="choices">
              <button disabled={!adding} onClick={() => { save((list) => (list.length < LIMIT.exercises ? [...list, newItem(id, adding, list)] : list)); setAdding('') }}>Dodaj na koniec</button>
            </div>
          </>
        )}
      </section>
    </Screen>
  )
}
