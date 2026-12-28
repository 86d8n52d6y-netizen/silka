import type { ReactNode } from 'react'
import { exercises, type Muscle } from './plan'

// Piktogramy rysowane jedną kreską: .f to wypełnienie (głowa), .t cieńsza kreska (sprzęt).
const FIGURES = {
  suwnica: <><circle cx="13" cy="25" r="5.5" className="f" /><path d="M17 34 28 49 38 31 51 26M50 13l7 24" /><path d="M6 37 19 56" className="t" /></>,
  hantle: <><circle cx="13" cy="24" r="5.5" className="f" /><path d="M19 31 36 45 50 43 52 57M23 33 33 15M24 7v8M44 7v8" /><path d="M24 11h20M8 37 31 57" className="t" /></>,
  drazek: <><path d="M12 8h40" className="t" /><circle cx="32" cy="18" r="5.5" className="f" /><path d="M20 9 23 25 32 29 41 25 44 9M32 29v14l-6 7 2 8M32 43l7 6-1 9" /></>,
  uginanieNog: <><circle cx="21" cy="12" r="5.5" className="f" /><path d="M21 22v18h20l-5 14" /><path d="M11 17v30h16" className="t" /><circle cx="31" cy="55" r="3.5" className="f" /></>,
  prostowanieNog: <><circle cx="21" cy="12" r="5.5" className="f" /><path d="M21 22v18h18l17-7" /><path d="M11 17v30h22" className="t" /><circle cx="55" cy="27" r="3.5" className="f" /></>,
  wznosy: <><circle cx="32" cy="11" r="5.5" className="f" /><path d="M10 27 32 23l22 4M32 23v19l-7 15M32 42l7 15M8 20v13M56 20v13" /></>,
  brzuch: <><circle cx="48" cy="23" r="5.5" className="f" /><path d="M6 53h13l3-22 18-1 11 15" /><circle cx="53" cy="50" r="6" className="t" /><path d="M4 60h56" className="t" /></>,
  zwis: <><path d="M12 8h32" className="t" /><circle cx="35" cy="19" r="5.5" className="f" /><path d="M27 9v34l25-5" /></>,
  biceps: <><circle cx="28" cy="11" r="5.5" className="f" /><path d="M28 21v21l-6 16M28 42l8 16M28 24l5 13 13-8M41 22l9 12" /></>,
  triceps: <><circle cx="26" cy="19" r="5.5" className="f" /><path d="M27 29v16l-6 14M27 45l7 14M27 30l9-17-16-5" /><path d="M20 8 9 58" className="t" /></>,
  martwy: <><circle cx="13" cy="21" r="5.5" className="f" /><path d="M20 27 41 29 38 43l3 15M23 28l2 17" /><circle cx="25" cy="49" r="6" className="t" /></>,
  lawka: <><circle cx="10" cy="35" r="5.5" className="f" /><path d="M18 38h20l10-2 3 21M23 37V19" /><circle cx="23" cy="13" r="6" className="t" /><path d="M8 47h33M25 47v11" className="t" /></>,
  wioslowanie: <><circle cx="17" cy="14" r="5.5" className="f" /><path d="M22 22 37 42l10 5v11M25 26l14-3-8 13" /><circle cx="30" cy="39" r="3.5" className="f" /><path d="M12 28 29 52" className="t" /></>,
  przysiad: <><circle cx="32" cy="10" r="5.5" className="f" /><path d="M32 21v19M32 40 18 42l4 16M32 40l14 2-4 16M12 13v16M52 13v16" /><path d="M6 21h52" className="t" /></>,
} satisfies Record<string, ReactNode>

const OWN: Record<string, keyof typeof FIGURES> = {
  suwnica: 'suwnica', 'hantle-skos': 'hantle', rdl: 'martwy', 'prostowanie-nog': 'prostowanieNog', 'unoszenie-nog': 'zwis',
}
// reszta, także ćwiczenia dodane przez użytkownika, według głównego mięśnia
const BY_MUSCLE: Record<Muscle, keyof typeof FIGURES> = {
  klatka: 'lawka', najszerszy: 'drazek', 'górne plecy': 'wioslowanie', 'bark boczny': 'wznosy', 'bark przedni': 'wznosy', 'bark tylny': 'wioslowanie',
  biceps: 'biceps', triceps: 'triceps', czworogłowe: 'przysiad', dwugłowe: 'uginanieNog', pośladki: 'martwy', core: 'brzuch',
}

export function Pic({ exercise }: { exercise: string }) {
  return <svg className="pic" viewBox="0 0 64 64" aria-hidden="true">{FIGURES[OWN[exercise] ?? BY_MUSCLE[exercises[exercise].direct[0]]]}</svg>
}

const ICONS = {
  Trening: 'M6.5 7v10M3 9.5v5M17.5 7v10M21 9.5v5M6.5 12h11',
  Historia: 'M4 20v-9M10 20V4M16 20V10M22 20H2',
  Waga: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM8 10a5.5 5.5 0 0 1 8 0M12 10.5l1.5-2.5',
  Plan: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
  Ustawienia: 'M4 7h9M19 7h1M4 17h1M11 17h9M18.6 7a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0zM10.6 17a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0z',
  bieg: 'M17 4.2a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0zM6.5 11l2.5-3.2 4.2.4-2.7 5 4 2.6-1 5M10.3 13.4 8.6 17H4.5M13.2 8.4l2 3h3.3',
  boks: 'M8 20v-3.6C6 15 5 12.8 5 10.4A5.4 5.4 0 0 1 10.4 5H14a5 5 0 0 1 5 5v1.4c0 2.4-1 4-3 5V20zM8 16.4h8M5.4 11.4h5.4a2.2 2.2 0 0 0 0-4.4',
  wstecz: 'M14.5 5l-7 7 7 7',
  dalej: 'M9.5 5l7 7-7 7',
  menu: 'M4 8h16M4 16h16',
  zamknij: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
}
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
}
