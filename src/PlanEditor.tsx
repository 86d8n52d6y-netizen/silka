import { useRef, useState } from 'react'
import { updateSettings, type Data, type Settings } from './db'
import { kgText } from './format'
import { Pic } from './Pic'
import { exercises, firstName, LIMIT, link, move, MUSCLES, nameTaken, newItem, pdfPlans, plans, renumber, resize, unlink, without, type Exercise, type Muscle, type Plan, type PlanItem } from './plan'
import { ConfirmButton } from './ui'

type Props = { data: Data; run: (write: () => Promise<void>) => void }
type Save = (next: (items: PlanItem[]) => PlanItem[]) => void
/** Pozycje treningu zapisane w telefonie, a bez własnych zmian te z PDF. */
const itemsOf = (s: Settings, id: Plan['id']) => s.plans?.[id] ?? pdfPlans.find((p) => p.id === id)!.items

const REST = [45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300]
const restText = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`)
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const RIR = ['0', '1', '2', '3', '4']

function Pick({ label, value, options, onPick, show = String }: { label: string; value: string | number; options: readonly (string | number)[]; onPick: (v: string) => void; show?: (v: string | number) => string }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onPick(e.target.value)}>
        {value === '' && <option value="">Wybierz…</option>}
        {[...new Set([...options, ...(value === '' ? [] : [value])])].map((o) => <option key={o} value={o}>{show(o)}</option>)}
      </select>
    </label>
  )
}

export default function PlanEditor({ data, run }: Props) {
  const [id, setId] = useState<Plan['id']>('A')
  const [adding, setAdding] = useState('')
  const items = plans.find((p) => p.id === id)!.items
  const changed = data.settings.plans?.[id] !== undefined
  // zmiany liczone od tego, co jest w bazie, nie od tego, co akurat widać na ekranie
  const save: Save = (next) =>
    run(() => updateSettings((s) => ({ plans: { ...s.plans, [id]: renumber(id, next(itemsOf(s, id))) } })))
  const free = Object.values(exercises).filter((e) => !items.some((i) => i.exercise === e.id))
  const full = items.length >= LIMIT.exercises

  return (
    <>
      <h1>Plan</h1>
      <section className="tile" aria-label="Wybór treningu">
        <div className="segments" role="group" aria-label="Który trening">
          {plans.map((p) => <button key={p.id} aria-pressed={p.id === id} onClick={() => setId(p.id)}>{p.id === 'awaryjny' ? 'Awaryjny' : p.name}</button>)}
        </div>
        <p className="muted">Limit: {LIMIT.exercises} ćwiczeń po {LIMIT.sets} serie. Zmiany nie ruszają historii. Tapnij ćwiczenie, żeby je zmienić.</p>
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

      {items.map((item) => <Item key={`${id}.${item.exercise}`} item={item} items={items} save={save} run={run} />)}

      <section className="tile" aria-label="Nowa pozycja">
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
              <button disabled={!adding} onClick={() => { save((list) => (list.length < LIMIT.exercises && !list.some((i) => i.exercise === adding) ? [...list, newItem(id, adding, list)] : list)); setAdding('') }}>Dodaj na koniec</button>
            </div>
            <OwnExercise planId={id} data={data} run={run} />
          </>
        )}
      </section>
    </>
  )
}

/** Nazwa ćwiczenia w całej aplikacji. */
function NameField({ id, run }: { id: string; run: Props['run'] }) {
  const [text, setText] = useState<string>() // tylko w trakcie pisania
  const before = useRef('')
  const typed = (value: string) => value.trim() || firstName(id)
  const taken = text !== undefined && nameTaken(typed(text), id)

  return (
    <div className="full">
      <label>
        Nazwa
        <input
          value={text ?? exercises[id].name}
          placeholder={firstName(id)}
          maxLength={60}
          onFocus={() => { before.current = exercises[id].name }}
          onBlur={() => setText(undefined)}
          onChange={(e) => {
            setText(e.target.value)
            // zajęta nazwa: zostaje ta sprzed pisania, a nie jej urwany początek
            const name = nameTaken(typed(e.target.value), id) ? before.current : typed(e.target.value)
            run(() => updateSettings((s) => {
              const names = { ...s.names }
              if (name === firstName(id)) delete names[id]
              else names[id] = name
              return { names }
            }))
          }}
        />
      </label>
      <p className={taken ? 'warn' : 'muted'}>{taken ? 'Ćwiczenie o tej nazwie już jest na liście.' : 'Puste pole przywraca pierwszą nazwę.'}</p>
    </div>
  )
}

function Item({ item, items, save, run }: { item: PlanItem; items: PlanItem[]; save: Save; run: Props['run'] }) {
  const name = exercises[item.exercise].name
  const partner = items.find((i) => i.code === item.superset)
  // w superserii przerwa jest jedna, po drugim ćwiczeniu pary
  const firstOfPair = partner && items.indexOf(partner) > items.indexOf(item)
  // pozycja rozpoznawana po ćwiczeniu, bo kody zmieniają się przy przesuwaniu
  const here = (list: PlanItem[]) => list.find((i) => i.exercise === item.exercise)?.code ?? ''
  const change = (part: (current: PlanItem) => Partial<PlanItem>) => save((list) => list.map((i) => (i.exercise === item.exercise ? { ...i, ...part(i) } : i)))

  return (
    <section className="tile" aria-label={`${item.code} ${name}`}>
      <details>
        <summary>
          <Pic exercise={item.exercise} />
          <span>
            {item.code} {name}
            <small className="muted">{item.rir.length} × {item.reps.join('–')}{partner && ` · superseria z ${partner.code}`}</small>
          </span>
        </summary>
        <div className="fields">
          <NameField id={item.exercise} run={run} />
          <Pick label="Serie" value={item.rir.length} options={range(1, LIMIT.sets)} onPick={(v) => change((i) => ({ rir: resize(i.rir, Number(v)) }))} />
          <Pick label="Powt. od" value={item.reps[0]} options={range(1, 30)} onPick={(v) => change((i) => ({ reps: [Number(v), Math.max(Number(v), i.reps[1])] }))} />
          <Pick label="Powt. do" value={item.reps[1]} options={range(1, 30)} onPick={(v) => change((i) => ({ reps: [Math.min(Number(v), i.reps[0]), Number(v)] }))} />
          {item.rir.map((rir, n) => (
            <Pick key={n} label={`RIR S${n + 1}`} value={rir} options={RIR} onPick={(v) => change((i) => ({ rir: i.rir.map((r, at) => (at === n ? v : r)) }))} />
          ))}
          <div className="full">
            {firstOfPair
              ? <p className="muted">Przerwę po parze ustawiasz przy {partner.code}.</p>
              : <Pick label="Przerwa (od niej liczy timer)" value={item.rest[0]} options={REST} show={(v) => restText(Number(v))} onPick={(v) => change(() => ({ rest: [Number(v), Number(v)] }))} />}
          </div>
        </div>
        <div className="pair">
          <button onClick={() => save((list) => move(list, here(list), -1))}>Wyżej</button>
          <button onClick={() => save((list) => move(list, here(list), 1))}>Niżej</button>
        </div>
        <div className="choices">
          {partner
            ? <button onClick={() => save((list) => unlink(list, here(list)))}>Rozłącz superserię</button>
            : link(items, item.code) && <button onClick={() => save((list) => link(list, here(list)) ?? list)}>Superseria z następnym</button>}
          {items.length > 1 && <ConfirmButton confirm="Tapnij jeszcze raz: usuń z planu" onConfirm={() => save((list) => without(list, here(list)))}>Usuń z planu</ConfirmButton>}
        </div>
      </details>
    </section>
  )
}

const STEPS = ['0', '1', '1.25', '2.5', '5']
const stepText = (v: string | number) => (Number(v) === 0 ? 'bez ciężaru' : `+${kgText(Number(v))} kg`)
const empty = { name: '', sets: '', from: '', to: '', rir: '', rest: '', step: '', muscle: '' }

/** Ćwiczenie spoza PDF: wszystkie liczby wybiera użytkownik, nic nie jest podpowiadane. */
function OwnExercise({ planId, data, run }: { planId: Plan['id']; data: Data; run: Props['run'] }) {
  const [form, setForm] = useState(empty)
  const set = (part: Partial<typeof empty>) => setForm((f) => ({ ...f, ...part }))
  const name = form.name.trim()
  const taken = nameTaken(name)
  const ready = Object.values({ ...form, name }).every((v) => v !== '') && !taken

  const add = () => {
    const step = Number(form.step)
    const reps: [number, number] = [Number(form.from), Math.max(Number(form.from), Number(form.to))]
    const exercise: Exercise = {
      id: `wlasne-${crypto.randomUUID()}`,
      name,
      step: stepText(step),
      stepKg: step || undefined,
      direct: [form.muscle as Muscle],
      own: { reps, rir: Array<string>(Number(form.sets)).fill(form.rir), rest: [Number(form.rest), Number(form.rest)] },
    }
    run(() => updateSettings((s) => {
      const current = itemsOf(s, planId)
      if (current.length >= LIMIT.exercises) return {}
      // pozycja dostaje tymczasowy kod, renumber nada właściwy
      const item: PlanItem = { code: 'nowe', exercise: exercise.id, ...structuredClone(exercise.own!) }
      return { custom: [...(s.custom ?? []), exercise], plans: { ...s.plans, [planId]: renumber(planId, [...current, item]) } }
    }))
    setForm(empty)
  }

  return (
    <details>
      <summary>Własne ćwiczenie</summary>
      <div className="fields">
        <label className="full">Nazwa<input value={form.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} /></label>
        <Pick label="Serie" value={form.sets} options={range(1, LIMIT.sets)} onPick={(v) => set({ sets: v })} />
        <Pick label="Powt. od" value={form.from} options={range(1, 30)} onPick={(v) => set({ from: v })} />
        <Pick label="Powt. do" value={form.to} options={range(1, 30)} onPick={(v) => set({ to: v })} />
        <Pick label="RIR" value={form.rir} options={RIR} onPick={(v) => set({ rir: v })} />
        <Pick label="Skok" value={form.step} options={STEPS} show={stepText} onPick={(v) => set({ step: v })} />
        <Pick label="Mięsień" value={form.muscle} options={MUSCLES} onPick={(v) => set({ muscle: v })} />
        <div className="full"><Pick label="Przerwa" value={form.rest} options={REST} show={(v) => restText(Number(v))} onPick={(v) => set({ rest: v })} /></div>
      </div>
      {taken && name && <p className="warn">Ćwiczenie o tej nazwie już jest na liście.</p>}
      <div className="choices"><button disabled={!ready} onClick={add}>Dodaj własne</button></div>
      {data.settings.custom?.length ? <p className="muted">Usunięte z planu własne ćwiczenia zostają na liście „Dodaj ćwiczenie”.</p> : null}
    </details>
  )
}
