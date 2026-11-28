// Il Muro (serranda/): la saracinesca coi volantini dei social, la petizione che si stacca dal muro e si apre, e la sera
// con l'insegna accesa e i fari delle auto. Giorno e notte sono quelli veri della pagina (?ora=, il sole di Mantova).
// La strada 3D è spenta dal 6.11.2026: non si accende più, quindi al suo posto si mostra la sera, che è vera.
// Le firme della petizione (nomi veri di chi ha firmato) sono coperte: si vedono il foglio, le righe e le penne, non i nomi.
export default {
  vista: { w: 1280 },
  url: '/serranda/?ora=12:00&petizione',
  attesa: 2600,
  prima: `try { localStorage.setItem('pzkko-novita', '999') } catch {}`,
  note: 'Catture vere del Muro (serranda/) in funzione il 28.11.2026, da ospite: il muro alle 12:00 e alle 23:00 (parametro ?ora), la petizione aperta con le firme coperte per privacy. La strada 3D non c’è più: è spenta dal 6.11.2026, al suo posto la sera con l’insegna accesa e i fari delle auto.',
  async scena(p) {
    // la barra di navigazione e il tasto del suono coprono il muro: via per l’inquadratura. Le firme vere (sul muro e
    // sul foglio aperto) restano coperte: sono dati di altre persone
    const pulita = () => p.js(`(() => {
      document.documentElement.classList.remove('con-barra')
      let st = document.getElementById('__cattura-pulita')
      if (!st) { st = document.createElement('style'); st.id = '__cattura-pulita'; document.head.appendChild(st) }
      st.textContent = '.barra,.suono{display:none!important}html.con-barra .portale{padding-top:clamp(18px,3.2vw,40px)!important}.pet-firme,.pv-tela,.pv-conta{visibility:hidden!important}'
      return true
    })()`)
    const cima = (sel) => p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, top: b.top + scrollY, off: e.offsetTop } })()`)
    await pulita()
    await p.dormi(500)

    const parete = await p.js(`document.querySelector('.parete').getBoundingClientRect().top + scrollY`)
    const twitch = await cima('.vol.s.c-lucido')
    const insta = await cima('.vol.s.c-arancio')
    const pet = await cima('#petizione')

    // 1 · i volantini dei social sul muro di giorno
    await p.scorri(parete + twitch.off - 120, 500)
    await p.dormi(500)
    await p.foto(1, { it: 'I volantini dei social appesi alla saracinesca, di giorno', en: 'The social flyers on the shutter, by day' })

    // il filmato parte dall’insegna, poi scende lungo il muro fino alla petizione
    await p.scorri(0, 500)
    await p.dormi(500)
    await p.muovi(p.w - 30, p.h - 20, 120)

    // ── pezzo 1: dall’insegna giù per il muro, il volantino di instagram, la petizione che si apre ──
    await p.film(async () => {
      await p.dormi(250)
      await p.scorri(parete + insta.off - 260, 1050)
      await p.dormi(200)
      const i = await cima('.vol.s.c-arancio')
      await p.muovi(i.x, i.y, 300)                       // il foglio si solleva sotto il puntatore
      await p.dormi(250)
      await p.scorri(parete + pet.off - 100, 1050)
      await p.dormi(200)
      await p.clic('#petizione [data-petizione]', { ms: 300, dopo: 500 })
      await p.finche('document.querySelector(".pv")')
      await p.dormi(450)                                  // il foglio vola al centro e si apre
      const penna = await p.punto('.pv-penna[data-penna="rossa"]')
      await p.muovi(penna[0], penna[1], 300)              // le penne appese dondolano
      await p.clic(penna, { ms: 200, dopo: 250 })
      await p.muovi(p.w - 120, p.h - 80, 450)             // la mano scende lungo il foglio
      await p.dormi(150)
    })

    // 2 · la petizione aperta (senza i nomi veri): il foglio, le righe bianche, le tre bic appese
    await p.foto(2, { it: 'La petizione si stacca dal muro e si apre', en: 'The petition peels off the wall and opens' })

    // ── pezzo 2: la sera, alle 23:00, con l’insegna accesa e un’auto che passa coi fari sul muro ──
    await p.vai('/serranda/?ora=23:00&auto=1', 600)
    await pulita()
    await p.finche('document.documentElement.classList.contains("acceso")')
    await p.finche(`(() => { const i = document.querySelector('img.insegna.notte'); return i && i.complete && i.naturalWidth > 0 })()`, { timeout: 4000 })
    await p.finche(`(() => { const i = document.querySelector('img.insegna.notte'); return i && parseFloat(getComputedStyle(i).opacity) > 0.5 })()`, { timeout: 4000 })
    await p.dormi(400)
    await p.film(async () => {
      await p.js('window.pzkkoPagina.passaAuto()')       // il comando «passa un'auto» della regia
      await p.dormi(1850)
    })

    // 3 · la sera: l’insegna al neon, la lamiera bagnata e i fari che spazzano il muro
    await p.vai('/serranda/?ora=23:00&auto=1', 400)
    await pulita()
    await p.finche('document.documentElement.classList.contains("acceso")')
    await p.finche(`(() => { const i = document.querySelector('img.insegna.notte'); return i && i.complete && i.naturalWidth > 0 })()`, { timeout: 4000 })
    await p.js('window.pzkkoPagina.passaAuto()')
    await p.finche(`(() => { const f = document.querySelector('.fari'); return f && parseFloat(getComputedStyle(f).opacity) > 0.35 })()`, { timeout: 4000 })
    await p.finche(`(() => { const i = document.querySelector('img.insegna.notte'); return i && parseFloat(getComputedStyle(i).opacity) > 0.6 })()`, { timeout: 3000 })
    await p.foto(3, { it: 'Di notte l’insegna si accende e i fari passano sul muro', en: 'At night the sign lights up and headlights sweep the wall' })
  },
}
