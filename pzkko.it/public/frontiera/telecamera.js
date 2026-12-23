export function messaggioCamera(e) {
  const nome = e?.name || ''
  if (nome === 'NotAllowedError' || nome === 'PermissionDeniedError') {
    return 'Permesso negato: la fotocamera resta spenta. Puoi riprovare dalle impostazioni del sito.'
  }
  if (nome === 'NotFoundError' || nome === 'DevicesNotFoundError') {
    return 'Non trovo una fotocamera su questo dispositivo.'
  }
  if (nome === 'NotReadableError' || nome === 'TrackStartError') {
    return 'La fotocamera è occupata da un altro programma: chiudilo e riprova.'
  }
  if (nome === 'OverconstrainedError') {
    return 'Questa fotocamera non accetta le impostazioni richieste.'
  }
  if (nome === 'SecurityError') {
    return 'La fotocamera vuole HTTPS (o localhost): apri il laboratorio da un indirizzo sicuro.'
  }
  return e?.message ? `La fotocamera non si è accesa: ${e.message}` : 'La fotocamera non si è accesa.'
}

export async function accendi(video, { davanti = 'environment' } = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    const e = new Error('questo browser non ha la fotocamera')
    e.name = 'NotSupportedError'
    throw e
  }
  if (!video) throw new Error('manca il video')

  const chiedi = (video) => navigator.mediaDevices.getUserMedia({
    video: {
      ...video,
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  })

  let stream
  try {
    stream = await chiedi({ facingMode: { ideal: davanti } })
  } catch (e) {
    if (e?.name !== 'OverconstrainedError' && e?.name !== 'NotFoundError') throw e
    stream = await chiedi({})
  }

  video.srcObject = stream
  video.muted = true
  video.playsInline = true
  video.setAttribute('playsinline', '')
  video.setAttribute('muted', '')
  try {
    await video.play()
  } catch {
  }
  return stream
}

export function ferma(stream, video = null) {
  try {
    for (const traccia of stream?.getTracks?.() || []) traccia.stop()
  } catch {   }
  if (video) {
    try { video.pause() } catch {   }
    try { video.srcObject = null } catch {   }
  }
}

export function videoPronto(video) {
  return !!video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0
}

export function disegnaCoperto(ctx, video, larghezza, altezza, { specchia = false } = {}) {
  if (!ctx || larghezza <= 0 || altezza <= 0) return false
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, larghezza, altezza)
  ctx.clip()

  if (!videoPronto(video)) {
    ctx.fillStyle = '#05070a'
    ctx.fillRect(0, 0, larghezza, altezza)
    ctx.restore()
    return false
  }

  const vw = video.videoWidth
  const vh = video.videoHeight
  const scala = Math.max(larghezza / vw, altezza / vh)
  const dw = vw * scala
  const dh = vh * scala
  const dx = (larghezza - dw) / 2
  const dy = (altezza - dh) / 2

  if (specchia) {
    ctx.translate(larghezza, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, dx, dy, dw, dh)
  ctx.restore()
  return true
}
