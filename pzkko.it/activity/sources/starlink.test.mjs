import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeStarlinkClients, mapStarlinkClients, readStarlinkDevices } from './starlink.mjs'

function varint(value) {
  const out = []
  let n = value
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80)
    n = Math.floor(n / 128)
  }
  out.push(n)
  return Buffer.from(out)
}

function bytesField(number, value) {
  const tag = varint(number * 8 + 2)
  return Buffer.concat([tag, varint(value.length), value])
}

function intField(number, value) {
  return Buffer.concat([varint(number * 8), varint(value)])
}

function client({ name = '', givenName = '', iface = 3 } = {}) {
  return Buffer.concat([
    name ? bytesField(1, Buffer.from(name)) : Buffer.alloc(0),
    givenName ? bytesField(31, Buffer.from(givenName)) : Buffer.alloc(0),
    intField(9, iface),
  ])
}

function responseFrame(clients) {
  const payload = bytesField(3002, Buffer.concat(clients.map((item) => bytesField(1, item))))
  const header = Buffer.alloc(5)
  header.writeUInt32BE(payload.length, 1)
  return Buffer.concat([header, payload])
}

test('decodifica solo nome Starlink e interfaccia, preferendo il nome dato nell’app', () => {
  assert.deepEqual(decodeStarlinkClients(responseFrame([
    client({ name: 'EPSON04FB9D', givenName: 'EPSON', iface: 2 }),
    client({ name: 'DESKTOP-INPVHR2', iface: 3 }),
    client({ name: 'iPhone' }),
  ])), [
    { name: 'EPSON', interface: 'wifi-2.4ghz' },
    { name: 'DESKTOP-INPVHR2', interface: 'wifi-5ghz' },
    { name: 'iPhone', interface: 'wifi-5ghz' },
  ])
})

test('associa un solo client senza nome, ma non risolve client anonimi ambigui', () => {
  const aliases = {
    'iphone-16-pro': 'iPhone',
    'iphone-se-1': 'Dispositivo senza nome',
    desktop: 'DESKTOP-INPVHR2',
    epson: 'EPSON',
    lg: 'LG',
  }
  const single = decodeStarlinkClients(responseFrame([client({ iface: 2 })]))
  assert.deepEqual(single, [{ name: 'Dispositivo senza nome', interface: 'wifi-2.4ghz' }])
  assert.deepEqual(mapStarlinkClients(single, aliases), ['iphone-se-1'])
  const ambiguous = decodeStarlinkClients(responseFrame([client({}), client({})]))
  assert.deepEqual(mapStarlinkClients(ambiguous, aliases), [])
})

test('mappa i client solo ai cinque ID del contratto ed esclude il resto', () => {
  const clients = [
    { name: 'iPhone 16 Pro', interface: 'wifi-5ghz' },
    { name: 'iPhone SE', interface: 'wifi-2.4ghz' },
    { name: 'EPSON', interface: 'wifi-2.4ghz' },
    { name: 'LG', interface: 'wifi-5ghz' },
    { name: 'DESKTOP-INPVHR2', interface: 'wifi-5ghz' },
    { name: 'OPPO-Find-X5', interface: 'wifi-2.4ghz' },
    { name: 'LocalHost', interface: 'ethernet' },
  ]

  assert.deepEqual(mapStarlinkClients(clients, {
    'iphone-16-pro': 'iPhone 16 Pro',
    'iphone-se-1': 'iPhone SE',
    desktop: 'DESKTOP-INPVHR2',
    epson: 'EPSON',
    lg: 'LG',
  }), ['iphone-16-pro', 'iphone-se-1', 'desktop', 'epson', 'lg'])
})

test('non pubblica nomi, indirizzi o identificativi dei dispositivi', () => {
  const connected = mapStarlinkClients([
    { name: 'phone', macAddress: 'aa:bb:cc', ipAddress: '10.0.0.1' },
    { name: 'camera DVR', macAddress: 'dd:ee:ff', ipAddress: '10.0.0.2' },
  ], {
    'iphone-16-pro': 'phone',
    'iphone-se-1': 'iphone se',
    desktop: 'pc',
    epson: 'epson',
    lg: 'lg',
  })

  assert.deepEqual(connected, ['iphone-16-pro'])
  assert.equal(JSON.stringify(connected).includes('aa:bb:cc'), false)
  assert.equal(JSON.stringify(connected).includes('10.0.0.1'), false)
  assert.equal(JSON.stringify(connected).includes('camera DVR'), false)
})

test('non considera configurazione alias mancante o ambigua', () => {
  const incomplete = { 'iphone-16-pro': 'iPhone 16 Pro' }
  assert.throws(() => mapStarlinkClients([], incomplete), /nome Starlink mancante/)
  const duplicate = {
    'iphone-16-pro': 'phone',
    'iphone-se-1': 'phone',
    desktop: 'pc',
    epson: 'epson',
    lg: 'tv',
  }
  assert.throws(() => mapStarlinkClients([], duplicate), /duplicati/)
})

test('rifiuta frame incompleti o compressi invece di restituire un elenco vuoto', () => {
  assert.throws(() => decodeStarlinkClients(Buffer.alloc(0)), /frame gRPC non valido/)
  const compressed = responseFrame([])
  compressed[0] = 1
  assert.throws(() => decodeStarlinkClients(compressed), /frame gRPC non valido/)
})
