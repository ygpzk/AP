import { Lcd, C } from './lcd.js'
import * as icone from './icone.js'
import * as zaino from '../../../messaggi/zaino.js'
import * as sfide from '../../../messaggi/sfide.js'
import { fmt, fmtCorto, serverOnline, fai as chiedi } from '../../../giochi/pzk.js'
import { DOVE, aMezzanotte } from '../../programmi/sfide.js'
import { corto, destra, elenco, muovi, pagine } from './pezzi.js'

const bm = (id, lato) => icone.bitmap(id, lato) ?? icone.bitmap('app-sfide', lato)
const righe = () => { const o = sfide.oggi(); return [...o.sfide.map((x) => ({ sfida: x })), { bonus: o }] }
const bonusVero = (n) => Math.round(n * zaino.moltiplicatore() * (1 + zaino.bonus('sfide')) * 2) / 2
const dove = (s) => { const [app, comando] = DOVE[s.id] ?? ['chat'], m = /^\S+ (\d+)$/.exec(comando ?? ''); return { app, comando, posta: m ? Number(m[1]) : 0 } }
const NOMI = { negozio: 'lo shop', quiz: 'il quiz', missioni: 'le quest', chat: 'la chat' }
const muta = () => serverOnline() === false
const ORO = C.oro, FATTA = C.verde, STRADA = C.blu
const targa = (l, xd, y, s, col) => { const w = Lcd.larghezza(s); l.riempi(xd - w - 2, y - 1, w + 4, 9, col); l.testo(xd - w, y, s, { col: C.nero }) }

export function vista(os) {
  const st = { sel: 0, da: 0 }
  async function fai(r, x) {
    if (r.bonus) {
      const o = r.bonus
      if (o.bonusRiscosso) return x.dì(true, `bonus già preso · serie di ${o.serie}`)
      if (!o.sfide.length) {
        const e = await x.aspetta('chiedo le sfide', () => chiedi('sfide.oggi'))
        if (!e || !x.qui()) return
        if (!e.ok) return x.dì(false, e.errore ?? 'la banca non risponde: riprova')
        return sfide.oggi().sfide.length ? undefined : x.dì(false, 'la banca prepara le sfide: aspetta')
      }
      if (!o.bonusPronto) return x.dì(false, 'prima le tre sfide')
      const e = await x.aspetta('riscuoto', () => sfide.riscuotiBonus())
      if (!e || !x.qui()) return
      if (!e.ok) return x.dì(false, e.errore)
      os.suoni.sigla('moneta')
      return x.dì(true, `+${fmt(e.pzk)} $pzk e una cassa · serie ${e.serie}`)
    }
    const s = r.sfida
    if (s.riscossa) return x.dì(true, 'questa è fatta e riscossa')
    if (s.pronta) {
      const e = await x.aspetta('riscuoto', () => sfide.riscuoti(s.id))
      if (!e || !x.qui()) return
      if (!e.ok) return x.dì(false, e.errore)
      os.suoni.sigla('moneta')
      return x.dì(true, `+${fmt(e.pzk)} $pzk e +${e.xp} xp${e.livello ? ` · livello ${e.livello}!` : ''}`)
    }
    const { app, comando, posta } = dove(s)
    if (posta) {
      const s2 = await os.dialogo({ titolo: 'giochi?', icona: 'pzk', testo: `in chat parte «${comando}»: punti ${fmt(posta)} $pzk puliti, e si possono perdere.`, tasti: ['no', 'gioca'] })
      if (s2 !== 'gioca' || !x.qui()) return
    }
    os.apri(app, comando ? { comando } : {})
  }
  const aiuto = () => {
    const r = righe()[st.sel]
    if (!r) return ''
    if (r.bonus) return r.bonus.bonusPronto ? 'OK prendi il bonus · ↑↓' : r.bonus.sfide.length ? '↑↓ sceglie' : 'OK chiede le sfide'
    if (r.sfida.riscossa) return '✓ fatta · ↑↓ sceglie'
    if (r.sfida.pronta) return 'OK riscuoti · ↑↓ sceglie'
    const { app, comando, posta } = dove(r.sfida)
    return posta ? `OK gioca ${fmt(posta)} $pzk in chat · ↑↓` : comando ? `OK fa «${comando}» in chat · ↑↓` : `OK apre ${NOMI[app] ?? app} · ↑↓`
  }
  return pagine(os, {
    nome: 'sfide', app: 'sfide',
    ascolta: [(f) => zaino.ascolta(f)],
    entra: () => { if (!sfide.oggi().sfide.length) chiedi('sfide.oggi') },
    pagine: [{
      nome: 'le sfide di oggi', icona: 'app-sfide', aiuto,
      ok: (x) => { const r = righe()[st.sel]; if (r) fai(r, x) },
      tic: (t) => t % 300 === 0,
      disegna(l, x) {
        const o = sfide.oggi(), fatte = o.sfide.filter((s) => s.riscossa).length
        l.testo(10, 34, corto(`${o.serie} di fila · oggi ${fatte}/3`, 26))
        o.sfide.forEach((s, i) => { const xp = 170 + i * 9; l.riquadro(xp, 34, 7, 7); if (s.riscossa) l.riempi(xp + 1, 35, 5, 5, FATTA); else if (s.pronta) l.riempi(xp + 1, 37, 5, 3, ORO) })
        l.testo(10, 43, o.sfide.length ? `nuove fra ${aMezzanotte()}` : muta() ? 'la banca non risponde: riprovo…' : 'la banca prepara le sfide…')
        elenco(l, x.zona, {
          voci: righe(), stato: st, y0: 53, alta: 63, passo: 21,
          clic: (r) => fai(r, x),
          riga(l, r, x0, y, w, on) {
            const o2 = { inv: on }
            if (r.bonus) {
              const b = r.bonus
              l.bitmap(bm(b.bonusRiscosso ? 'stella' : 'regalo', 16), x0 - 2, y + 2, o2)
              const su = b.bonusRiscosso ? '✓' : '', giu = b.bonusPronto && !b.bonusRiscosso ? 'prendi ▶' : ''
              const poi = Math.round((b.bonusGiorno / sfide.BONUS_GIORNO.pzk - 1) * 10) + 1
              if (su) targa(l, x0 + w, y + 2, su, FATTA)
              if (giu) targa(l, x0 + w, y + 11, giu, ORO)
              const via = (s) => (s ? Lcd.larghezza(s) + 6 : 0)
              l.testo(x0 + 18, y + 2, corto(b.bonusRiscosso ? 'bonus del giorno: preso, a domani' : `bonus: ${fmt(bonusVero(b.bonusGiorno))} $pzk e una cassa`, Math.floor((w - 18 - via(su)) / 6)), o2)
              const sotto = b.bonusRiscosso ? `serie di ${b.serie}` : [b.bonusPronto ? '' : 'fai tutte e tre', b.serie && poi > b.serie ? `la serie va a ${poi}` : ''].filter(Boolean).join(' · ')
              l.testo(x0 + 18, y + 11, corto(sotto, Math.floor((w - 18 - via(giu)) / 6)), o2)
              return
            }
            const s = r.sfida
            l.bitmap(bm(s.icona, 16), x0 - 2, y + 2, o2)
            const stato = s.riscossa ? '✓' : s.pronta ? 'riscuoti ▶' : 'vai ▶'
            if (s.riscossa || s.pronta) targa(l, x0 + w, y + 2, stato, s.riscossa ? FATTA : ORO); else destra(l, x0 + w, y + 2, stato, o2)
            l.testo(x0 + 18, y + 2, corto(`${s.nome}: ${s.testo}`, Math.floor((w - 18 - Lcd.larghezza(stato) - 6) / 6)), o2)
            const premio = `+${fmt(s.premio.pzk)} · +${s.premio.xp} xp`, spazio = w - 18 - Lcd.larghezza(premio) - 9
            let quanto = `${fmt(s.fatto)}/${fmt(s.target)}`
            if (spazio - 4 - Lcd.larghezza(quanto) < 40) quanto = `${fmtCorto(s.fatto)}/${fmtCorto(s.target)}`
            const bw = Math.max(16, Math.min(60, spazio - 4 - Lcd.larghezza(quanto))), k = Math.max(0, Math.min(1, s.fatto / Math.max(1, s.target)))
            l.riquadro(x0 + 18, y + 12, bw, 5, on ? 0 : 1); l.riempi(x0 + 19, y + 13, Math.round((bw - 2) * k), 3, s.riscossa ? FATTA : s.pronta ? ORO : STRADA)
            l.testo(x0 + 18 + bw + 4, y + 11, quanto, o2)
            destra(l, x0 + w, y + 11, premio, o2)
          },
        })
      },
      tasto(k, x) {
        if (k === 'dx') { const r = righe()[st.sel]; if (r) fai(r, x); return true }
        return muovi(st, righe().length, k)
      },
    }],
  })
}
