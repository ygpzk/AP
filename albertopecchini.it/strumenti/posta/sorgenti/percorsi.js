import { fileURLToPath } from 'node:url'

const percorso = (nome) => fileURLToPath(new URL(nome, import.meta.url))
export const paths = {
  root: percorso('../../../'),
  senderProfiles: percorso('../impostazioni/mittenti.json'),
  footersJson: percorso('../profili/firme.json'),
  stylesDir: percorso('../../../sorgenti/stili/'),
}

export const GENERATOR_VERSION = '1.0.0'
