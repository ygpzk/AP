import fs from 'node:fs'
import { paths } from './percorsi.js'
export function loadSenderProfiles() {
  const raw = JSON.parse(fs.readFileSync(paths.senderProfiles, 'utf8'))
  const profiles = raw.profiles ?? []
  if (!profiles.length) throw new Error('impostazioni/mittenti.json non contiene profili.')
  return { ...raw, profiles }
}
