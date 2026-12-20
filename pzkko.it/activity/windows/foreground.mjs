import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('./foreground.ps1', import.meta.url))
const ID = /^[a-z0-9-]{1,48}$/
const ICON = /^[a-z0-9-]{1,48}$/
const MAX_OPEN_APPS = 10

function cleanApp(value) {
  if (!value || typeof value !== 'object') return null
  if (!ID.test(value.id || '') || typeof value.name !== 'string' || !value.name.trim()) return null
  if (typeof value.icon !== 'string' || !ICON.test(value.icon)) return null
  // Non accettare campi extra: titolo finestra, percorso e altri metadati
  // non devono mai attraversare il confine verso il contratto pubblico.
  return {
    id: value.id,
    name: value.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40),
    icon: value.icon,
  }
}

function cleanOpenApps(value, foreground) {
  const apps = []
  const seen = new Set()
  const add = (entry, isForeground) => {
    if (apps.length >= MAX_OPEN_APPS) return
    const app = cleanApp(entry)
    if (!app || seen.has(app.id)) return
    seen.add(app.id)
    apps.push({ ...app, foreground: isForeground })
  }
  add(foreground, true)
  const list = Array.isArray(value?.apps) ? value.apps : []
  for (const entry of list) add(entry, false)
  return apps
}

/**
 * Legge la finestra attiva e le altre app aperte nella sessione interattiva.
 * Il processo PowerShell restituisce solo JSON con id/nome/icona; stderr non
 * viene pubblicato.
 */
export function readForegroundApp({
  iconDirectory,
  run = defaultRun,
  clock = Date.now,
} = {}) {
  return run({ iconDirectory }).then((value) => {
    const app = cleanApp(value?.foreground ?? value)
    if (!app) return { updatedAt: clock(), data: null }
    return {
      updatedAt: clock(),
      data: { foreground: app, apps: cleanOpenApps(value, app) },
    }
  })
}

function defaultRun({ iconDirectory }) {
  return new Promise((resolve, reject) => {
    const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const child = spawn(executable, [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', SCRIPT, '-IconDirectory', iconDirectory || '',
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    let output = ''
    const timer = setTimeout(() => { child.kill(); reject(new Error('Lettura app scaduta')) }, 4000)
    child.stdout.on('data', (chunk) => { output += chunk.toString('utf8') })
    child.on('error', () => { clearTimeout(timer); reject(new Error('PowerShell non disponibile')) })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) return reject(new Error('Lettura app non riuscita'))
      try { resolve(JSON.parse(output.trim() || 'null')) } catch { reject(new Error('Risposta app non valida')) }
    })
  })
}
