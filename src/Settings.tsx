import { useState, type ReactNode } from 'react'
import { parseBackup, toBackup, toCsv } from './backup'
import { replaceAll, updateSettings, type Data } from './db'
import { dayText, isoDate, kgText, parseKg } from './format'
import { exercises, pdfStep, WARMUP, WARMUP_MAX } from './plan'
import { ConfirmButton, Screen } from './ui'

type Props = { data: Data; run: (write: () => Promise<void>) => Promise<boolean>; themeSwitch: ReactNode }

/** Arkusz udostępniania iOS („Zachowaj w Plikach”), a gdy go nie ma, zwykłe pobranie. */
async function saveFile(name: string, content: string, type: string) {
  const file = new File([content], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false // anulowane: kopii nie ma
    }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  return true
}

export default function Settings({ data, run, themeSwitch }: Props) {
  const [found, setFound] = useState<Data>()
  const [message, setMessage] = useState('')
  const [restored, setRestored] = useState(0) // po przywróceniu kopii pola skoków czytają liczby od nowa
  const exportAs = async (kind: 'json' | 'csv') => {
    const saved = await saveFile(`silka-${kind === 'json' ? 'kopia' : 'tabela'}-${isoDate(Date.now())}.${kind}`, kind === 'json' ? toBackup(data) : toCsv(data), kind === 'json' ? 'application/json' : 'text/csv')
    if (saved && kind === 'json') run(() => updateSettings({ lastExport: Date.now() }))
  }

  return (
    <Screen title="Ustawienia">
      <section className="tile" aria-label="Wygląd">
        <h2>Kolory aplikacji</h2>
        {themeSwitch}
      </section>
      <section className="tile" aria-label="Rozgrzewka">
        <h2>Rozgrzewka</h2>
        <label className="swap">
          Domyślny czas
          <select value={data.settings.warmupMinutes ?? WARMUP} onChange={(e) => { const warmupMinutes = Number(e.target.value); run(() => updateSettings({ warmupMinutes })) }}>
            {Array.from({ length: WARMUP_MAX }, (_, i) => <option key={i} value={i + 1}>{i + 1} min</option>)}
          </select>
        </label>
      </section>
      <section className="tile" aria-label="Kopia danych">
        <h2>Kopia danych</h2>
        <p>Dane są tylko w tym telefonie. Usunięcie ikony kasuje je, więc rób kopię co tydzień i zapisuj ją w Plikach.</p>
        <p className="muted">{data.settings.lastExport ? `Ostatnia kopia: ${dayText(data.settings.lastExport)}.` : 'Jeszcze nie było kopii.'}</p>
        <div className="choices">
          <button onClick={() => exportAs('json')}>Zapisz kopię</button>
          <button onClick={() => exportAs('csv')}>Zapisz tabelę (CSV)</button>
        </div>
        <label className="swap">
          Przywróć z pliku kopii
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const input = e.target
              const file = input.files?.[0]
              if (!file) return
              setFound(undefined)
              try {
                setFound(parseBackup(await file.text()))
                setMessage('')
              } catch (error) {
                setMessage((error as Error).message)
              }
              input.value = '' // ten sam plik można wybrać ponownie
            }}
          />
        </label>
        {found && (
          <>
            <p>W pliku: treningi {found.workouts.length}, serie {found.sets.length}, ważenia {found.weighings.length}. Zastąpi to, co jest teraz w telefonie.</p>
            <div className="choices">
              <ConfirmButton
                confirm="Tapnij jeszcze raz: zastąp dane"
                onConfirm={async () => {
                  if (!(await run(() => replaceAll(found)))) return
                  setFound(undefined)
                  setRestored((n) => n + 1)
                  setMessage('Przywrócono dane z kopii.')
                }}
              >
                Przywróć tę kopię
              </ConfirmButton>
            </div>
          </>
        )}
        {message && <p className="warn" role="status">{message}</p>}
      </section>
      <section className="tile" aria-label="Skoki ciężaru">
        <h2>Skoki ciężaru</h2>
        <p className="muted">O ile aplikacja ma proponować więcej. Puste pole to najmniejszy skok z planu.</p>
        {Object.values(exercises).filter((e) => pdfStep(e.id) !== undefined).map((e) => (
          <StepField key={`${e.id}.${restored}`} id={e.id} data={data} run={run} />
        ))}
      </section>
    </Screen>
  )
}

function StepField({ id, data, run }: { id: string; data: Data; run: Props['run'] }) {
  const own = data.settings.steps?.[id]
  const [text, setText] = useState(own === undefined ? '' : kgText(own))
  return (
    <label className="swap">
      {exercises[id].name}
      <input
        inputMode="decimal"
        placeholder={`${kgText(pdfStep(id)!)} (plan: ${exercises[id].step})`}
        value={text}
        onChange={(e) => {
          const value = e.target.value
          setText(value)
          const kg = parseKg(value)
          const empty = value.trim() === ''
          if (!empty && !(kg > 0 && kg <= 20)) return
          run(() => updateSettings((s) => {
            const steps = { ...s.steps }
            if (empty) delete steps[id]
            else steps[id] = kg
            return { steps }
          }))
        }}
      />
    </label>
  )
}
