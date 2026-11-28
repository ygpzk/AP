// pzkmaps (games/pzkmaps/): GeoGuessr sulle strade di OpenStreetMap, con la cornice di Street View. La scena gioca
// nella modalità «amici»: un disco di dieci chilometri, la strada da guardare e il punto da mettere sulla mappa di
// Leaflet. Il punto lo pesca il gioco da solo (punti.js, tessere vettoriali di OpenFreeMap), la mappa usa le tessere di
// OpenStreetMap e il panorama è la cornice di Google: servono tutte e tre le reti. Il disegno della mappa non lo decide
// il server, quindi il piazzamento è vero: il clic sulla mappa è un clic vero e i punti li calcola il gioco dai metri.
//
// PRIVACY: la modalità «amici» ha fra le zone Mantova e Suzzara, cioè la zona di pzkko. La scena non riprende mai la
// schermata di scelta (dove quei nomi si leggono) e, appena un giro cade lì o entro 60 km da Mantova, preme «smetto» e
// rifà il giro: nel filmato e nelle foto c'è solo una zona lontana. Il filmato è un piazzamento intero: si trascina il
// panorama, si mette lo spillo e si conferma; la mappa disegna la linea fino al punto vero e il gioco dà i punti.
// Le tre foto sono un altro giro lontano da Mantova (la strada e il disco), lo spillo prima della conferma e il
// risultato del filmato con la linea e i punti.
//
// Se la rete non risponde il gioco stesso mostra «le strade non rispondono»: la scena preme «riprova» e, se non basta,
// si ferma. La cornice di Street View può mostrare il consenso di Google o «Street View non disponibile»: da fuori non
// si può leggere (è un'altra origine), quindi va guardata nelle foto.
const D = 'dialog.fg.pm[open]'
const MANTUA = { lat: 45.178, lng: 10.708 } // il centro della zona di pzkko: nessun giro entro 60 km
const R = 6371000, RAD = Math.PI / 180

const it = (n, d = 0) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: d })
const en = (n, d = 0) => Number(n).toLocaleString('en-GB', { maximumFractionDigits: d })
const distanza = (a, b) => {
  const dLat = (b.lat - a.lat) * RAD, dLng = (b.lng - a.lng) * RAD
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}
/** Un giro va bene se non è Mantova/Suzzara e non è entro 60 km da Mantova. */
const sicuro = (v) => !!v && v.lat != null && !/mantova|suzzara/i.test(v.targa || '') && distanza(v, MANTUA) > 60000
/** Il nome della zona dalla targa: «provincia di Ancona · Isidoro» → «Ancona». */
const zonaDi = (v) => (v.targa || '').replace(/^provincia di /i, '').split('·')[0].trim() || 'questa zona'

export default {
  vista: { w: 1280 },
  // privacy: la scelta non si riprende mai, e le due zone di pzkko non si vedono nemmeno in un fermo immagine d'errore.
  // I due tasti restano nel gioco (il caso li può ancora pescare): qui si nascondono solo dalla schermata di scelta.
  prima: `try { const metti = () => { const s = document.createElement('style'); s.textContent = 'dialog.fg.pm[open] .pm-zona[data-zona="mantova"], dialog.fg.pm[open] .pm-zona[data-zona="suzzara"] { display: none !important }'; (document.head || document.documentElement).appendChild(s) }; if (document.head || document.documentElement) metti(); else addEventListener('DOMContentLoaded', metti, { once: true }) } catch {}`,
  note: 'Catture vere di pzkmaps (games/pzkmaps/) in funzione il 28.11.2026: un giro vero della modalità «amici» con la strada di Street View, la mappa di OpenStreetMap e il piazzamento (spillo, linea e punti). Le mappe e le strade arrivano dalla rete; i giri che cadevano a Mantova o entro 60 km sono stati saltati con «smetto».',
  async scena(p) {
    /** Il punto del panorama (dall'indirizzo della cornice) e la targa del gioco. */
    const leggi = () => p.js(`(() => {
      const s = document.querySelector(${JSON.stringify(D)} + ' .pm-sv');
      const m = /!1d(-?[\\d.]+)!2d(-?[\\d.]+)/.exec(s?.src || '');
      const targa = document.querySelector(${JSON.stringify(D)} + ' [data-targa]')?.textContent || '';
      const map = document.querySelector(${JSON.stringify(D)} + ' .pm-mappa');
      const r = map?.getBoundingClientRect();
      return { lat: m ? +m[1] : null, lng: m ? +m[2] : null, targa, map: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null };
    })()`)

    const aspettaPunto = async () => {
      for (let i = 0; i < 3; i++) {
        try {
          await p.finche(`(() => { const c = document.querySelector(${JSON.stringify(D)} + ' .pm-carica'); return c && c.hidden })()`, { timeout: 60000, passo: 250 })
          await p.finche(`/!1d-?[\\d.]+!2d-?[\\d.]+/.test(document.querySelector(${JSON.stringify(D)} + ' .pm-sv')?.src || '')`, { timeout: 10000, passo: 100 })
          return
        } catch {
          const riprova = await p.js(`!!document.querySelector(${JSON.stringify(D)} + ' [data-riprova]')`)
          if (!riprova) throw new Error('pzkmaps: il punto non arriva (la rete?): rifai il giro')
          await p.clic(`${D} [data-riprova]`, { dopo: 600 })
        }
      }
      throw new Error('pzkmaps: le strade non rispondono: rifai quando torna la rete')
    }
    const comincia = async () => {
      await p.clic(`${D} [data-vai="amici"][data-zona="caso"]`, { ms: 260, dopo: 300 })
      await aspettaPunto()
    }
    const aspettaMappa = async () => {
      await p.finche(`(() => { const t = [...document.querySelectorAll(${JSON.stringify(D)} + ' .pm-mappa img.leaflet-tile')]; return t.length > 0 && t.some((i) => i.complete && i.naturalWidth > 0) })()`, { timeout: 30000, passo: 250 })
    }
    const pronto = async () => {
      await p.dormi(2500) // il panorama di Google si accende dopo la cornice
      await aspettaMappa()
      await p.dormi(1200)
    }
    /** Un giro sicuro: se il caso pesca Mantova o Suzzara si torna alla scelta e si rifà. */
    const ottieni = async () => {
      for (let i = 0; i < 8; i++) {
        await comincia()
        const v = await leggi()
        if (sicuro(v)) return v
        console.error(`  [pzkmaps] giro vicino a Mantova (${v.targa || 'senza targa'}): lo salto`)
        await p.clic(`${D} [data-smetti]`, { dopo: 400 })
        await p.dormi(500)
      }
      throw new Error('pzkmaps: troppi giri nella zona di Mantova: rifai')
    }

    // il punto vero sullo schermo, ricavato dalla tessera di Leaflet e dalla proiezione di Mercatore
    const puntoSchermo = () => p.js(`(() => {
      const D = ${JSON.stringify(D)};
      const sv = document.querySelector(D + ' .pm-sv');
      const m = /!1d(-?[\\d.]+)!2d(-?[\\d.]+)/.exec(sv?.src || '');
      const map = document.querySelector(D + ' .pm-mappa');
      const mr = map?.getBoundingClientRect();
      if (!m || !mr || !mr.width) return null;
      const tiles = [...document.querySelectorAll(D + ' .pm-mappa img.leaflet-tile')].filter((i) => i.complete && i.naturalWidth > 0);
      for (const tile of tiles) {
        const tm = /\\/(\\d+)\\/(\\d+)\\/(\\d+)\\.png/.exec(tile.src);
        if (!tm) continue;
        const b = tile.getBoundingClientRect();
        if (!b.width || b.right < mr.left || b.left > mr.right || b.bottom < mr.top || b.top > mr.bottom) continue;
        const z = +tm[1], x = +tm[2], y = +tm[3], lato = 256 * 2 ** z;
        const lat = +m[1], lng = +m[2], rad = Math.PI / 180;
        const wx = ((lng + 180) / 360) * lato;
        const wy = (1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2 * lato;
        const s = b.width / 256;
        return [b.left + (wx - x * 256) * s, b.top + (wy - y * 256) * s];
      }
      return null;
    })()`)
    /** Lo spillo: a una decina di pixel dal punto vero, così la linea si vede e il piazzamento non è perfetto. */
    const spillo = async () => {
      const pt = await puntoSchermo()
      if (!pt) throw new Error('pzkmaps: non trovo la posizione del punto sulla mappa')
      const { map } = await leggi()
      if (!map) throw new Error('pzkmaps: la mappa non è in pagina')
      let x = pt[0] + (pt[0] < (map.left + map.right) / 2 ? 10 : -10)
      let y = pt[1] + (pt[1] < (map.top + map.bottom) / 2 ? 8 : -8)
      x = Math.max(map.left + 12, Math.min(map.right - 12, x))
      y = Math.max(map.top + 12, Math.min(map.bottom - 12, y))
      return [x, y]
    }
    const esito = () => p.js(`(() => {
      const q = (s) => document.querySelector(${JSON.stringify(D)} + ' ' + s);
      return { timbro: q('.pm-esito .pm-timbro')?.textContent.trim() || '', punti: q('.pm-esito .pm-era b')?.textContent.trim() || '', targa: q('[data-targa]')?.textContent || '' };
    })()`)

    await p.apri('qui:pzkmaps', 1800)
    await p.finche(`document.querySelector(${JSON.stringify(D)} + ' [data-vai="amici"][data-zona="caso"]')`, { timeout: 30000 })
    await p.dormi(600)

    // ── il giro del filmato: prima lento sul panorama, poi lo spillo e la conferma ──
    await ottieni()
    await pronto()
    const vA = await leggi()
    const [mx, my] = await spillo()
    const sv = await p.js(`(() => { const r = document.querySelector(${JSON.stringify(D)} + ' .pm-sv').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()`)
    const [sx, sy, sw, sh] = sv
    await p.muovi(p.w - 40, p.h - 30, 200)
    await p.dormi(150)
    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(250)
      // la strada si guarda davvero: il trascinamento gira il panorama di Google
      await p.trascina([[sx + sw * 0.34, sy + sh * 0.55], [sx + sw * 0.58, sy + sh * 0.53], [sx + sw * 0.42, sy + sh * 0.57]], 380)
      await p.dormi(200)
      // lo spillo sulla mappa, e la conferma
      await p.muovi(mx - 60, my + 45, 450)
      await p.clic([mx, my], { ms: 500, dopo: 350 })
      await p.dormi(300)
      await p.clic(`${D} [data-conferma]`, { ms: 400, dopo: 200 })
      await p.finche(`document.querySelector(${JSON.stringify(D)} + ' .pm-esito:not([hidden]) .pm-timbro')`, { timeout: 6000, passo: 80 })
      await p.muovi(mx + 40, my - 30, 600)
      await p.muovi(mx + 220, my - 130, 1600)
      await p.muovi(mx - 120, my + 90, 1200)
    })
    await p.dormi(700)
    await p.muovi(p.w - 40, p.h - 30, 200)
    {
      const r = await esito()
      if (!r.timbro) throw new Error('pzkmaps: l’esito del piazzamento non è comparso: rifai il giro')
      const punti = parseInt(String(r.punti).replace(/[^\d]/g, ''), 10) || 0
      const distIt = r.timbro, distEn = r.timbro.replace(',', '.')
      await p.foto(3, {
        it: `Il piazzamento: ${distIt} dal punto vero, ${it(punti)} punti`,
        en: `The placement: ${distEn} from the true spot, ${en(punti)} points`,
      })
      console.error(`  [pzkmaps] film: ${vA.targa} · ${r.timbro} · ${r.punti}`)
    }

    // ── il secondo giro, per le due foto che restano: un'altra zona, lontana da Mantova ──
    await p.clic(`${D} [data-conferma]`, { dopo: 300 }) // «avanti»
    await p.finche(`document.querySelector(${JSON.stringify(D)} + ' .pm-esito')?.hidden === true`, { timeout: 5000, passo: 100 })
    let vB = null
    for (let i = 0; i < 6 && !vB; i++) {
      await aspettaPunto()
      const v = await leggi()
      if (sicuro(v)) vB = v
      else {
        console.error(`  [pzkmaps] secondo giro vicino a Mantova (${v.targa || 'senza targa'}): lo salto`)
        await p.clic(`${D} [data-smetti]`, { dopo: 400 })
        await p.dormi(500)
        await comincia()
      }
    }
    if (!vB) throw new Error('pzkmaps: nessun secondo giro lontano da Mantova: rifai')
    await pronto()
    await p.muovi(p.w - 40, p.h - 30, 200)
    await p.dormi(400)
    {
      const zona = zonaDi(vB)
      await p.foto(1, {
        it: `La provincia di ${zona}: la strada da riconoscere e il disco dei dieci chilometri`,
        en: `The ${zona} area: a road to recognise and the ten-kilometre disc`,
      })
    }

    const [px, py] = await spillo()
    await p.muovi(px - 45, py + 35, 300)
    await p.clic([px, py], { ms: 550, dopo: 500 })
    await p.dormi(500)
    await p.foto(2, {
      it: 'Lo spillo sulla mappa: conferma per vedere quanto ho sbagliato',
      en: 'The pin on the map: confirm to see how far off I am',
    })
  },
}
