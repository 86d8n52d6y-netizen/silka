// Makiety E3 (tymczasowe): przykładowa seria 2 z 3 na A1, liczby zmyślone.
const REST = 180
const all = (s) => document.querySelectorAll(s)
const put = (k, v) => all(`[data-${k}]`).forEach((el) => (el.textContent = v))
const root = document.documentElement
let set = 2, done = 1, kg = 120, reps = 8, timer

document.body.insertAdjacentHTML('beforeend', `
  <div class="dock glass">
    <div class="edit" id="edit" hidden>
      <div><button data-k="kg" data-d="-5" aria-label="5 kg mniej">−5</button><span><b data-kg></b> kg</span><button data-k="kg" data-d="5" aria-label="5 kg więcej">+5</button></div>
      <div><button data-k="reps" data-d="-1" aria-label="1 powtórzenie mniej">−1</button><span><b data-reps></b> powt.</span><button data-k="reps" data-d="1" aria-label="1 powtórzenie więcej">+1</button></div>
    </div>
    <button class="main" id="main"><span class="set-only">Seria zrobiona</span><span class="rest-only">Pomiń przerwę</span></button>
    <button class="alt set-only" id="alt" aria-expanded="false" aria-controls="edit">Inny wynik</button>
  </div>`)
const edit = document.getElementById('edit'), alt = document.getElementById('alt')

// talerze na jedną stronę (kierunek 2)
function plates() {
  const box = document.querySelector('[data-plates]')
  if (!box) return
  let side = kg / 2
  const out = []
  for (const p of [25, 20, 15, 10, 5, 2.5]) while (side >= p) { out.push(p); side -= p }
  box.innerHTML = out.map((p) => `<li class="p${String(p).replace('.', '_')}">${String(p).replace('.', ',')}</li>`).join('')
  box.setAttribute('aria-label', `Talerze na stronę: ${out.join(', ')} kg`)
  root.dataset.plate = String(out[0] ?? 5).replace('.', '_')
}

function paint() {
  put('kg', kg); put('reps', reps); put('set', Math.min(set, 3)); put('rir', set < 3 ? 2 : 1); put('done', done)
  all('progress').forEach((p) => (p.value = done))
  root.style.setProperty('--done', done / 21)
  all('[data-n]').forEach((el) => (el.dataset.state = +el.dataset.n < set ? 'done' : +el.dataset.n === set ? 'now' : 'next'))
  plates()
}

function stop() {
  clearInterval(timer)
  if (set > 3) return location.replace(location.pathname)
  document.body.classList.remove('rest')
}

document.getElementById('main').onclick = () => {
  if (document.body.classList.contains('rest')) return stop()
  all(`[data-n="${set}"] output`).forEach((o) => (o.textContent = `${kg}×${reps}`))
  set++; done++
  edit.hidden = true; alt.setAttribute('aria-expanded', 'false')
  const end = Date.now() + REST * 1000
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    put('time', `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`)
    root.style.setProperty('--left', left / REST)
    document.body.classList.toggle('ending', left <= 10)
    if (!left) stop()
  }
  document.body.classList.add('rest')
  paint(); tick()
  timer = setInterval(tick, 250)
}
alt.onclick = () => { edit.hidden = !edit.hidden; alt.setAttribute('aria-expanded', String(!edit.hidden)) }
edit.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.k === 'kg') kg = Math.max(0, kg + +b.dataset.d)
  else reps = Math.max(0, reps + +b.dataset.d)
  paint()
}
paint()
if (location.hash === '#przerwa') document.getElementById('main').click()
