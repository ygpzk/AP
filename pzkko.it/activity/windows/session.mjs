import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const script = fileURLToPath(new URL('./session.ps1', import.meta.url))
export const sensorNames = ['presence', 'session', 'audio', 'controller', 'fullscreen', 'battery']
export function selectedSensors(input) {
  return sensorNames.filter(name => Array.isArray(input) && input.includes(name))
}

// Spotify e sensori leggono lo stesso campione nel ciclo di collectOnce.
export function createSessionProbe({ sensors = [], spotify = true, signal } = {}) {
  const enabled = selectedSensors(sensors)
  let child, pending
  function close() {
    child?.kill()
    child = undefined
    pending?.fail()
  }
  signal?.addEventListener('abort', close, { once: true })
  function start() {
    const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const worker = spawn(executable, [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script,
      ...(enabled.length ? ['-Enabled', enabled.join(',')] : []), ...(spotify ? ['-Spotify'] : []),
    ], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
    child = worker
    const failed = () => { if (child === worker) close() }
    worker.on('error', failed).on('exit', failed)
    worker.stdin.on('error', failed)
    createInterface({ input: worker.stdout }).on('line', line => {
      if (worker !== child) return
      try { pending?.accept(JSON.parse(line)) } catch { failed() }
    })
  }
  function read() {
    if (signal?.aborted) return Promise.reject(new Error('Sessione terminata'))
    if (pending) return pending.promise
    if (!child) start()
    const timer = setTimeout(close, 4500)
    const task = {}
    task.promise = new Promise((resolve, reject) => {
      task.accept = resolve
      task.fail = () => reject(new Error('Lettura sessione non disponibile'))
    }).finally(() => { clearTimeout(timer); pending = undefined })
    pending = task
    child.stdin.write('read\n')
    return task.promise
  }
  return { read, close }
}

export function createSensorReader({ sensors, read, now = Date.now }) {
  const enabled = selectedSensors(sensors)
  let since = 0, away = false, backUntil = 0
  return async () => {
    const { sensors: raw } = await read()
    const at = now()
    const data = {}
    if (typeof raw.away === 'boolean') {
      if (away && !raw.away) backUntil = at + 30000
      away = raw.away
      since = away ? 0 : since || at
      if (enabled.includes('presence')) data.presence = away ? 'away' : at < backUntil ? 'back' : 'active'
      if (enabled.includes('session') && since) data.since = since
    }
    for (const key of ['audio', 'controller', 'fullscreen', 'battery']) {
      if (enabled.includes(key) && raw[key] != null) data[key] = raw[key]
    }
    if (data.battery != null) data.charging = raw.charging
    return { updatedAt: at, data }
  }
}
