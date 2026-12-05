// Diretta OS, la regia: quello che dice Camo Studio.
// Il server lo legge dai file di Camo (camo.mjs: il profilo, la scena, il livello web, il telefono, la fotocamera, chi
// legge la webcam) e lo mette in stato.camo. Qui diventa parole: il timbro in fondo al foglio dei pezzi, le righe
// nelle impostazioni (finestre.js le mette alla pagina «lente») e l'avviso sotto il monitor quando in Camo i pezzi
// non possono andare in onda.
import { $, LENTI, pulito, quando } from './nucleo.js'

const numero = (x) => String(x ?? '').replace('.', ',')
// da quanto: adesso, 12′, 1 h 20′
function da(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000))
  return m < 1 ? 'adesso' : m < 60 ? `da ${m}′` : `da ${Math.floor(m / 60)} h ${m % 60}′`
}
// chi legge la webcam virtuale. Camo segue solo il primo che l'ha aperta: se è il lettore di Diretta OS (l'occhio, il
// monitor dal vivo), non dice se intanto la legge anche qualcun altro
function inOnda(c) {
  const o = c.onda
  if (!o) return 'nessuno legge la webcam'
  return o.app ? `la webcam la legge <b>${pulito(o.app)}</b>, ${da(o.da)}` : 'la webcam la tiene l’occhio, camo non dice se la legge anche qualcun altro'
}

// le righe per le impostazioni
export function camoRighe(s) {
  const c = s.camo, sl = s.sensori.lente
  const pc = `i sensori del pc sono <b>${s.sensori.pc ? 'accesi' : 'fermi'}</b>, controller <b>${pulito(s.sensori.pad ?? 'nessuno')}</b>`
  if (!c) return ['aspetto i dati di camo studio', pc].join('<br>')
  if (!c.ok) return ['<b>camo studio non c’è</b> su questo pc: la lente si sceglie a mano', pc].join('<br>')
  const cam = c.camera, t = c.telefono, p = c.profilo, l = c.livello
  return [
    `camo studio ${pulito(c.versione ?? '')} è <b>${c.aperto === false ? 'chiuso' : 'acceso'}</b>${p ? `, manda <b>${p.w} × ${p.h} a ${p.fps}</b>` : ''}`,
    t ? `telefono <b>${pulito(t.nome)}</b>${t.collegato === true ? `, collegato ${t.via === 'wifi' ? 'in wifi' : 'col cavo'}` : t.collegato === false ? ', <b>staccato</b>' : ''}` : 'nessun telefono fra quelli di camo',
    cam && `fotocamera <b>${numero(cam.ottica)}×</b>, quindi lente <b>${LENTI[sl.file] ?? 'non si sa'}</b>${s.lenteModo !== 'auto' ? `. qui è forzata a mano sulla <b>${LENTI[s.lenteModo]}</b>` : ''}`,
    cam && `${cam.specchio ? 'specchiata' : 'dritta'}, zoom ${numero(cam.zoom)}×${cam.sfondo !== 'off' ? `, sfondo ${pulito(cam.sfondo)}` : ''}${cam.bianco ? `, bianco a ${cam.bianco} K` : ''}`,
    c.scena && `scena <b>${pulito(c.scena.nome)}</b>, livello web ${!l ? '<b>non c’è</b>' : l.nascosto ? '<b>nascosto</b>' : `in onda${l.pieno ? '' : ', non a tutto schermo'}${l.quanti > 1 ? `, ${l.quanti} livelli` : ''}`}`,
    c.aperto === false ? null : inOnda(c),
    pc,
  ].filter(Boolean).join('<br>')
}

// l'avviso sotto il monitor: solo quando Camo è acceso e i pezzi non possono andare in onda
export function camoAvviso(s) {
  const c = s.camo
  if (!c?.ok || c.aperto === false || !c.scena) return null
  const scena = `la scena «${pulito(c.scena.nome)}» di camo`
  if (!c.livello) return `<b>${scena} non ha il livello web</b>: i pezzi non vanno in onda`
  if (c.livello.nascosto) return `<b>in camo il livello web è nascosto</b> (${scena}): i pezzi non vanno in onda`
  if (!c.livello.pieno) return `<b>in camo il livello web non è a tutto schermo</b>: i pezzi vanno fuori posto`
  return null
}

// l'allarme grande sul monitor: quando i pezzi non possono andare in onda, non si può non vederlo
export function camoAllarme(s) {
  const c = s.camo
  if (!c?.ok || c.aperto === false || !c.scena) return null
  const scena = `la scena «${pulito(c.scena.nome)}» di camo`
  if (!c.livello) return { testo: `<b>i pezzi non vanno in onda</b><span>${scena} non ha il livello web</span>`, tasto: false }
  if (c.livello.nascosto) return { testo: `<b>i pezzi non vanno in onda</b><span>in camo il livello web è nascosto (${scena})</span>`, tasto: true }
  if (!c.livello.pieno) return { testo: `<b>i pezzi vanno fuori posto</b><span>in camo il livello web non è a tutto schermo</span>`, tasto: false }
  return null
}
function allarme(s) {
  const el = $('#camo-allarme')
  if (!el) return
  const a = camoAllarme(s)
  el.hidden = !a
  if (!a) return
  el.innerHTML = `${a.testo}${a.tasto ? ' <button class="tasto" data-camo-mostra="1">rimettilo in onda</button>' : ''}`
}

// il timbro, in fondo al foglio dei pezzi
function timbro(s) {
  const t = $('#camo-timbro'), c = s.camo
  if (!t) return
  t.hidden = !c?.ok
  if (!c?.ok) return
  const [tono, dice] = c.aperto === false ? ['', 'camo chiuso']
    : c.telefono?.collegato === false ? ['no', 'telefono staccato']
      : c.scena && !c.livello ? ['attesa', 'senza livello web']
        : c.livello?.nascosto ? ['attesa', 'livello nascosto']
          : c.onda?.app ? ['acceso', `in onda su ${c.onda.app.toLowerCase()}`]
            : ['ok', 'camo acceso']
  t.dataset.tono = tono
  if (t.textContent !== dice) t.textContent = dice
  t.title = [c.scena && `scena ${c.scena.nome}`, c.profilo && `${c.profilo.w} × ${c.profilo.h} a ${c.profilo.fps}`, c.onda?.app && da(c.onda.da)].filter(Boolean).join(', ')
}
quando('stato', timbro)
quando('stato', allarme)
