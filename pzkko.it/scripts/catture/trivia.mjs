// Trivia (games/trivia/): otto domande, quindici secondi l'una, e la banca paga le giuste. Due partite vere da ospite:
// una di scienza giocata fino alla pagella (il filmato sono le prime tre domande), e il giro delle foto per lo scatto
// con l'immagine. Le domande le sceglie la banca e arrivano una alla volta; la scena risponde coi clic veri, come un
// giocatore che ha studiato: le risposte le sa dal quaderno della banca sul pc (C:\pzkko-server\banca\dati\). Senza
// quei file la scena non parte.
// Non si riprende mai la scelta dell'argomento (c'è un argomento col nome della città) né una domanda che nomini la zona.
const D = 'dialog.fg.tv[open]'
const ZONA = /mantov|mincio|rivalta|rodigo|gonzaga|virgil|sabbioneta|suzzara|goito|garda|lombard|emilia|unimore|modena|reggio|\bpo\b|palazzo te|mantegna|solferino|governolo|sordello|bibiena|polirone|grazie/i
const FOTO_BUONE = new Set(['tech', 'geometra', 'varie', 'natura'])

export default {
  vista: { w: 1280 },
  note: 'Catture vere di Trivia (games/trivia/) in funzione il 28.11.2026, da ospite: una partita di scienza giocata fino alla pagella e una domanda del giro delle foto, con le risposte date coi clic e pagate dalla banca.',
  async scena(p) {
    const dati = 'file:///C:/pzkko-server/banca/dati/'
    const { DOMANDE } = await import(dati + 'quiz-dati.mjs')
    const { SCELTA } = await import(dati + 'quiz-altre.mjs')
    const { IMMAGINI, src } = await import(dati + 'immagini.mjs')
    const quaderno = new Map([...DOMANDE, ...SCELTA].map(([arg, q, r]) => [`${arg}|${q}`, r[0]]))
    const fotoDi = new Map(Object.keys(IMMAGINI).map((id) => [src(id), { id, ...IMMAGINI[id] }]))

    // il mouse a tempo (p.muovi conta i passi, e col pc carico rallenta): stessi eventi veri, via p.cdp
    await p.js(`addEventListener('mousemove', (e) => { window.__mx = e.clientX; window.__my = e.clientY }, true)`)
    const scivola = async (x, y, ms) => {
      const [x0, y0] = await p.js('[window.__mx ?? innerWidth / 2, window.__my ?? innerHeight / 2]')
      const t0 = Date.now()
      for (;;) {
        const k = Math.min(1, (Date.now() - t0) / Math.max(1, ms)), m = k * k * (3 - 2 * k)
        await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x - x0) * m, y: y0 + (y - y0) * m, buttons: 0, button: 'none' })
        if (k >= 1) break
      }
      await p.muovi(x, y, 0)
    }
    const premi = async (sel, ms = 300, dopo = 250) => { const [x, y] = await p.punto(sel); await scivola(x, y, ms); await p.giu(); await p.dormi(50); await p.su(); await p.dormi(dopo) }

    const domanda = () => p.js(`(() => { const q = (s) => document.querySelector('${D} ' + s); if (!q('.tv-domanda .tv-q')) return null; const i = q('.tv-foto img'); return { q: q('.tv-q').textContent, risposte: [...document.querySelectorAll('${D} .tv-r span')].map((e) => e.textContent), conta: q('.tv-conta').textContent, diff: q('.tv-diff').textContent, img: i ? i.getAttribute('src') : null, carica: i ? i.complete && i.naturalWidth > 0 : true, data: !!q('.tv-r.giusta') } })()`)
    /** Aspetta la domanda numero n (non ancora risposta) e la restituisce. */
    const aspetta = async (n) => { await p.finche(`document.querySelector('${D} .tv-domanda .tv-conta')?.textContent.startsWith('${n} di') && !document.querySelector('${D} .tv-r.giusta') && document.querySelector('${D} .tv-r:not(:disabled)')`, { timeout: 15000, passo: 60 }); return domanda() }
    /** Quale risposta è la giusta: dal quaderno (per argomento e testo), o dalla foto. */
    const giusta = (arg, d) => {
      const r = d.img ? fotoDi.get(d.img)?.cosa : quaderno.get(`${arg}|${d.q}`)
      const i = d.risposte.indexOf(r)
      if (i < 0) throw new Error(`non so rispondere a «${d.q}»: il quaderno della banca è cambiato?`)
      return i
    }
    const rispondi = async (arg, d, ms = 320) => {
      await premi(`${D} .tv-r[data-r="${giusta(arg, d)}"]`, ms, 0)
      await p.finche(`document.querySelector('${D} .tv-r.giusta')`, { timeout: 10000, passo: 50 })
    }
    const pulita = (d) => !ZONA.test([d.q, ...d.risposte].join(' '))
    const nota = () => p.js(`document.querySelector('${D} .tv-nota')?.textContent || ''`)

    await p.apri('qui:trivia')
    await p.finche(`document.querySelector('${D} [data-arg="scienza"]')`)
    await p.finche(`/\\d/.test(document.querySelector('${D} [data-saldo]')?.textContent || '')`)
    await p.dormi(400)

    // ── la partita di scienza ──
    const ARG = 'scienza'
    await premi(`${D} [data-arg="${ARG}"]`, 250, 250)
    await premi(`${D} [data-via]`, 250, 0)
    let d = await aspetta(1)
    if (!pulita(d)) throw new Error('la prima domanda nomina la zona: rifai il giro')
    await scivola(p.w * 0.5, p.h * 0.56, 150)
    let n = 1
    const t0 = Date.now()
    await p.film(async () => {
      await p.dormi(750)
      for (;;) {
        await rispondi(ARG, d)
        if (!pulita({ q: await nota(), risposte: [] })) throw new Error('la nota nomina la zona: rifai il giro')
        if (n >= 3 || Date.now() - t0 > 6400) break
        await p.dormi(600)
        await premi(`${D} [data-avanti]`, 280, 0)
        d = await aspetta(++n)
        if (!pulita(d)) throw new Error('una domanda del filmato nomina la zona: rifai il giro')
        await p.dormi(820) // (si legge; e la banca non accetta risposte sotto i sette decimi)
      }
      await p.dormi(1000)
    })
    // il resto della partita, fuori dal filmato
    for (;;) {
      await premi(`${D} [data-avanti]`, 250, 0)
      d = await aspetta(++n)
      await p.dormi(1100)
      await rispondi(ARG, d)
      if (n >= 8) break
      await p.dormi(500)
    }
    // 1 · l'ultima domanda, risposta
    {
      const s = await p.js(`(() => { const q = (s) => document.querySelector('${D} ' + s); return { si: document.querySelectorAll('${D} .tv-punti i.si').length, diff: q('.tv-diff').textContent, voce: q('.fg-voce').textContent, sbagliata: !!q('.tv-r.sbagliata') } })()`)
      console.error('  [trivia] ultima', JSON.stringify(s), JSON.stringify(d.q))
      if (!pulita(d) || !pulita({ q: await nota(), risposte: [] })) throw new Error('l’ultima domanda nomina la zona: rifai il giro')
      await scivola(p.w - 30, p.h - 20, 150); await p.dormi(350)
      const [quale, paga] = s.diff.split('·').map((t) => t.trim()), en = { facile: 'easy', media: 'medium', difficile: 'hard' }[quale] || quale
      await p.foto(1, s.si === 8
        ? { it: `L’ultima domanda di scienza (${quale}, ${paga}): giusta, e sono otto su otto`, en: `The last science question (${en}, ${paga}): right, and that makes eight out of eight` }
        : { it: `L’ultima domanda di scienza (${quale}, ${paga}): la giusta in verde, coi pallini delle otto risposte`, en: `The last science question (${en}, ${paga}): the right answer in green, with the dots of the eight answers` })
    }
    // 3 · la pagella
    await premi(`${D} [data-avanti]`, 250, 0)
    await p.finche(`document.querySelector('${D} .tv-fine .tv-voto')`, { timeout: 10000 })
    await scivola(p.w - 30, p.h - 20, 150); await p.dormi(600)
    {
      const s = await p.js(`(() => { const q = (s) => document.querySelector('${D} ' + s); return { titolo: q('.tv-fine h3').textContent, voto: q('.tv-voto').textContent.trim(), conti: [...document.querySelectorAll('${D} .tv-conti li')].map((l) => l.textContent.trim()) } })()`)
      console.error('  [trivia] pagella', JSON.stringify(s))
      const preso = (s.conti.find((c) => /guadagnati/.test(c)) || '').replace(/\$pzk.*/, '').trim(), bonus = s.conti.some((c) => /bonus/.test(c))
      await p.foto(3, { it: `La pagella: ${s.voto.replace(/\s+/g, ' ')}, ${preso} $pzk guadagnati${bonus ? ' col bonus della partita perfetta' : ''}`, en: `The report card: ${s.voto.replace(/\s+/g, ' ').replace(' su ', ' out of ')}, ${preso.replace(/\./g, ',')} $pzk earned${bonus ? ' with the perfect-game bonus' : ''}` })
    }

    // ── 2 · il giro delle foto: la prima foto che non è della zona (computer, strumenti, animali, motori) ──
    await premi(`${D} [data-cambia]`, 250, 300)
    await premi(`${D} [data-arg="foto"]`, 250, 250)
    await premi(`${D} [data-via]`, 250, 0)
    let fatta = false
    for (let k = 1; k <= 8 && !fatta; k++) {
      d = await aspetta(k)
      await p.finche(`(() => { const i = document.querySelector('${D} .tv-foto img'); return i && i.complete })()`, { timeout: 6000, passo: 100 }).catch(() => {})
      d = await domanda()
      const f = fotoDi.get(d.img)
      const buona = f && d.carica && FOTO_BUONE.has(f.cat) && pulita(d) && !ZONA.test(f.cosa)
      await p.dormi(700)
      await rispondi('foto', d)
      console.error(`  [trivia] foto ${k}: ${f?.id} (${f?.cat}) ${buona ? 'presa' : 'saltata'}`)
      if (buona) {
        await scivola(p.w - 30, p.h - 20, 150); await p.dormi(450)
        await p.foto(2, { it: 'Il giro delle foto: «Che cos’è nella foto?», e la risposta giusta in verde', en: 'The picture round: “What is in the photo?”, with the right answer in green' })
        fatta = true
      } else if (k < 8) await premi(`${D} [data-avanti]`, 250, 0)
    }
    if (!fatta) throw new Error('nessuna foto adatta in questo giro: rifallo')
  },
}
