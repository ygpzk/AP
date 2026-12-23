import { html, esc } from '../html.js'
import { projects, categories, areas, byArea, years, sectors, technologies, types } from '../../dati/progetti.js'
import { button, textLink, media, deviceStage, dataSheet, tagList, icon, splitWords, breadcrumb, figurina } from '../parti/elementi.js'
import { projectCard, projectHref, filterAttrs } from '../parti/progetto.js'

export const SPAN_PATTERN = [7, 5, 4, 4, 4, 5, 7, 6, 6]

const count = (n) => String(n).padStart(2, '0')

function pageHead({ crumbs, index, label, title, accent = [], lead, meta, fig }) {
  const h1 = `<h1 class="phead__title" data-reveal="words">${splitWords(title, { accent })}</h1>`
  const art = fig ? figurina(fig, { className: 'phead__fig', lazy: false }) : ''
  return html`
    <header class="phead">
      <div class="container">
        ${breadcrumb(crumbs)}
        <div class="phead__top label" data-reveal="fade"><span><span class="sec-head__index">${index}</span>${esc(label)}</span><span>${esc(meta)}</span></div>
        ${art ? `<div class="phead__row">${h1}${art}</div>` : h1}
        <p class="phead__lead lead" data-reveal="up">${esc(lead)}</p>
      </div>
    </header>
  `
}


const select = (name, label, options) => html`
  <label class="fselect">
    <span class="label">${esc(label)}</span>
    <select name="${name}" data-filter-select="${name}">
      <option value="">Tutti</option>
      ${options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`)}
    </select>
    ${icon('plus')}
  </label>
`

export function portfolioPage() {
  const catCount = (key) => projects.filter((p) => p.categories.includes(key)).length
  return html`
    ${pageHead({
      crumbs: [{ label: 'Home', href: '/' }, { label: 'Portfolio', href: '/portfolio/' }],
      index: '01',
      label: 'Portfolio',
      title: 'I lavori, tutti insieme.',
      accent: ['insieme.'],
      lead: 'Rilievi, pratiche e modelli. Siti web. Loghi e stampati. Filtra per categoria, anno, settore, tecnologia o tipologia: ogni progetto ha la sua scheda.',
      meta: `${count(projects.length)} progetti, ${years().length === 1 ? `tutti del ${years()[0]}` : `${years().at(-1)} — ${years()[0]}`}`,
    })}

    <section class="pf" data-filters aria-label="Progetti">
      <div class="pf__bar" data-filter-bar>
        <div class="container pf__bar-inner">
          <div class="pf__cats" role="group" aria-label="Filtra per categoria">
            <button class="chip is-active" type="button" data-filter-cat="" aria-pressed="true">Tutti<sup>${count(projects.length)}</sup></button>
            ${categories
              .filter((c) => catCount(c.key))
              .map((c) => `<button class="chip" type="button" data-filter-cat="${c.key}" aria-pressed="false">${esc(c.label)}<sup>${count(catCount(c.key))}</sup></button>`)}
          </div>
          <div class="pf__more">
            <button class="pf__toggle label" type="button" aria-expanded="false" aria-controls="pf-advanced" data-filter-advanced>${icon('plus')}<span>Altri filtri</span><span class="pf__badge" data-filter-badge hidden>0</span></button>
            <div class="pf__view" role="group" aria-label="Visualizzazione">
              <button class="pf__viewbtn is-active" type="button" data-view="grid" aria-pressed="true" aria-label="Griglia" data-tooltip="Griglia">${icon('grid')}</button>
              <button class="pf__viewbtn" type="button" data-view="list" aria-pressed="false" aria-label="Elenco" data-tooltip="Elenco">${icon('list')}</button>
            </div>
          </div>
          <div class="pf__advanced" id="pf-advanced" hidden>
            ${select('year', 'Anno', years())}
            ${select('sector', 'Settore', sectors())}
            ${select('tech', 'Tecnologia', technologies())}
            ${select('type', 'Tipologia', types())}
          </div>
        </div>
      </div>

      <div class="container">
        <div class="pf__status label">
          <p aria-live="polite" aria-atomic="true"><span data-filter-count>${count(projects.length)}</span> <span data-filter-noun>progetti</span><span data-filter-summary></span></p>
          <button class="pf__reset link" type="button" data-filter-reset hidden><span class="link__label">Azzera i filtri</span>${icon('close')}</button>
        </div>

        <div class="pf__grid" data-filter-grid data-view="grid">
          ${projects.map((p, i) => projectCard(p, { span: SPAN_PATTERN[i % SPAN_PATTERN.length], lazy: i > 1, headingLevel: 2, preview: true }))}
        </div>

        <div class="pf__empty" data-filter-empty hidden>
          <p class="h3">Nessun progetto con questa combinazione.</p>
          <p>Togli un filtro: il portfolio cresce un progetto alla volta.</p>
          ${button({ label: 'Azzera i filtri', variant: 'ghost', iconName: 'close', attrs: { 'data-filter-reset': true } })}
        </div>

        
      </div>
    </section>

    ${areaLinks()}
  `
}

function areaLinks(current) {
  return html`
    <section class="section alinks">
      <div class="container">
        <p class="label alinks__label">Esplora per area</p>
        <ul class="alinks__list">
          ${Object.entries(areas)
            .filter(([key]) => key !== current)
            .map(([key, a]) => `<li><a class="alinks__link" href="${a.href}" data-cursor="Vai"><span class="label">${count(byArea(key).length)} progetti</span><span class="alinks__name">${esc(a.label)}</span>${icon('arrowUpRight')}</a></li>`)}
          ${current ? `<li><a class="alinks__link" href="/portfolio/" data-cursor="Vai"><span class="label">${count(projects.length)} progetti</span><span class="alinks__name">Portfolio completo</span>${icon('arrowUpRight')}</a></li>` : ''}
        </ul>
      </div>
    </section>
  `
}


export function tecnicoPage() {
  const list = byArea('tecnico')
  const allTypes = types(list)
  return html`
    ${pageHead({
      crumbs: [{ label: 'Home', href: '/' }, { label: 'Portfolio', href: '/portfolio/' }, { label: 'Tecnico', href: '/portfolio/tecnico/' }],
      index: 'A',
      label: 'Progetti tecnici',
      title: 'Rilievi, disegni e pratiche.',
      accent: ['pratiche.'],
      lead: 'Rilievi, progetti, pratiche edilizie e catastali, modelli 3D e BIM, cantieri. Ogni scheda riporta committente, strumenti e risultato, come un cartiglio.',
      meta: `${count(list.length)} progetti, ${count(allTypes.length)} tipologie`,
    })}

    <section class="tec" data-filters>
      <div class="container">
        <div class="tec__index">
          <p class="label">Indice delle tipologie — seleziona per filtrare</p>
          <div class="tec__types" role="group" aria-label="Filtra per tipologia">
            <button class="chip chip--sm is-active" type="button" data-filter-type="" aria-pressed="true">Tutte</button>
            ${allTypes.map((t) => `<button class="chip chip--sm" type="button" data-filter-type="${esc(t)}" aria-pressed="false">${esc(t)}</button>`)}
          </div>
          <p class="label tec__status" aria-live="polite"><span data-filter-count>${count(list.length)}</span> <span data-filter-noun>progetti</span></p>
        </div>

        <div class="tec__list" data-filter-grid>
          ${list.map(
            (p, i) => html`
              <article class="tsheet"${filterAttrs(p)}${i % 2 ? ' data-flip' : ''}>
                <div class="tsheet__media">
                  <a href="${projectHref(p)}" data-cursor="Apri" aria-label="${esc(p.title)}, apri la scheda del progetto" tabindex="-1">
                    ${media(p.cover, { ratio: '4/3', caption: null, lazy: i > 0 })}
                  </a>
                </div>
                <div class="tsheet__body">
                  <p class="label tsheet__code"><span>${esc(p.code)}</span><span>TAV. ${count(i + 1)} / ${count(list.length)}</span></p>
                  <h2 class="tsheet__title h3"><a href="${projectHref(p)}">${esc(p.title)}</a></h2>
                  <p class="tsheet__sum">${esc(p.summary)}</p>
                  ${dataSheet(p, { compact: true })}
                  <p class="tsheet__result"><span class="label">Risultato</span>${esc(p.result)}</p>
                  ${textLink({ href: projectHref(p), label: 'Apri la scheda' })}
                </div>
              </article>
            `,
          )}
        </div>
        <div class="pf__empty" data-filter-empty hidden><p class="h3">Nessun progetto per questa tipologia.</p></div>
      </div>
    </section>

    

    
    ${areaLinks('tecnico')}
  `
}





export function webPage() {
  const list = byArea('web')
  return html`
    <div data-theme="ink" class="webp">
      ${pageHead({
        crumbs: [{ label: 'Home', href: '/' }, { label: 'Portfolio', href: '/portfolio/' }, { label: 'Web', href: '/portfolio/web/' }],
        index: 'B',
        label: 'Progetti web',
        title: 'Siti fatti a mano, online.',
        accent: ['online.'],
        lead: 'Ogni progetto parte da un problema concreto e finisce online: qui trovi obiettivo, soluzione, tecnologie e, quando il sito è pubblico, il link per provarlo.',
        meta: `${count(list.length)} progetti, ${count(list.filter((p) => p.web?.url).length)} online`,
        fig: 'informatica-codice',
      })}

      <section class="webl">
        ${list.map(
          (p, i) => html`
            <article class="wproj" id="${p.slug}">
              <div class="container wproj__grid">
                <div class="wproj__stage" data-reveal="up">${deviceStage(p, { lazy: i > 0 })}</div>
                <div class="wproj__info">
                  <p class="label wproj__meta"><span>${count(i + 1)} / ${count(list.length)}</span><span>${esc(p.code)}</span><span>${p.year}</span></p>
                  <h2 class="wproj__title h1"><a href="${projectHref(p)}">${esc(p.title)}</a></h2>
                  <p class="wproj__sub lead">${esc(p.subtitle)}</p>
                  <dl class="wproj__facts">
                    <div><dt class="label">Cliente</dt><dd>${esc(p.client)}</dd></div>
                    <div><dt class="label">Settore</dt><dd>${esc(p.sector)}</dd></div>
                    <div class="wproj__wide"><dt class="label">Cosa serviva</dt><dd>${esc(p.goal)}</dd></div>
                    <div class="wproj__wide"><dt class="label">Come l’ho fatto</dt><dd>${esc(p.strategy)}</dd></div>
                  </dl>
                  ${tagList(p.technologies)}
                  <div class="wproj__actions">
                    ${button({ href: projectHref(p), label: 'La scheda', variant: 'light' })}
                    ${p.web.url ? button({ href: p.web.url, label: 'Visita il sito', variant: 'ghost', iconName: 'arrowUpRight', external: true }) : `<span class="label wproj__offline">${p.web.chiuso ? `Chiuso il ${esc(p.web.chiuso)} · in archivio` : 'In archivio'}</span>`}
                  </div>
                </div>
              </div>
            </article>
          `,
        )}
      </section>
      
    </div>
    ${areaLinks('web')}
  `
}


export const swatches = (palette) => html`
  <ul class="swatches" aria-label="Palette">
    ${palette.map((c) => {
      const hex = typeof c === 'string' ? c : c.hex
      const name = typeof c === 'string' ? '' : c.name
      return `<li><button class="swatch" type="button" style="--c:${hex}" data-copy="${hex}" data-tooltip="Copia ${hex}" aria-label="Copia il colore ${esc(name || hex)} ${hex}"><span class="swatch__chip"></span><span class="swatch__name">${esc(name)}</span><span class="swatch__hex label">${hex}</span></button></li>`
    })}
  </ul>
`

