import test from 'node:test'
import assert from 'node:assert/strict'
import { createSensorReader, selectedSensors, sensorNames } from './session.mjs'
import { cleanSnapshot, CONTRACT } from '../contract.mjs'

test('sensori disattivati per default e selezione esplicita', async () => {
  assert.deepEqual(selectedSensors(), [])
  assert.deepEqual(selectedSensors(['audio', 'keys', 'title', 'audio']), ['audio'])
  const sample = createSensorReader({ sensors: ['audio'], read: async () => ({
    sensors: { audio: 'headphones', away: true, controller: true, title: 'private' },
  }) })
  assert.deepEqual((await sample()).data, { audio: 'headphones' })
})

test('sessione attiva, assenza e ritorno breve; nessun dato libero nel contratto', async () => {
  let time = Date.now()
  const raw = { away: false, audio: 'speakers', fullscreen: true, controller: false, battery: 62, charging: true }
  const read = createSensorReader({ sensors: sensorNames, read: async () => ({ sensors: raw }), now: () => time })
  const first = await read()
  assert.equal(first.data.since, time)
  raw.away = true
  time += 300000
  const away = await read()
  assert.equal(away.data.presence, 'away')
  assert.equal(away.data.since, undefined)
  raw.away = false
  const back = await read()
  assert.equal(back.data.since, time)
  assert.equal(back.data.presence, 'back')
  time += 30000
  assert.equal((await read()).data.presence, 'active')
  const result = cleanSnapshot({ schema: CONTRACT, sections: { sensors: {
    ...back, data: { ...back.data, title: 'private', audio: 'device name', fullscreen: 'yes', battery: 200 },
  } } }, time)
  assert.deepEqual(result.sections.sensors.data, { presence: 'back', since: back.data.since, controller: false })
  assert.equal(result.sections.sensors.fresh, false)
})
