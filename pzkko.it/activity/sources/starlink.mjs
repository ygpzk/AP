import http2 from 'node:http2'
import { deviceIds } from '../contract.mjs'

const METHOD = '/SpaceX.API.Device.Device/Handle'
const OPERATION_WIFI_GET_CLIENTS = 3002
const MAX_GRPC_BYTES = 512 * 1024

function readVarint(bytes, offset) {
  let value = 0n
  let shift = 0n
  for (let i = 0; i < 10; i++) {
    if (offset >= bytes.length) throw new Error('protobuf troncato')
    const byte = bytes[offset++]
    value |= BigInt(byte & 0x7f) << shift
    if ((byte & 0x80) === 0) {
      if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('varint fuori limite')
      return [Number(value), offset]
    }
    shift += 7n
  }
  throw new Error('varint non valido')
}

function readFields(bytes) {
  const fields = []
  for (let offset = 0; offset < bytes.length;) {
    const [tag, afterTag] = readVarint(bytes, offset)
    offset = afterTag
    const number = Math.floor(tag / 8)
    const wire = tag & 7
    if (!number) throw new Error('campo protobuf non valido')

    if (wire === 0) {
      const [value, next] = readVarint(bytes, offset)
      fields.push({ number, wire, value })
      offset = next
    } else if (wire === 1 || wire === 5) {
      const length = wire === 1 ? 8 : 4
      if (offset + length > bytes.length) throw new Error('campo protobuf troncato')
      fields.push({ number, wire, value: bytes.subarray(offset, offset + length) })
      offset += length
    } else if (wire === 2) {
      const [length, afterLength] = readVarint(bytes, offset)
      offset = afterLength
      if (length > MAX_GRPC_BYTES || offset + length > bytes.length) throw new Error('campo protobuf fuori limite')
      fields.push({ number, wire, value: bytes.subarray(offset, offset + length) })
      offset += length
    } else {
      throw new Error('wire type protobuf non supportato')
    }
  }
  return fields
}

function textField(fields, number) {
  const field = fields.find((item) => item.number === number && item.wire === 2)
  if (!field) return ''
  return new TextDecoder('utf-8', { fatal: true }).decode(field.value)
}

function lengthDelimited(number, bytes) {
  const varint = []
  let n = number * 8 + 2
  while (n > 0x7f) {
    varint.push((n & 0x7f) | 0x80)
    n = Math.floor(n / 128)
  }
  varint.push(n)
  let size = bytes.length
  const length = []
  while (size > 0x7f) {
    length.push((size & 0x7f) | 0x80)
    size = Math.floor(size / 128)
  }
  length.push(size)
  return Buffer.from([...varint, ...length, ...bytes])
}

function grpcFrame(message) {
  if (message.length > MAX_GRPC_BYTES) throw new Error('richiesta troppo grande')
  const header = Buffer.alloc(5)
  header.writeUInt32BE(message.length, 1)
  return Buffer.concat([header, message])
}

function grpcMessage(frame) {
  if (frame.length < 5 || frame[0] !== 0) throw new Error('frame gRPC non valido')
  const length = frame.readUInt32BE(1)
  if (length > MAX_GRPC_BYTES || length !== frame.length - 5) throw new Error('dimensione gRPC non valida')
  return frame.subarray(5)
}

/**
 * Decodifica la risposta read-only WifiGetClients di Starlink.
 * Restituisce esclusivamente nomi mostrati nell'app e l'interfaccia di rete:
 * non legge né conserva indirizzi IP o MAC.
 */
export function decodeStarlinkClients(frame) {
  const response = readFields(grpcMessage(frame))
  const clientsField = response.find((field) => field.number === OPERATION_WIFI_GET_CLIENTS && field.wire === 2)
  if (!clientsField) throw new Error('risposta Starlink senza elenco client')

  return readFields(clientsField.value)
    .filter((field) => field.number === 1 && field.wire === 2)
    .map((field) => {
      const client = readFields(field.value)
      const iface = client.find((item) => item.number === 9 && item.wire === 0)?.value
      const givenName = textField(client, 31), announcedName = textField(client, 1)
      return {
        // given_name è il nome impostato dall'utente nell'app Starlink; name è il
        // nome annunciato dal dispositivo. Un client senza entrambi i nomi resta
        // distinguibile localmente; più client anonimi risultano ambigui in mapStarlinkClients.
        name: givenName || announcedName || 'Dispositivo senza nome',
        interface: iface === 1 ? 'ethernet'
          : iface === 2 ? 'wifi-2.4ghz'
            : iface === 3 ? 'wifi-5ghz'
              : iface === 4 ? 'wifi-5ghz-high' : 'unknown',
      }
    })
}

/**
 * Trasforma i client letti esclusivamente negli ID previsti dal contratto.
 * `clientNames` è configurazione locale: non viene inserita nel risultato.
 */
export function mapStarlinkClients(clients, clientNames) {
  if (!clientNames || typeof clientNames !== 'object' || Array.isArray(clientNames)) {
    throw new TypeError('mappatura locale dei dispositivi Starlink richiesta')
  }

  const aliases = new Map()
  for (const id of deviceIds) {
    const raw = clientNames[id]
    const names = (Array.isArray(raw) ? raw : [raw])
      .filter((name) => typeof name === 'string' && name.trim())
      .map((name) => name.trim().toLocaleLowerCase('it'))
    if (!names.length) throw new TypeError(`nome Starlink mancante per ${id}`)
    for (const name of names) {
      if (aliases.has(name)) throw new TypeError('nomi Starlink duplicati nella mappatura locale')
      aliases.set(name, id)
    }
  }

  const connected = new Set()
  const seen = new Set()
  for (const client of clients) {
    const name = typeof client.name === 'string' ? client.name.trim().toLocaleLowerCase('it') : ''
    const id = aliases.get(name)
    if (!id) continue
    // Un nome duplicato nel router è ambiguo: non attribuirlo a un dispositivo.
    if (seen.has(id)) connected.delete(id)
    else connected.add(id)
    seen.add(id)
  }
  return deviceIds.filter((id) => connected.has(id))
}

function wifiClientsRequest() {
  // Request.wifi_get_clients is an empty protobuf message, field 3002.
  return grpcFrame(lengthDelimited(OPERATION_WIFI_GET_CLIENTS, Buffer.alloc(0)))
}

/**
 * Legge i client dal gRPC locale del router. La funzione effettua una sola
 * chiamata read-only e non applica configurazioni al router.
 *
 * Se la rete o il router non rispondono, rigetta la Promise: il chiamante deve
 * rappresentare il dato come non verificabile, mai come lista vuota.
 * Il risultato coincide con la sezione `devices` del contratto attività.
 */
export function readStarlinkDevices({
  host,
  port = 9000,
  timeoutMs = 2500,
  clientNames,
} = {}) {
  if (typeof host !== 'string' || !host.trim()) throw new TypeError('host Starlink richiesto')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new TypeError('porta Starlink non valida')
  if (!Number.isInteger(timeoutMs) || timeoutMs < 250 || timeoutMs > 15_000) throw new TypeError('timeout Starlink non valido')
  // Valida la configurazione prima di aprire la connessione locale.
  mapStarlinkClients([], clientNames)

  return new Promise((resolve, reject) => {
    const client = http2.connect(`http://${host.trim()}:${port}`)
    let responseStatus = 0
    let grpcStatus = null
    let errore = null
    let total = 0
    const chunks = []
    let finito = false
    const timer = setTimeout(() => chiudi(new Error('timeout Starlink')), timeoutMs)

    function chiudi(error, result) {
      if (finito) return
      finito = true
      clearTimeout(timer)
      client.close()
      if (error) reject(error)
      else resolve(result)
    }

    client.on('error', (error) => chiudi(new Error(`router Starlink non raggiungibile: ${error.message}`)))

    let request
    try {
      request = client.request({
        ':method': 'POST',
        ':path': METHOD,
        'content-type': 'application/grpc',
        'te': 'trailers',
        'grpc-accept-encoding': 'identity',
      })
    } catch (error) {
      chiudi(error)
      return
    }

    request.on('response', (headers) => { responseStatus = headers[':status'] })
    request.on('trailers', (headers) => {
      grpcStatus = headers['grpc-status'] ?? null
      if (grpcStatus !== '0') errore = new Error('risposta gRPC Starlink non riuscita')
    })
    request.on('data', (chunk) => {
      total += chunk.length
      if (total > MAX_GRPC_BYTES + 5) {
        errore = new Error('risposta Starlink troppo grande')
        request.close()
        return
      }
      chunks.push(chunk)
    })
    request.on('error', (error) => chiudi(new Error(`lettura router Starlink fallita: ${error.message}`)))
    request.on('end', () => {
      if (errore) return chiudi(errore)
      if (responseStatus !== 200 || grpcStatus !== '0') {
        return chiudi(new Error(`risposta Starlink incompleta (HTTP ${responseStatus || 'n/d'}, gRPC ${grpcStatus ?? 'n/d'})`))
      }
      try {
        const clients = decodeStarlinkClients(Buffer.concat(chunks, total))
        chiudi(null, {
          updatedAt: Date.now(),
          data: { connected: mapStarlinkClients(clients, clientNames) },
        })
      } catch {
        chiudi(new Error('risposta router Starlink non riconosciuta'))
      }
    })
    request.end(wifiClientsRequest())
  })
}
