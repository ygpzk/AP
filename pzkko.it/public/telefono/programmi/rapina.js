export const ora = (t) => new Date(t).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })
export const resta = (t) => { const m = Math.max(0, Math.ceil((t - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` }
export const PROB = { 2: 32, 3: 40, 4: 48 }
export const bottino = (cassa, n) => Math.min((cassa * (0.03 + 0.01 * n)) / n, 15000)
export const CAUZIONE = 3000, ORE_GALERA = 6
