// Diretta OS · il tasto «ottimizza» della regia: quando la diretta lagga fa posto a quello che va in onda, senza
// cambiare niente di quello che va in onda.
//
// Il lavoro su Windows lo fa ottimizza.exe (ottimizza.cs, compilato qui con csc in cache/): la diretta (Camo, Discord,
// OBS) sui core veloci e sopra il normale, quello che pesa in sottofondo in «efficienza», la memoria dei programmi in
// sottofondo svuotata se la RAM è poca, i Chromium senza finestra rimasti appesi chiusi. Qui c'è quello che riguarda
// Diretta OS:
// - l'ffmpeg del lettore, se è cresciuto troppo, si richiude con le buone (si riapre da solo se serve);
// - le copie di prova di Diretta OS (un altro server.mjs coi suoi aiutanti) si spengono con le buone, con l'azione
//   «spegniti» sulla loro porta; se dopo otto secondi sono ancora accese si chiudono di forza, ma solo se non leggono la
//   webcam di Camo (chiuderla di colpo mandava il pc in schermata blu). Lo fa solo il server principale;
// - «ripristina» rimette priorità ed EcoQoS com'erano (cache/ottimizza.txt dice a chi).
import fs from 'node:fs'
import path from 'node:path'
import { execFile, spawnSync } from 'node:child_process'

const CSC = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe'
const TROPPO = { mb: 700, privata: 1200 } // l'ffmpeg del lettore sta sui 150–250 MB: oltre questo si richiude
const gb = (mb) => (mb / 1024).toFixed(1).replace('.', ',')
const vivo = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms))
const esegui = (exe, arg, ms = 30000) => new Promise((ok) => {
  execFile(exe, arg, { windowsHide: true, timeout: ms, maxBuffer: 1 << 20 }, (e, out) => {
    try { ok(JSON.parse(out)) } catch { ok({ ok: false, dice: e?.message ?? 'risposta non valida' }) }
  })
})

// le porte su cui ascolta un processo (netstat, una volta sola)
function porte(pids) {
  const r = spawnSync('netstat', ['-ano', '-p', 'TCP'], { encoding: 'utf8', windowsHide: true })
  const m = new Map()
  for (const riga of (r.stdout ?? '').split(/\r?\n/)) {
    const x = riga.trim().split(/\s+/)
    if (x.length < 5 || !/LISTEN/i.test(x[3])) continue
    const pid = +x[4], porta = +x[1].split(':').pop()
    if (pids.includes(pid) && /^(127\.0\.0\.1|0\.0\.0\.0):/.test(x[1])) m.set(pid, [...(m.get(pid) ?? []), porta])
  }
  return m
}

// qui       la cartella di Diretta OS
// lettore   il lettore (lettore.mjs): pid, riavvia
// principale  questo è il server vero (porta di sempre): solo lui spegne le copie
// diretta   nomi di programmi in più da trattare come diretta (config.json → ottimizza.diretta)
export function creaOttimizza({ qui, log, lettore, principale = true, diretta = [] }) {
  const file = path.join(qui, 'cache', 'ottimizza.txt')
  let exe, lavora = null, ultimo = null

  function aiutante() {
    if (exe !== undefined) return exe
    const out = path.join(qui, 'cache', 'ottimizza.exe'), cs = path.join(qui, 'ottimizza.cs')
    try {
      const vecchio = fs.existsSync(out) ? fs.statSync(out).mtimeMs : 0
      if (!vecchio || fs.statSync(cs).mtimeMs > vecchio) {
        fs.mkdirSync(path.dirname(out), { recursive: true })
        const r = spawnSync(CSC, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', `/out:${out}`, cs], { stdio: 'ignore', windowsHide: true })
        if (r.status === 0 && fs.existsSync(out)) log('ottimizza: aiutante compilato')
      }
      exe = fs.existsSync(out) ? out : null
    } catch (e) { log('ottimizza: aiutante non compilato,', e.message); exe = null }
    return exe
  }

  // le copie di prova: prima con le buone, poi (se non tengono la webcam di Camo) di forza
  async function spegniCopie(copie) {
    const fatte = []
    if (!copie.length) return fatte
    const sue = porte(copie.map((c) => c.pid))
    for (const c of copie) {
      const p = sue.get(c.pid) ?? []
      for (const porta of p) {
        try { await fetch(`http://127.0.0.1:${porta}/api/azione`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo: 'spegniti' }), signal: AbortSignal.timeout(1500) }) } catch {}
      }
      const fino = Date.now() + 8000
      while (vivo(c.pid) && Date.now() < fino) await aspetta(250)
      let come = vivo(c.pid) ? null : 'con le buone'
      if (!come && !c.camo) {
        spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        for (const x of c.albero) if (x !== c.pid && vivo(x)) spawnSync('taskkill', ['/PID', String(x), '/F'], { stdio: 'ignore', windowsHide: true })
        come = 'di forza'
      }
      const porta = p.find((x) => x >= 2350 && x < 2360) ?? p[0]
      log(`ottimizza: copia di Diretta OS ${porta ? `sulla ${porta} ` : ''}${come ? `spenta ${come}` : 'ancora accesa: legge la webcam di Camo, non la chiudo di forza'}`)
      fatte.push({ porta: porta ?? null, come, mb: c.mb, cpu: c.cpu })
    }
    return fatte
  }

  async function applica() {
    const x = aiutante()
    if (!x) return { ok: false, dice: 'non riesco a compilare ottimizza.cs (serve il .NET Framework 4 di Windows)' }
    // (DIRETTA_OTTIMIZZA_PROVA=1: dice cosa farebbe e non tocca niente, nemmeno il lettore e le copie)
    const prova = !!process.env.DIRETTA_OTTIMIZZA_PROVA
    const r = await esegui(x, [prova ? 'prova' : 'applica', String(process.pid), qui, file, principale ? '1' : '0', diretta.join(',')])
    if (!r.ok) { log('ottimizza:', r.dice); return r }
    if (prova) { r.copie = []; r.lettoreRichiuso = false; r.fermoDa = lettore.fermoDa(); r.dice = `prova, non ho toccato niente. ${racconta(r)}`; return r }
    // l'ffmpeg del lettore cresciuto troppo: si richiude con le buone
    const l = r.lettore
    r.lettoreRichiuso = !!(l && (l.mb > TROPPO.mb || l.privata > TROPPO.privata) && l.pid === lettore.pid())
    if (r.lettoreRichiuso) { log(`ottimizza: l'ffmpeg del lettore è a ${l.mb} MB (${l.privata} MB di memoria sua)`); await lettore.riavvia() }
    r.fermoDa = lettore.fermoDa()
    r.copie = principale ? await spegniCopie(r.copie ?? []) : []
    r.dice = racconta(r)
    r.alle = Date.now()
    ultimo = r
    log('ottimizza:', r.dice.replace(/<[^>]+>/g, ''))
    return r
  }

  async function ripristina() {
    const x = aiutante()
    if (!x) return { ok: false, dice: 'manca ottimizza.exe' }
    if (!fs.existsSync(file)) return { ok: true, rimessi: 0, dice: 'non c’era niente da rimettere' }
    const r = await esegui(x, ['ripristina', file])
    r.dice = r.ok ? `rimessi com’erano ${r.rimessi} programmi` : r.dice
    log('ottimizza:', r.dice)
    ultimo = null
    return r
  }

  return {
    // (premuto due volte di fila: la seconda aspetta la prima)
    applica: () => (lavora ??= applica().finally(() => { lavora = null })),
    ripristina,
    stato: () => ({ attivo: fs.existsSync(file), ultimo }),
  }
}

// il resoconto, in parole, per la regia (HTML semplice: solo <b>; i nomi dei programmi passano da pulito)
const pulito = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
function racconta(r) {
  const f = []
  const ram = r.ram
  if (ram) f.push(ram.dopo - ram.prima > 300 ? `ram libera da <b>${gb(ram.prima)}</b> a <b>${gb(ram.dopo)} GB</b>` : `ram libera <b>${gb(ram.dopo)} GB</b> su ${gb(ram.totale)}`)
  if (r.lettoreRichiuso) f.push(`l’ffmpeg dell’anteprima era a <b>${gb(r.lettore.privata)} GB</b>: richiuso con le buone`)
  if (r.fermoDa > 5000) f.push(`<b>camo non manda immagini</b> da ${Math.round(r.fermoDa / 1000)} s: guarda il telefono`)
  const spente = r.copie.filter((c) => c.come), accese = r.copie.filter((c) => !c.come)
  if (spente.length) f.push(`${spente.length === 1 ? 'spenta la copia di prova' : `spente ${spente.length} copie di prova`} di diretta os${spente.some((c) => c.porta) ? ` (${spente.map((c) => c.porta).filter(Boolean).join(', ')})` : ''}`)
  if (accese.length) f.push(`<b>una copia di prova legge la webcam di camo</b>: chiudila tu, con riavvia o ferma`)
  const ch = r.chiusi ?? []
  const headless = ch.filter((c) => /chromium/.test(c.cosa)), orfani = ch.filter((c) => /aiutante/.test(c.cosa))
  if (headless.length) f.push(`${headless.length === 1 ? 'chiuso un chromium senza finestra' : `chiusi ${headless.length} chromium senza finestra`}, appeso da ${Math.round(Math.max(...headless.map((c) => c.minuti)) / 60) || 'meno di un'} h`)
  if (orfani.length) f.push(`chiusi ${orfani.length} aiutanti rimasti senza server`)
  const testa = [...new Set((r.diretta ?? []).filter((n) => !/webview/i.test(n)).map((n) => n.replace(/(.)studio$/i, '$1 studio').toLowerCase()))]
  if (testa.length) f.push(`in testa: <b>${pulito(testa.join(', '))}</b>`)
  if (r.efficienza) f.push(`in efficienza ${r.efficienza} programmi${r.pesanti?.length ? ` (i più pesanti: ${pulito(r.pesanti.slice(0, 3).map((p) => p.nome.toLowerCase()).join(', '))})` : ''}`)
  if (r.svuotati) f.push(`svuotata la memoria di ${r.svuotati}`)
  return f.length ? f.join('. ') : 'niente da fare: è già tutto leggero'
}
