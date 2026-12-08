import { useState, type ReactNode } from 'react'
import { updateSettings, type Data } from './db'
import { dayText, isoDate, kgText } from './format'
import { phaseStatus, protocol14 } from './logic'
import { Screen } from './ui'
import { warnings } from './warnings'

type Props = { data: Data; run: (write: () => Promise<void>) => void; themeSwitch: ReactNode; onBack: () => void }

export default function Guard({ data, run, themeSwitch, onBack }: Props) {
  const [now] = useState(() => Date.now())
  const { phase, phaseStart, lastDeload } = data.settings
  const status = phase === 'redukcja' && phaseStart ? phaseStatus(phaseStart, now, lastDeload) : undefined
  const check = phase === 'redukcja' && phaseStart ? protocol14(data.weighings, phaseStart, now) : undefined
  const alerts = warnings(data, now)

  return (
    <Screen title="Faza: redukcja lub masa" themeSwitch={themeSwitch} onBack={onBack}>
      <section className="tile" aria-label="Wybór fazy">
        <label className="swap">
          Faza
          <select
            value={phase ?? ''}
            onChange={(e) => {
              const chosen = (e.target.value || undefined) as 'redukcja' | 'masa' | undefined
              run(() => updateSettings({ phase: chosen, phaseStart: chosen ? (phaseStart ?? isoDate(Date.now())) : undefined, lastDeload: chosen ? lastDeload : undefined }))
            }}
          >
            <option value="">Wyłączona</option>
            <option value="redukcja">Redukcja</option>
            <option value="masa">Masa</option>
          </select>
        </label>
        {phase && (
          <label className="swap">
            Start fazy
            <input type="date" value={phaseStart ?? ''} onChange={(e) => { const value = e.target.value; if (value) run(() => updateSettings({ phaseStart: value })) }} />
          </label>
        )}
        {phase === 'masa' && <p className="muted">Zasady fazy masy dojdą w etapie rozszerzeń. Na razie aplikacja nic przy niej nie ocenia.</p>}
        {!phase && <p className="muted">Włącz redukcję, a aplikacja zacznie pilnować zasad z planu.</p>}
      </section>

      {phase === 'redukcja' && (
        <>
          {status ? (
            <section className="tile" aria-label="Kalendarz fazy">
              <p className="big">Tydzień {status.week}</p>
              <p>Plan: 8–12 tygodni. {status.end === 'trwa' ? 'Faza trwa.' : status.end === 'można kończyć' ? 'Możesz już kończyć.' : 'Minęło 12 tygodni: 1–2 tygodnie zerowego bilansu.'}</p>
              <p>Deload (co 6–8 tygodni): <b>{status.deload}</b>{lastDeload && `, ostatni ${dayText(Date.parse(lastDeload))}`}.</p>
              <div className="choices"><button onClick={() => run(() => updateSettings({ lastDeload: isoDate(Date.now()) }))}>Zrobiłem deload w tym tygodniu</button></div>
            </section>
          ) : <p className="muted">Faza jeszcze się nie zaczęła.</p>}
          <section className="tile" aria-label="Sygnały">
            <h2>Sygnały</h2>
            {alerts.length ? alerts.map((a) => <p className="warn" key={a}>{a}</p>) : <p>Brak sygnałów za dużego deficytu.</p>}
          </section>
          <section className="tile" aria-label="Pierwsze 14 dni">
            <h2>Pierwsze 14 dni</h2>
            {check ? (
              <p>{check.loss !== undefined && `Zmiana: ${kgText(check.loss)} kg w dół na tydzień. `}<b>{check.meaning}.</b> {check.action}.</p>
            ) : <p>Ocena po 14 dniach: waż się 3–4 razy w tygodniu i nie zmieniaj podaży.</p>}
          </section>
          <details className="workout">
            <summary>Kiedy zakończyć redukcję</summary>
            <ul>
              <li>Masz docelową masę ciała.</li>
              <li>Minęło 12 tygodni: wchodzisz na 1–2 tygodnie zerowego bilansu.</li>
              <li>Siła spada w 2 lub więcej ćwiczeniach mimo dobrego snu i białka.</li>
              <li>Jakość treningów i biegów spada przez 2–3 tygodnie.</li>
            </ul>
          </details>
        </>
      )}
    </Screen>
  )
}
