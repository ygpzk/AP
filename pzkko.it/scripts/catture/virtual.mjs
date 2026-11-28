// Virtual (games/virtual/): il campionato inventato che gira sull'orologio. Ogni cinque minuti una partita: quattro
// minuti di scommesse e un minuto di diretta (90' + recupero compressi in 60 secondi). Le quote e la scena vengono dal
// seme pubblico dell'indice; il risultato e la cronaca li dà solo la banca, a partita iniziata (schedina.js). Da ospite
// si gioca coi 1.000 $pzk finti della sessione.
//
// La scena aspetta il ciclo giusto, mette tre giocate vere sulla partita (fiche e quote cliccate davvero, la banca le
// accetta e blocca la quota), poi aspetta il fischio e legge dalla banca la cronaca. Il filmato parte 2,4 secondi prima
// del momento più bello disponibile (un gol, se c'è; se no un rigore, un palo, un rosso) e lo riprende fino a due
// secondi dopo: la partita sullo schermino si muove da sola, quindi il fotogramma è sempre vivo. Le tre foto sono il
// campo con le quote e il cartello della presentazione, la schedina compilata prima del fischio e il finale con la
// schedina pagata dalla banca.
//
// Tempi: si può aspettare fino a un ciclo intero (5 minuti) per entrare in una finestra di scommesse comoda, e fino a
// un minuto per il finale. La banca deve essere accesa: senza di lei non arrivano né la cronaca né il pagamento.
const D = 'dialog.vi[open]'
const ATTESA_CICLO = 340000 // un ciclo è 300 s; il margine copre l'orologio della banca
const ATTESA_BANCA = 30000

const it = (n, d = 1) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: d })
const en = (n, d = 1) => Number(n).toLocaleString('en-GB', { maximumFractionDigits: d })
const quotaIt = (q) => Number(q).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const quotaEn = (q) => Number(q).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default {
  vista: { w: 1280 },
  note: 'Catture vere di Virtual (games/virtual/) in funzione il 28.11.2026, da ospite: tre giocate vere sulla partita del ciclo (fiche e quote cliccate, quote bloccate dalla banca), il filmato di un\'azione della diretta scelta dalla cronaca della banca e il finale con la schedina pagata. Le attese sono quelle del ciclo di cinque minuti.',
  async scena(p) {
    /** Lo stato della partita e della schedina, letto dai moduli veri della pagina (solo lettura). */
    const leggi = () => p.js(`(() => {
      const V = window.__v, f = V.fase(), P = V.partita(f.indice)
      const q = (s) => document.querySelector('${D} ' + s)
      return {
        fase: f.fase, indice: f.indice, manca: f.manca,
        t: f.fase === 'partita' ? (V.adesso() - P.inizio) / 1000 : -f.manca / 1000,
        cronaca: !!P.cronaca,
        casa: P.casa.nome, ospite: P.ospite.nome, sigle: [P.casa.sigla, P.ospite.sigla],
        quote: P.quote, risultato: P.risultato,
        eventi: (P.eventi || []).map((e) => ({ tipo: e.tipo, t: e.t, dur: e.dur, esito: e.esito, squadra: e.squadra, rigore: !!e.rigore, minuto: e.minuto, nome: e.chi?.nome ?? null })),
        voci: { voce: q('.vi-voce')?.textContent || '', punti: q('.vi-punti')?.textContent || '', minuto: q('.vi-minuto')?.textContent || '', conto: q('.vi-conto')?.textContent || '', saldo: q('.vi-saldo b')?.textContent || '' },
        schedina: V.SC.S.schedina.map((b) => ({ indice: b.indice, id: b.id, puntata: b.puntata, quota: b.quota, esito: b.esito, pagata: b.pagata, torna: b.torna, casa: b.casa, ospite: b.ospite, risultato: b.risultato })),
      }
    })()`)

    await p.apri('qui:virtual', 1400)
    await p.finche(`document.querySelector('${D} .vi-quota .vi-q-val') && document.querySelector('${D} .vi-quota .vi-q-val').textContent !== '–'`, { timeout: 30000 })
    await p.finche(`/\\d/.test(document.querySelector('${D} .vi-saldo b')?.textContent || '')`, { timeout: 20000 })
    await p.js(`Promise.all([import('/games/virtual/partita.js'), import('/games/virtual/schedina.js')]).then(([P, S]) => { window.__v = Object.assign({}, P, { SC: S }); return true })`)
    await p.js(`window.__v.SC.palinsesto().then(() => true)`)
    await p.dormi(400)

    // ── la finestra di scommesse: se siamo in diretta o troppo vicini al fischio, si aspetta il ciclo dopo ──
    let s = await leggi()
    if (!(s.fase === 'scommesse' && s.manca > 30000)) {
      await p.finche(`(() => { const f = window.__v.fase(); return f.fase === 'scommesse' && f.manca > 250000 })()`, { timeout: ATTESA_CICLO, passo: 500 })
      await p.js(`window.__v.SC.palinsesto().then(() => true)`)
      s = await leggi()
    }
    if (!(s.fase === 'scommesse' && s.manca > 25000)) throw new Error('virtual: non si è aperta una finestra di scommesse comoda: rifai il giro')
    const indice = s.indice

    // 1 · il campo con le quote, col cartello della presentazione sullo schermino (ruota ogni 14 secondi)
    {
      const dentro = (s.manca / 1000) % 14
      if (dentro >= 7) await p.dormi((dentro - 6.8) * 1000)
      await p.dormi(250)
      const q1 = quotaIt(s.quote['1']), qx = quotaIt(s.quote.X), q2 = quotaIt(s.quote['2'])
      await p.foto(1, {
        it: `Il campo di ${s.casa}–${s.ospite} prima del fischio, con le quote ${q1} · ${qx} · ${q2}`,
        en: `The ${s.casa}–${s.ospite} pitch before kick-off, with the odds at ${quotaEn(s.quote['1'])} · ${quotaEn(s.quote.X)} · ${quotaEn(s.quote['2'])}`,
      })
    }

    // 2 · tre giocate vere: 5 $pzk sulla favorita, sull'over 2,5 e sull'under 4,5
    const FICHE = 5
    const favorita = s.quote['1'] <= s.quote['2'] ? '1' : '2'
    const scelte = [favorita, 'O2.5', 'U4.5']
    await p.clic(`${D} .vi-scegli [data-v="${FICHE}"]`, { ms: 260, dopo: 250 })
    for (const id of scelte) {
      const prima = (await leggi()).schedina.length
      await p.clic(`${D} .vi-quota[data-id="${id}"]`, { ms: 280, dopo: 120 })
      try {
        await p.finche(`window.__v.SC.S.schedina.length > ${prima}`, { timeout: 20000, passo: 100 })
      } catch {
        throw new Error(`virtual: la banca non ha preso la giocata su ${id} (giocate chiuse o banca spenta): rifai il giro`)
      }
      await p.dormi(300)
    }
    s = await leggi()
    const mie = s.schedina.filter((b) => b.indice === indice)
    if (mie.length < 3) throw new Error(`virtual: la schedina ha ${mie.length} giocate invece di tre: rifai il giro`)
    const giocato = mie.reduce((a, b) => a + b.puntata, 0)
    const possibile = mie.reduce((a, b) => a + Math.round(b.puntata * b.quota * 2) / 2, 0)

    // 3 · la schedina compilata: si aspetta che il cartello della presentazione sparisca, così la foto non è la stessa
    //     del campo con le quote (e non è nemmeno il primo fotogramma del filmato, che è in diretta)
    {
      const dentro = (s.manca / 1000) % 14
      if (s.fase === 'scommesse' && dentro < 7 && s.manca > 12000) await p.dormi((dentro + 0.4) * 1000)
      await p.muovi(p.w - 40, p.h - 30, 200)
      await p.dormi(350)
      await p.foto(2, {
        it: `La schedina compilata: ${mie.length} giocate per ${it(giocato)} $pzk, ${it(possibile)} se vanno tutte`,
        en: `The slip filled in: ${mie.length} bets for ${en(giocato)} $pzk, ${en(possibile)} if they all land`,
      })
    }

    // ── il fischio, e la cronaca della banca (senza la banca non c'è né risultato né film) ──
    if (s.fase !== 'partita') await p.finche(`window.__v.fase().fase === 'partita'`, { timeout: ATTESA_CICLO, passo: 100 })
    try {
      await p.finche(`(() => { const f = window.__v.fase(); if (f.fase !== 'partita') return false; return !!window.__v.partita(f.indice).cronaca })()`, { timeout: ATTESA_BANCA, passo: 150 })
    } catch {
      throw new Error('virtual: la banca non ha mandato la cronaca della partita (banca spenta?): rifai il giro')
    }
    s = await leggi()
    if (s.indice !== indice) throw new Error('virtual: la partita è cambiata prima della diretta: rifai il giro')

    // ── il momento da riprendere: un gol, se c'è; se no un rigore, un palo, un rosso ──
    const durata = (e) => e.dur ?? (e.tipo === 'gol' ? (e.rigore ? 5.2 : 4.4) : e.tipo === 'rigore' ? 4.2 : 1)
    const buoni = s.eventi.filter((e) => !['inizio', 'intervallo', 'ripresa', 'fine', 'sospesa'].includes(e.tipo) && e.t > s.t + 0.6 && e.t + durata(e) <= 57)
    const primo = (lista) => lista.sort((a, b) => a.t - b.t)[0]
    const top = primo(buoni.filter((e) => e.tipo === 'gol'))
      || primo(buoni.filter((e) => e.tipo === 'rigore'))
      || primo(buoni.filter((e) => e.tipo === 'tiro' && (e.esito === 'palo' || e.esito === 'parata')))
      || primo(buoni.filter((e) => e.tipo === 'rosso'))
      || primo(buoni.filter((e) => e.tipo === 'tiro'))
      || primo(buoni.filter((e) => e.tipo === 'giallo' || e.tipo === 'infortunio'))
      || primo(buoni)
    if (!top) throw new Error('virtual: in questa partita non resta un\'azione da riprendere: rifai il giro al ciclo dopo')
    const inizioFilm = Math.max(s.t + 0.4, top.t - 2.4)
    const fineFilm = Math.min(59, Math.max(top.t + durata(top) + 2, inizioFilm + 8.2))
    if (fineFilm - inizioFilm < 7) throw new Error('virtual: il momento scelto è troppo vicino alla fine: rifai il giro')
    console.error(`  [virtual] ${s.casa}–${s.ospite}: ${top.tipo}${top.esito ? ' ' + top.esito : ''} al ${top.minuto}, film ${(fineFilm - inizioFilm).toFixed(1)} s da ${inizioFilm.toFixed(1)}`)

    await p.finche(`(() => { const V = window.__v, f = V.fase(); if (f.fase !== 'partita') return true; const P = V.partita(f.indice); return (V.adesso() - P.inizio) / 1000 >= ${inizioFilm} })()`, { timeout: 65000, passo: 100 })
    {
      const ora = await leggi()
      if (ora.fase !== 'partita' || ora.indice !== indice) throw new Error('virtual: la diretta è finita prima del filmato: rifai il giro')
    }
    await p.muovi(p.w * 0.5, p.h * 0.95, 250)
    await p.dormi(150)
    await p.film(async () => {
      const t0 = Date.now()
      // la palla si muove da sola; il mouse accompagna l'azione senza coprire lo schermino
      await p.muovi(p.w * 0.54, p.h * 0.34, 900)
      await p.dormi(Math.max(250, (fineFilm - inizioFilm) * 1000 - (Date.now() - t0)))
    })

    // 4 · il finale: la banca paga al fischio, la schedina dice com'è andata
    await p.finche(`window.__v.fase().fase === 'scommesse'`, { timeout: 65000, passo: 250 })
    let pagata = true
    try {
      await p.finche(`(() => { const b = window.__v.SC.S.schedina.filter((x) => x.indice === ${indice}); return b.length > 0 && b.every((x) => x.pagata) })()`, { timeout: 30000, passo: 300 })
    } catch { pagata = false }
    await p.dormi(500)
    await p.muovi(p.w - 40, p.h - 30, 200)
    {
      const fine = await leggi()
      const chiusa = await p.js(`(() => { const p = window.__v.partita(${indice}); return p.risultato ? { casa: p.risultato.casa, ospite: p.risultato.ospite, tavolino: p.risultato.tavolino } : null })()`)
      const righe = fine.schedina.filter((b) => b.indice === indice)
      const ris = righe.find((b) => b.risultato)?.risultato || (chiusa ? `${chiusa.casa}–${chiusa.ospite}${chiusa.tavolino ? ' a tavolino' : ''}` : 'senza risultato')
      const vinte = righe.filter((b) => b.pagata && b.esito === 'vinta')
      const torna = vinte.reduce((a, b) => a + (b.torna ?? Math.round(b.puntata * b.quota * 2) / 2), 0)
      if (!pagata) {
        await p.foto(3, {
          it: 'La schedina aspetta ancora la banca: il finale non è arrivato',
          en: 'The slip is still waiting for the bank: the result has not arrived',
        })
      } else if (vinte.length === righe.length && vinte.length > 0) {
        await p.foto(3, {
          it: `Il finale ${ris}: la schedina paga ${it(torna)} $pzk`,
          en: `Full time ${ris}: the slip pays ${en(torna)} $pzk`,
        })
      } else if (vinte.length === 0) {
        await p.foto(3, {
          it: `Il finale ${ris}: la schedina resta a secco`,
          en: `Full time ${ris}: the slip comes up empty`,
        })
      } else {
        await p.foto(3, {
          it: `Il finale ${ris}: ${vinte.length === 1 ? 'una giocata vince' : vinte.length + ' giocate vincono'}, ${it(torna)} $pzk`,
          en: `Full time ${ris}: ${vinte.length === 1 ? 'one bet lands' : vinte.length + ' bets land'}, ${en(torna)} $pzk`,
        })
      }
    }
  },
}
