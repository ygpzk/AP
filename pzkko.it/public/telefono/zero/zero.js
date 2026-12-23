import * as T from './librerie/three.js'
import { lcd as LCD_OS } from './os/sistema.js'
import * as luce from './luce.js'
import * as impostazioni from './os/impostazioni.js'

export const GLB = '/art/zero/zero.glb'
export const LCD = { x0: 0.7, x1: 38.3, y0: 6.3, y1: 28.7, z: 0.9, raggio: 2.2 }
export const RAPPORTO_MURO = 336 / 194
const PUNTA = 7.4
const USB = { x: 76.3 - PUNTA, y: 9.25, z: -8.4 }
const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const PIENO = matchMedia('(max-width:700px),(max-height:520px)')
const V3 = (x, y, z) => new T.Vector3(x, y, z)
const lerp = (a, b, t) => a + (b - a) * t

function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx
  return (x) => { let t = x; for (let i = 0; i < 6; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d } return Y(Math.max(0, Math.min(1, t))) }
}
const APRE = bezier(0.6, 0, 0.25, 1), CHIUDE = bezier(0.6, 0, 0.3, 1), DOLCE = bezier(0.42, 0, 0.58, 1)

function scritta() {
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 192
  const g = cv.getContext('2d')
  const GLIFI = {
    P: ['.######.', '########', '###..###', '###..###', '########', '#######.', '###.....', '###.....', '###.....', '###.....'],
    Z: ['.#######', '########', '.....###', '....###.', '...###..', '..###...', '.###....', '###.....', '########', '#######.'],
    K: ['###..###', '###.###.', '###.##..', '######..', '#####...', '######..', '###.##..', '###.###.', '###..###', '###...##'],
    O: ['.######.', '########', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '########', '.######.'],
  }
  const C = 32 * 0.45
  const testo = 'PZKKO', larg = (testo.length * 10 - 2) * C, x0 = (cv.width - larg - 2.5 * C) / 2, y0 = (cv.height - 10 * C) / 2
  g.fillStyle = '#f08a2a'
  ;[...testo].forEach((l, i) => GLIFI[l].forEach((riga, r) => [...riga].forEach((c, k) => {
    if (c !== '#') return
    const inclina = (9 - r) * 0.28 * C
    const x = x0 + (i * 10 + k) * C + inclina
    g.fillRect(Math.round(x), Math.round(y0 + r * C), Math.ceil(C) + 1, Math.ceil(C) + 1)
  })))
  const t = new T.CanvasTexture(cv)
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}

export function crea({ dlg, ledEl }) {
  const W = () => innerWidth, H = () => innerHeight
  const tela = document.createElement('canvas')
  tela.className = 'z-tela'
  dlg.prepend(tela)

  const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.7
  renderer.shadowMap.enabled = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1, 5, 2000)

  const sole = new T.DirectionalLight(0xffffff, 0)
  sole.castShadow = true
  sole.shadow.mapSize.set(1024, 1024)
  sole.shadow.camera.left = -80; sole.shadow.camera.right = 80; sole.shadow.camera.top = 80; sole.shadow.camera.bottom = -80
  sole.shadow.camera.near = 20; sole.shadow.camera.far = 700
  sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.25
  sole.target.position.set(26, 14, -10)
  scene.add(sole, sole.target)
  const cielo = new T.HemisphereLight(0xcfe0ff, 0x4a3a2a, 0.4)
  scene.add(cielo)
  const auto = new T.PointLight(0xffe2aa, 0, 0, 2)
  auto.position.set(26, -110, 360)
  scene.add(auto)
  const pmrem = new T.PMREMGenerator(renderer)
  let riflessiOk = false
  const riflessiPronti = (() => {
    const prima = renderer.getRenderTarget()
    let rt = null
    try {
      pmrem._setSize(64); rt = pmrem._allocateTargets()
      renderer.setRenderTarget(rt)
      pmrem.compileEquirectangularShader(); pmrem.compileCubemapShader()
      const sc = new T.Scene()
      for (const m of [pmrem._equirectMaterial, pmrem._cubemapMaterial, pmrem._blurMaterial, pmrem._ggxMaterial]) if (m) sc.add(new T.Mesh(pmrem._lodMeshes[0].geometry, m))
      return renderer.compileAsync(sc, camera).catch(() => {}).then(() => { riflessiOk = true })
    } catch { riflessiOk = true; return Promise.resolve() }
    finally { renderer.setRenderTarget(prima); rt?.dispose() }
  })()
  let ambiente = null
  const mettiAmbiente = (t) => { if (ambiente) ambiente.dispose(); ambiente = t; scene.environment = t; scene.environmentIntensity = 0.9; sporco = true }
  let luceChiave = ''
  const FISSA = { sole: { el: 0.8, dir: V3(-0.35, 0.75, 0.56).normalize() }, giorno: 0.85, buio: 0, notte: 0, lampioni: 0, insegna: 0, auto: { x: 0.5, l: 0, c: [1, 0.89, 0.67] } }
  {
    const d = FISSA.sole.dir
    sole.position.set(26 + d.x * 400, 14 + d.y * 400, -10 + d.z * 400)
    sole.intensity = 2.3 * FISSA.giorno
    const basso = Math.max(0, Math.min(1, 1 - Math.sin(FISSA.sole.el) * 4))
    sole.color.setRGB(1, 0.93 - 0.3 * basso, 0.84 - 0.5 * basso)
    cielo.color.setRGB(0.72, 0.82, 1)
    cielo.groundColor.setRGB(0.35, 0.3, 0.26)
    cielo.intensity = 0.65
  }
  let luceMescola = 1
  function aggiornaLuce(forza = false) {
    if (!riflessiOk) { riflessiPronti.then(() => aggiornaLuce(true)); return }
    const a = luce.stato().auto, l = a.l * luceMescola
    auto.intensity = 150000 * l
    auto.position.x = 26 + (a.x - 0.5) * 520
    auto.color.setRGB(a.c[0], a.c[1], a.c[2])
    const chiave = [l, a.x].map((v) => v.toFixed(2)).join()
    if (chiave === luceChiave && !forza && scene.environment) return
    luceChiave = chiave; sporco = true
    if (!scene.environment) disegnaCielo(FISSA)
  }
  function disegnaCielo(s) {
    const t = new T.CanvasTexture(luce.cielo(s))
    t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace
    mettiAmbiente(pmrem.fromEquirectangular(t).texture)
    t.dispose()
  }

  const PIVOT = V3(26.15, 13.7, -10.25)
  const inclinazione = new T.Group()
  inclinazione.position.copy(PIVOT)
  const corpo = new T.Group()
  corpo.position.copy(PIVOT).negate()
  inclinazione.add(corpo)
  scene.add(inclinazione)
  const dispositivo = new T.Group()
  dispositivo.rotation.z = -Math.PI / 2
  corpo.add(dispositivo)
  let inclinaVerso = { x: 0, y: 0 }, aperto = false
  function inclinaPasso() {
    const i = impostazioni.leggi().inclina && aperto ? inclinaVerso : { x: 0, y: 0 }
    const nx = inclinazione.rotation.x + (i.x - inclinazione.rotation.x) * 0.1, ny = inclinazione.rotation.y + (i.y - inclinazione.rotation.y) * 0.1
    if (Math.abs(nx - inclinazione.rotation.x) > 1e-4 || Math.abs(ny - inclinazione.rotation.y) > 1e-4) { inclinazione.rotation.x = nx; inclinazione.rotation.y = ny; sporco = true }
  }
  const pezzi = {}
  const tasti = {}

  const M = {
    bianco: new T.MeshPhysicalMaterial({ color: 0xf6f5f2, roughness: 0.4, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
    nero: new T.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.55 }),
    arancio: new T.MeshStandardMaterial({ color: 0xf28a2b, roughness: 0.5 }),
    metallo: new T.MeshStandardMaterial({ color: 0x8c8c90, roughness: 0.35, metalness: 0.9 }),
    ir: new T.MeshPhysicalMaterial({ color: 0x2a0806, roughness: 0.2, clearcoat: 1 }),
    vetro: new T.MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.6 }),
    led: new T.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.3, emissive: 0xff2d1e, emissiveIntensity: 0 }),
    oro: new T.MeshStandardMaterial({ color: 0xd9ad4c, roughness: 0.3, metalness: 1 }),
    stampa: new T.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 0.6 }),
  }
  const MATERIALE = { 'guscio-sopra': 'bianco', 'guscio-sotto': 'bianco', cornice: 'nero', croce: 'arancio', ok: 'arancio', indietro: 'arancio', usb: 'metallo', ir: 'ir', vetro: 'vetro', led: 'led', oro: 'oro', stampa: 'stampa' }

  const lcdTela = document.createElement('canvas')
  lcdTela.width = LCD_OS.canvas.width; lcdTela.height = LCD_OS.canvas.height
  const lcdG = lcdTela.getContext('2d')
  const lcdTex = new T.CanvasTexture(lcdTela)
  lcdTex.colorSpace = T.SRGBColorSpace; lcdTex.anisotropy = 8
  const lcd = new T.Mesh(new T.PlaneGeometry(LCD.x1 - LCD.x0, LCD.y1 - LCD.y0), new T.MeshBasicMaterial({ map: lcdTex, toneMapped: false, transparent: true }))
  lcd.position.set((LCD.x0 + LCD.x1) / 2, (LCD.y0 + LCD.y1) / 2, LCD.z)
  lcd.renderOrder = 1
  corpo.add(lcd)
  function disegnaLcd() {
    const w = lcdTela.width, h = lcdTela.height
    lcdG.clearRect(0, 0, w, h)
    lcdG.beginPath(); lcdG.roundRect(0, 0, w, h, (LCD.raggio / (LCD.x1 - LCD.x0)) * w)
    lcdG.save(); lcdG.clip()
    lcdG.drawImage(LCD_OS.canvas, 0, 0, w, h)
    lcdG.restore()
    lcdTex.needsUpdate = true
    sporco = true
    avvia()
  }
  const smetti = [LCD_OS.ascolta(disegnaLcd)]

  const spina = new T.Group()
  const perno = new T.Group()
  spina.add(perno)
  {
    const r = 1.25, a = 8.3 / 2 - r
    const sez = new T.Shape()
    sez.moveTo(r, -a); sez.lineTo(r, a); sez.absarc(0, a, r, 0, Math.PI, false); sez.lineTo(-r, -a); sez.absarc(0, -a, r, Math.PI, 2 * Math.PI, false)
    const punta = new T.Mesh(new T.ExtrudeGeometry(sez, { depth: PUNTA, bevelEnabled: false, curveSegments: 10 }), new T.MeshStandardMaterial({ color: 0xc4c6cc, roughness: 0.3, metalness: 0.95 }))
    punta.rotation.y = Math.PI / 2
    const nero = new T.MeshStandardMaterial({ color: 0x2c2d30, roughness: 0.55, metalness: 0.15 })
    const corpo = new T.Mesh(new T.RoundedBoxGeometry(18, 11.6, 6.2, 3, 0.9), nero)
    corpo.position.set(PUNTA + 9, 0, 0)
    const guaina = new T.RoundedBoxGeometry(9, 8.6, 5.6, 3, 1.6)
    { const p = guaina.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) + 4.5) / 9; p.setY(i, p.getY(i) * (1 - 0.42 * t)); p.setZ(i, p.getZ(i) * (1 - 0.25 * t)) } guaina.computeVertexNormals() }
    const gommino = new T.Mesh(guaina, new T.MeshStandardMaterial({ color: 0x232427, roughness: 0.8 }))
    gommino.position.set(PUNTA + 18 + 4.5, 0, 0)
    const via = new T.CatmullRomCurve3([V3(PUNTA + 26, 0, 0), V3(PUNTA + 38, -0.5, 0), V3(PUNTA + 52, -6, 0.5), V3(PUNTA + 64, -24, 1), V3(PUNTA + 72, -60, 1), V3(PUNTA + 76, -140, 1), V3(PUNTA + 78, -260, 1.5), V3(PUNTA + 79, -400, 2), V3(PUNTA + 80, -580, 2)])
    const filo = new T.Mesh(new T.TubeGeometry(via, 160, 1.95, 12, false), new T.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.85 }))
    for (const m of [punta, corpo, gommino, filo]) { m.castShadow = true; m.receiveShadow = true }
    perno.add(punta, corpo, gommino, filo)
  }
  spina.position.set(USB.x, USB.y, USB.z)
  spina.visible = false
  corpo.add(spina)

  let modello = null
  const pronto = new Promise((ok, no) => {
    new T.GLTFLoader().load(GLB, (g) => {
      modello = g.scene
      modello.traverse((o) => {
        if (!o.isMesh) return
        const nome = o.name
        o.material = M[MATERIALE[nome] ?? 'bianco']
        o.geometry.computeVertexNormals()
        o.castShadow = nome !== 'vetro' && nome !== 'led'
        o.receiveShadow = nome !== 'vetro'
        if (nome === 'vetro') o.renderOrder = 2
        pezzi[nome] = o
        if (nome === 'croce' || nome === 'ok' || nome === 'indietro') {
          o.geometry.computeBoundingBox()
          const c = o.geometry.boundingBox.getCenter(new T.Vector3())
          o.geometry.translate(-c.x, -c.y, -c.z)
          o.position.copy(c)
          o.material = o.material.clone()
          tasti[nome] = { mesh: o, centro: c, riposo: c.clone(), colore: o.material.color.clone() }
        }
      })
      dispositivo.add(modello)
      const dec = new T.Mesh(new T.PlaneGeometry(32, 6.0), new T.MeshBasicMaterial({ map: scritta(), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
      dec.position.set(26.5, -2.0 - 0.5 * 0.08, 0.24 + 0.866 * 0.08)
      dec.rotation.x = 0.524
      dec.name = 'scritta'
      corpo.add(dec)
      disegnaLcd()
      riflessiPronti.then(() => {
        if (!scene.environment) aggiornaLuce(true)
        return renderer.compileAsync(scene, camera)
      }).catch(() => {}).then(() => { compilato = true; sporco = true; avvia(); ok() })
    }, undefined, (e) => no(e))
  })

  const NEAR = 5, FAR = 1500
  function applica({ pos, quat, tronco: [l, r, t, b] }) {
    camera.position.copy(pos)
    camera.quaternion.copy(quat)
    camera.updateMatrixWorld(true)
    camera.projectionMatrix.makePerspective(l * NEAR, r * NEAR, t * NEAR, b * NEAR, NEAR, FAR)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    sporco = true
  }
  const fra = (A, B, k) => ({ pos: A.pos.clone().lerp(B.pos, k), quat: A.quat.clone().slerp(B.quat, k), tronco: A.tronco.map((v, i) => lerp(v, B.tronco[i], k)) })
  const CENTRO = V3(26.15, 13.7, -10.25)
  function posaMuro(rapporto = RAPPORTO_MURO) {
    const az = T.MathUtils.degToRad(-24), el = T.MathUtils.degToRad(17), D = 420
    const pos = V3(CENTRO.x + D * Math.sin(-az) * Math.cos(el), CENTRO.y + D * Math.sin(el), CENTRO.z + D * Math.cos(az) * Math.cos(el))
    const m = new T.Matrix4().lookAt(pos, CENTRO, V3(0, 1, 0))
    const quat = new T.Quaternion().setFromRotationMatrix(m)
    const inv = new T.Matrix4().compose(pos, quat, V3(1, 1, 1)).invert()
    let u = 0, w = 0
    for (const x of [-23.7, 76]) for (const y of [-6.2, 33.6]) for (const z of [-22.8, 2.3]) { const p = V3(x, y, z).applyMatrix4(inv); u = Math.max(u, Math.abs(p.x / -p.z)); w = Math.max(w, Math.abs(p.y / -p.z)) }
    u *= 1.08; w *= 1.08
    if (u / w < rapporto) u = w * rapporto; else w = u / rapporto
    return { pos, quat, tronco: [-u, u, w, -w] }
  }
  function posaMuroFinestra({ cx, cy, w, h, giro = 0 }) {
    const P = posaMuro(w / h)
    const [l, r, t, b] = P.tronco
    const u = (r - l) / w, v = (t - b) / h
    const L = l - (cx - w / 2) * u, Tt = t + (cy - h / 2) * v
    const quat = P.quat.clone().multiply(new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), giro))
    return { pos: P.pos, quat, tronco: [L, L + W() * u, Tt, Tt - H() * v] }
  }
  function posaAperta({ pieno = false } = {}) {
    const w = W(), h = H()
    let x0, x1, yc
    if (pieno) { x0 = LCD.x0 - 0.5; x1 = LCD.x1 + 0.5; yc = (LCD.y0 + LCD.y1) / 2 }
    else {
      const TASTI = [-2, 73.5]
      const fw = Math.min(122, Math.max((46 * w) / h, w / 13.5, TASTI[1] - TASTI[0]))
      const xc = Math.max(32, TASTI[1] - fw / 2)
      x0 = xc - fw / 2; x1 = xc + fw / 2; yc = 13.7
    }
    const fh = (x1 - x0) * (h / w)
    const Zp = 2.3, D = 150
    const pos = V3(Math.max(x1, 76) + 22, yc + 7, Zp + D)
    const tronco = [(x0 - pos.x) / D, (x1 - pos.x) / D, (yc + fh / 2 - pos.y) / D, (yc - fh / 2 - pos.y) / D]
    return { pos, quat: new T.Quaternion(), tronco }
  }

  let sporco = true, animazioni = 0, fermo = false, raf = 0, compilato = false
  const dpr = () => Math.min(2, devicePixelRatio || 1)
  function misuraTela() {
    renderer.setPixelRatio(dpr())
    renderer.setSize(W(), H(), false)
    sporco = true
  }
  let luceT = 0
  function disegna() {
    raf = 0
    if (fermo) return
    const t = performance.now()
    ledPasso(t)
    inclinaPasso()
    if (t - luceT > 120) { luceT = t; aggiornaLuce() }
    if ((sporco || animazioni > 0) && compilato) { renderer.render(scene, camera); sporco = false }
    raf = requestAnimationFrame(disegna)
  }
  const avvia = () => { if (!raf && !fermo) raf = requestAnimationFrame(disegna) }

  let ledOn = false, ledLavora = false, ledUltimo = -1, ledVoluto = impostazioni.leggi().led
  smetti.push(impostazioni.ascolta((i) => { ledVoluto = i.led; avvia() }))
  function ledPasso(t) {
    let v = 0
    if (!ledVoluto) v = 0
    else if (ledLavora) v = Math.random() < 0.5 ? 1 : 0.15
    else if (ledOn) v = t % 1200 < 600 ? 1 : 0
    if (v !== ledUltimo) { ledUltimo = v; M.led.emissiveIntensity = v * 2.2; sporco = true }
  }
  if (ledEl) { const mo = new MutationObserver(() => { ledOn = ledEl.classList.contains('on'); ledLavora = ledEl.classList.contains('lavora'); avvia() }); mo.observe(ledEl, { attributes: true, attributeFilter: ['class'] }); smetti.push(() => mo.disconnect()) }

  const raggio = new T.Raycaster()
  const ndc = new T.Vector2()
  function colpisci(ev) {
    if (!posa) return null
    ndc.set((ev.clientX / W()) * 2 - 1, -(ev.clientY / H()) * 2 + 1)
    raggio.setFromCamera(ndc, camera)
    const hit = raggio.intersectObjects(Object.values(tasti).map((t) => t.mesh), false)[0]
    if (hit) {
      const nome = hit.object.name
      if (nome !== 'croce') return { nome }
      const p = hit.object.worldToLocal(hit.point.clone())
      const dx = p.y, dy = -p.x
      return { nome: 'croce', verso: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dx' : 'sx') : dy > 0 ? 'su' : 'giu' }
    }
    const sch = raggio.intersectObject(lcd, false)[0]
    if (sch?.uv) return { nome: 'lcd', verso: { x: Math.floor(sch.uv.x * 256), y: Math.floor((1 - sch.uv.y) * 128) } }
    if (modello && raggio.intersectObject(modello, true).length) return { nome: 'corpo' }
    return null
  }
  const rig = {
    pronto, tela, camera, scene,
    onTasto: () => {}, onFuori: () => {}, onTenuta: () => {}, cliccabile: () => false,
    premi(nome, verso, { tieni = false } = {}) {
      const t = tasti[nome]
      if (!t) return
      const m = t.mesh
      m.position.copy(t.riposo); m.rotation.set(0, 0, 0)
      if (nome === 'croce' && verso) { const a = 0.07; if (verso === 'dx') m.rotation.x = -a; else if (verso === 'sx') m.rotation.x = a; else if (verso === 'su') m.rotation.y = -a; else m.rotation.y = a; m.position.z = t.riposo.z - 0.25 }
      else m.position.z = t.riposo.z - 0.9
      m.material.color.copy(t.colore).multiplyScalar(0.72)
      sporco = true; avvia()
      clearTimeout(t.timer)
      if (!tieni) t.timer = setTimeout(() => rig.lascia(nome), 110)
    },
    lascia(nome) {
      const t = tasti[nome]
      if (!t) return
      clearTimeout(t.timer)
      t.mesh.position.copy(t.riposo); t.mesh.rotation.set(0, 0, 0); t.mesh.material.color.copy(t.colore); sporco = true; avvia()
    },
  }
  const TENUTA = 3000
  let giu = null, tenuta = 0
  tela.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    giu = colpisci(e)
    if (!giu) { giu = { nome: 'fuori' }; rig.onFuori(); return }
    if (giu && giu.nome !== 'corpo') rig.premi(giu.nome, giu.verso, { tieni: true })
    clearTimeout(tenuta)
    if (giu?.nome === 'indietro') rig.onTenuta(true)
    if (giu?.nome === 'indietro') tenuta = setTimeout(() => { tenuta = 0; giu = { nome: 'spento' }; rig.lascia('indietro'); rig.onTasto('spegni') }, TENUTA)
  })
  const lascia = (e) => {
    if (tenuta) rig.onTenuta(false)
    clearTimeout(tenuta); tenuta = 0
    const su = e.type === 'pointerup' ? colpisci(e) : null, g = giu
    giu = null
    if (g && g.nome !== 'corpo' && g.nome !== 'spento' && g.nome !== 'fuori') rig.lascia(g.nome)
    if (e.type !== 'pointerup' || !g) return
    if (g.nome === 'corpo' || g.nome === 'spento' || g.nome === 'fuori') return
    if (g.nome === 'lcd') { if (su?.nome === 'lcd' && Math.abs(su.verso.x - g.verso.x) < 6 && Math.abs(su.verso.y - g.verso.y) < 6) rig.onTasto('lcd', g.verso); return }
    if (su && su.nome === g.nome && (g.nome !== 'croce' || su.verso === g.verso)) rig.onTasto(g.nome, g.verso)
  }
  tela.addEventListener('pointerup', lascia)
  tela.addEventListener('pointercancel', lascia)
  let sopraTimer = 0
  tela.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || sopraTimer) return
    inclinaVerso = { x: (e.clientY / H() - 0.5) * 0.17, y: (e.clientX / W() - 0.5) * 0.24 }
    avvia()
    sopraTimer = requestAnimationFrame(() => { sopraTimer = 0; const h = colpisci(e); tela.style.cursor = h && h.nome !== 'corpo' && (h.nome !== 'lcd' || rig.cliccabile(h.verso.x, h.verso.y)) ? 'pointer' : '' })
  })
  tela.addEventListener('pointerleave', () => { inclinaVerso = { x: 0, y: 0 }; avvia() })

  let posa = null
  function vola(B, ms, curva, passo) {
    const A = posa
    posa = B
    if (!A || RIDOTTO.matches || ms <= 0) { applica(B); passo?.(1); return Promise.resolve() }
    animazioni++
    avvia()
    return new Promise((fine) => {
      const t0 = performance.now()
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / ms), e = curva(k)
        applica(fra(A, B, e))
        passo?.(e)
        if (k < 1) requestAnimationFrame(tick)
        else { animazioni--; fine() }
      }
      tick()
    })
  }
  function rettTasto(tasto) {
    const r = tasto.getBoundingClientRect()
    const m = getComputedStyle(tasto).transform
    let giro = 0, scala = 1
    const mm = m && m !== 'none' && m.match(/matrix\(([^)]+)\)/)
    if (mm) { const [a, b] = mm[1].split(',').map(Number); giro = Math.atan2(b, a); scala = Math.hypot(a, b) }
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: tasto.offsetWidth * scala, h: tasto.offsetHeight * scala, giro }
  }
  Object.assign(rig, {
    posaMuro,
    async muro(tasto) {
      await pronto
      misuraTela()
      aperto = false; inclinazione.rotation.set(0, 0, 0)
      luceMescola = 0; aggiornaLuce(true)
      posa = posaMuroFinestra(rettTasto(tasto))
      applica(posa)
      tela.classList.add('ombra')
      disegnaLcd()
      renderer.render(scene, camera); sporco = false
      avvia()
    },
    apri({ pieno = PIENO.matches, ms = 420 } = {}) {
      misuraTela()
      const B = posaAperta({ pieno })
      aggiornaLuce(true)
      return pronto.then(() => vola(B, posa ? ms : 0, APRE, (k) => { luceMescola = k; aggiornaLuce(); if (k > 0.5) tela.classList.remove('ombra') })).then(() => { aperto = !pieno; luceMescola = 1; aggiornaLuce(true) })
    },
    async chiudi(tasto, { ms = 480 } = {}) {
      await pronto
      misuraTela()
      aperto = false; inclinazione.rotation.set(0, 0, 0); inclinaVerso = { x: 0, y: 0 }
      const B = posaMuroFinestra(rettTasto(tasto))
      await vola(B, ms, CHIUDE, (k) => { luceMescola = 1 - k; aggiornaLuce(); if (k > 0.4) tela.classList.add('ombra') })
    },
    misura({ pieno = PIENO.matches } = {}) {
      if (!posa) return
      misuraTela()
      posa = posaAperta({ pieno }); applica(posa)
    },
    luce(v, ms = 0) {
      if (RIDOTTO.matches || ms <= 0) { LCD_OS.accendi(v); LCD_OS.disegna(); return Promise.resolve() }
      const da = LCD_OS.luce, t0 = performance.now()
      animazioni++
      avvia()
      return new Promise((fine) => {
        const tick = () => {
          const k = Math.min(1, (performance.now() - t0) / ms)
          LCD_OS.accendi(lerp(da, v, DOLCE(k))); LCD_OS.disegna()
          if (k < 1) requestAnimationFrame(tick); else { animazioni--; fine() }
        }
        tick()
      })
    },
    cavo(si) {
      if (!si) { spina.visible = false; sporco = true; avvia(); return }
      spina.visible = true
      const fuori = Math.max(60, (posa ? posa.tronco[1] * 150 + 22 : 0) - USB.x + 40)
      const tappe = [[0, fuori, 9, APRE], [0.46, PUNTA * 1.2, 4, DOLCE], [0.6, PUNTA * 0.92, -2.5, DOLCE], [0.7, PUNTA * 0.8, 1.2, DOLCE], [0.8, PUNTA * 0.64, 0, bezier(0.8, 0, 1, 0.5)], [0.88, -0.35, 0, bezier(0.2, 0.8, 0.3, 1)], [1, 0, 0, DOLCE]]
      const metti = (dx, gradi) => {
        spina.position.set(USB.x + dx, USB.y, USB.z)
        perno.rotation.z = T.MathUtils.degToRad(gradi)
        sporco = true
      }
      if (RIDOTTO.matches) { metti(0, 0); avvia(); return }
      animazioni++
      avvia()
      const t0 = performance.now(), durata = 1300
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / durata)
        let i = 1
        while (i < tappe.length - 1 && tappe[i][0] < k) i++
        const [ka, da, ga] = tappe[i - 1], [kb, db, gb, curva] = tappe[i]
        const e = curva((k - ka) / (kb - ka))
        metti(lerp(da, db, e), lerp(ga, gb, e))
        if (k < 1) requestAnimationFrame(tick); else animazioni--
      }
      tick()
    },
    ferma() { fermo = true; aperto = false; cancelAnimationFrame(raf); raf = 0 },
    riprendi() { fermo = false; sporco = true; aggiornaLuce(true); avvia() },
    distruggi() { rig.ferma(); for (const f of smetti) f(); removeEventListener('resize', aRidimensiona); renderer.dispose(); tela.remove(); if (window.pzkkoZero === rig) window.pzkkoZero = null },
    async fotografa({ w = 1344, h = 776 } = {}) {
      await pronto
      renderer.setPixelRatio(1)
      renderer.setSize(w, h, false)
      posa = posaMuro(w / h)
      applica(posa)
      lcd.visible = false
      inclinazione.rotation.set(0, 0, 0)
      luceMescola = 0; aggiornaLuce(true)
      renderer.render(scene, camera)
      const proietta = (x, y, z) => { const p = V3(x, y, z).project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2] }
      const ZV = 2.1
      const lcdQuad = [proietta(LCD.x0, LCD.y1, ZV), proietta(LCD.x1, LCD.y1, ZV), proietta(LCD.x1, LCD.y0, ZV), proietta(LCD.x0, LCD.y0, ZV)]
      const led = proietta(41.5, 7.1, 1.9)
      const ledR = proietta(43, 7.1, 1.9)
      return { png: tela.toDataURL('image/png'), w, h, lcd: lcdQuad, led: { x: led[0], y: led[1], r: Math.hypot(ledR[0] - led[0], (ledR[1] - led[1]) * (h / w)) } }
    },
  })
  rig.scritta = (dz = 0) => { const d = scene.getObjectByName('scritta'); if (!d) return null; d.position.z += dz; d.updateWorldMatrix(true, false); const p = d.getWorldPosition(V3()), n = V3(0, 0, 1).transformDirection(d.matrixWorld), v = camera.position.clone().sub(p).normalize(); const q = p.clone().project(camera); sporco = true; avvia(); return { pos: p.toArray().map((x) => +x.toFixed(2)), normale: n.toArray().map((x) => +x.toFixed(2)), versoCamera: +n.dot(v).toFixed(2), px: [((q.x + 1) / 2 * W()).toFixed(0), ((1 - q.y) / 2 * H()).toFixed(0)], visibile: d.visible, mappa: !!d.material.map?.image } }
  rig.sonda = (da, verso) => { const o = corpo.localToWorld(V3(...da)), d = V3(...verso).transformDirection(corpo.matrixWorld); raggio.set(o, d); const h = raggio.intersectObject(modello, true)[0]; return h ? { nome: h.object.name, p: corpo.worldToLocal(h.point.clone()).toArray().map((x) => +x.toFixed(2)) } : null }
  rig.dove = (nome, [fx, fy] = [0, 0]) => { const t = tasti[nome]; if (!t) return null; const b = t.mesh.geometry.boundingBox, q = t.mesh.localToWorld(V3(fx * (b.max.x - b.min.x) / 2, fy * (b.max.y - b.min.y) / 2, 0)).project(camera); return { x: (q.x + 1) / 2 * W(), y: (1 - q.y) / 2 * H() } }
  rig.puntoLcd = (x, y) => { const p = lcd.localToWorld(V3(((x + 0.5) / 256 - 0.5) * (LCD.x1 - LCD.x0), (0.5 - (y + 0.5) / 128) * (LCD.y1 - LCD.y0), 0)).project(camera); return { x: (p.x + 1) / 2 * W(), y: (1 - p.y) / 2 * H() } }
  rig.debug = () => ({ luceMescola, sole: sole.intensity, auto: auto.intensity, cielo: cielo.intensity, aperto })
  window.pzkkoZero = rig
  function aRidimensiona() { if (dlg.open) sporco = true }
  addEventListener('resize', aRidimensiona)
  return rig
}
