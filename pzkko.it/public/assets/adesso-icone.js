// Simboli vettoriali di riserva per la scheda «adesso».
const svg = (contenuto, classe = '') => `<svg${classe ? ` class="${classe}"` : ''} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenuto}</svg>`

export const iconeAdesso = {
  app: {
    generica: svg('<path d="M12 9 24 4l12 5v27l-12 7-12-7V9Z"/><path d="m12 9 12 7 12-7M24 16v27"/><path d="m17 7 12 7"/>'),
    browser: svg('<rect x="7" y="8" width="34" height="31" rx="3"/><path d="M7 16h34"/><circle cx="12" cy="12" r="1"/><circle cx="17" cy="12" r="1"/><circle cx="22" cy="12" r="1"/><path d="M24 22v11m-5-5h10"/>'),
    cartella: svg('<path d="M5 13a3 3 0 0 1 3-3h11l4 4h17a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13Z"/><path d="M6 19h36"/>'),
    codice: svg('<path d="m17 15-9 9 9 9m14-18 9 9-9 9m-4-24-8 30"/>'),
  },
  dispositivi: {
    desktop: svg('<rect x="5" y="7" width="38" height="25" rx="2"/><path d="M19 39h10m-5-7v7M9 27h30"/>'),
    portatile: svg('<path d="M10 8h28a2 2 0 0 1 2 2v22H8V10a2 2 0 0 1 2-2Z"/><path d="M4 36h40l-3 4H7l-3-4Z"/>'),
    telefono: svg('<rect x="13" y="4" width="22" height="40" rx="4"/><path d="M20 9h8m-7 29h6"/>'),
    web: svg('<circle cx="24" cy="24" r="19"/><path d="M5 24h38M24 5c6 6 8 12 8 19s-2 13-8 19c-6-6-8-12-8-19s2-13 8-19Z"/>'),
    cuffie: svg('<path d="M7 26v-5a17 17 0 0 1 34 0v5"/><path d="M7 25h8v13h-5a3 3 0 0 1-3-3V25Zm34 0h-8v13h5a3 3 0 0 0 3-3V25Z"/>'),
  },
  spotify: {
    disco: svg('<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="3" fill="currentColor"/><path d="M13 18c8-2 15-1 22 3m-20 3c7-2 13-1 18 2m-16 4c5-1 10 0 14 2"/>'),
    nota: svg('<path d="M29 9v24.5a6.5 6.5 0 1 1-4-6V15l16-4v18.5a6.5 6.5 0 1 1-4-6V7l-8 2Z"/>'),
    equalizzatore: svg('<path d="M9 37V22m10 15V11m10 26V17m10 20V7"/>'),
  },
  indicatori: {
    attivo: svg('<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="5" fill="currentColor"/><path d="M24 3v5m0 32v5M3 24h5m32 0h5"/>'),
    tempo: svg('<circle cx="24" cy="26" r="17"/><path d="M19 4h10m-5 5v4m0 13 9-7"/>'),
    ritorno: svg('<path d="M12 16H5V9m0 7a19 19 0 1 1-1 13"/>'),
    progresso: svg('<path d="M6 25c6-8 10 8 16 0s10 8 20 0"/><path d="M6 36h36"/>'),
    timbro: svg('<path d="M14 8h20l7 7v18l-7 7H14l-7-7V15l7-7Z"/><path d="m15 24 6 6 13-14"/>'),
    attenzione: svg('<path d="M24 5 44 41H4L24 5Z"/><path d="M24 17v12m0 6v.2"/>'),
  },
}

export default iconeAdesso
