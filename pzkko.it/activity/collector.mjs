import { CONTRACT, cleanSnapshot } from './contract.mjs'
import { readStarlinkDevices } from './sources/starlink.mjs'

/**
 * Collect one public snapshot while keeping source-specific configuration
 * local to the caller. `updates` may contain refreshed pc/app/spotify sections;
 * missing sections retain their prior timestamps and therefore expire on
 * their own schedule.
 *
 * A failed router read rejects the whole collection. Callers must not publish
 * a partial snapshot that could misrepresent an unknown location as "mondo".
 */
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
      // Location is derived by cleanSnapshot from the same authoritative
      // sample as devices; it has no separately configurable source.
      location: {
        updatedAt: devices.updatedAt,
        data: {},
      },
    },
  })
}
