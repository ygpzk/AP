import { CONTRACT, cleanSnapshot } from './formato.mjs'
import { readStarlinkDevices } from './fonti/starlink.mjs'

export async function collectActivitySnapshot({
  previous = null,
  updates = {},
  starlink,
  readDevices = readStarlinkDevices,
} = {}) {
  const devices = await readDevices(starlink)
  const priorSections = previous?.schema === CONTRACT && previous.sections
    ? previous.sections
    : {}

  return cleanSnapshot({
    schema: CONTRACT,
    revision: Number.isSafeInteger(previous?.revision) ? previous.revision + 1 : 1,
    sections: {
      ...priorSections,
      ...updates,
      devices,
      location: {
        updatedAt: devices.updatedAt,
        data: {},
      },
    },
  })
}
