// Diretta OS, la regia · le 20 cornici.
// Il foglio della cornice sceglie lo stile (1…20), il precedente/successivo o uno a caso; la galleria /cornici li mostra
// tutti attorno a un video 16:9. Lo stato vero sta nel server (stato.cornice.stile), qui si legge e si manda.
import { $, R, fai, pulito, quando } from './nucleo.js'
import { CORNICI, NOME_CORNICE, STILE_CORNICE } from '/cornici.js'

const sel = $('#cn-stile')
sel.innerHTML = CORNICI.map((c) => `<option value="${c.n}">${String(c.n).padStart(2, '0')} · ${pulito(c.nome)}</option>`).join('')

sel.addEventListener('change', () => fai({ tipo: 'cornice', stile: +sel.value }))

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cn]')
  if (!b) return
  const v = b.dataset.cn
  if (v === 'caso') fai({ tipo: 'cornice', caso: true })
  else fai({ tipo: 'cornice', passo: +v })
})

function mostra() {
  const n = STILE_CORNICE(R.stato?.cornice?.stile)
  if (document.activeElement !== sel) sel.value = String(n)
  const dice = `${n}/${CORNICI.length} · ${NOME_CORNICE(n)}`
  if ($('#cn-dice').textContent !== dice) $('#cn-dice').textContent = dice
}

quando('stato', mostra)

// con la cornice scelta, [ e ] cambiano stile senza aprire il menu
document.addEventListener('keydown', (e) => {
  if (R.scelto !== 'cornice' || e.target?.matches?.('input, select, textarea') || document.querySelector('dialog[open]')) return
  if (e.key !== '[' && e.key !== ']') return
  e.preventDefault()
  fai({ tipo: 'cornice', passo: e.key === ']' ? 1 : -1 })
})
