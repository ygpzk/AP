// Diretta OS · il collaudo di camo.mjs, senza Camo e senza webcam: `node strumenti/collaudo-camo.mjs`.
// Ripassa le righe che Camo Studio scrive davvero nel suo registro (prese da quello del 2 dicembre 2026) e controlla
// che ne esca quello che è successo: chi legge la webcam, il telefono, la lente, il livello web della scena.
import { creaRegistro, componi, leggiScena, lenteDi, rigaLog } from '../camo.mjs'

let rotti = 0
const vero = (cosa, ok) => { if (!ok) rotti++; console.log(ok ? '  ok  ' : '  NO  ', cosa) }
const riga = (ora, chi, dice) => `[+1261202@${ora}][ERR] [${chi}] ${dice}\r`

console.log('le righe')
vero('una riga col ritorno a capo di Windows si legge', rigaLog(riga('01:41:57', 'SessionObserver', 'x'))?.chi === 'SessionObserver')
vero('il fuso a due cifre non sposta la data', new Date(rigaLog('[+10261202@01:41:57][INF] [X] y').t).getDate() === 2)
vero('una riga che non è del registro si salta', rigaLog('   at System.Net.Sockets.Socket.Connect(EndPoint remoteEP)') === null)

console.log('chi legge la webcam')
const R = creaRegistro()
const onda = () => componi({ registro: R }).onda
R.riga(riga('01:41:19', 'ApplicationMain', 'Process started at: 2026-12-02 00:41:15Z'))
R.riga(riga('01:41:19', 'ApplicationMain', 'App version: Camo Studio 2.10.1.27132'))
vero('acceso, versione 2.10.1, nessuno legge', R.aperto === true && R.versione === '2.10.1' && onda() === null)
R.riga(riga('01:41:24', 'SessionObserver', "Starting new session streaming to 'ffmpeg.exe', PID=27448, Version="))
vero('apre per primo il lettore: non si sa se c’è altri', onda()?.app === null && onda().certo === false)
R.riga(riga('01:41:57', 'SessionObserver', "Connected to different app 'Discord', PID=24780, Version=1.0.9270, ending previous session (ffmpeg.exe) and starting new one"))
R.riga(riga('01:41:57', 'SessionObserver', 'Ending \'ffmpeg.exe\' session after "00:00:33.2329360".'))
R.riga(riga('01:41:57', 'SessionObserver', "Starting new session streaming to 'Discord', PID=24780, Version=1.0.9270"))
vero('il lettore chiude e resta Discord: in onda su Discord, certo', onda()?.app === 'Discord' && onda().certo === true)
const da = onda().da
R.riga(riga('03:10:26', 'SessionObserver', "Connected to different app 'ffmpeg.exe', PID=8624, Version=, ending previous session (Discord) and starting new one"))
R.riga(riga('03:10:26', 'SessionObserver', 'Ending \'Discord\' session after "01:28:28.3035713".'))
R.riga(riga('03:10:26', 'SessionObserver', "Starting new session streaming to 'ffmpeg.exe', PID=8624, Version="))
vero('Discord smette mentre l’occhio guarda: non è più Discord', onda()?.app === null && onda().da > da)
R.riga(riga('03:10:57', 'SessionObserver', 'Ending \'ffmpeg.exe\' session after "00:00:21.3083140".'))
vero('chiude anche il lettore: nessuno', onda() === null)
R.riga(riga('03:11:30', 'SessionObserver', "Starting new session streaming to 'obs64.exe', PID=4242, Version=31.0.0"))
vero('un altro programma: il nome senza .exe', onda()?.app === 'obs64')
R.riga(riga('03:12:00', 'ApplicationMain', 'Application exiting'))
vero('Camo si chiude: chiuso, nessuno legge', R.aperto === false && onda() === null)

console.log('il telefono')
const T = creaRegistro()
const tel = () => componi({ registro: T, preset: { devicesSettings: { A: { CameraID: 'com.apple.avfoundation.avcapturedevice.built-in_video:0::zoom=1.0' } } } }).telefono
T.riga(riga('01:41:19', 'ApplicationMain', 'Process started at: 2026-12-02 00:41:15Z'))
vero('appena acceso non si sa', tel().collegato === null && tel().tipo === 'iphone')
T.riga(riga('01:42:58', 'iOSConnection', 'iOS get_device_list returned 1 devices'))
T.riga(riga('01:42:58', 'iOSConnection', 'Using protocol version 12'))
vero('si collega col cavo', tel().collegato === true && tel().via === 'cavo')
T.riga(riga('01:50:00', 'PhoneDevice', '(iPhone) Got Bye'))
T.riga(riga('01:50:00', 'iOSConnection', '(iPhone - 3) Disconnected, app closed or device unplugged'))
vero('si stacca', tel().collegato === false)
T.riga(riga('01:50:10', 'WirelessConnection', 'Using protocol version 12'))
vero('torna in wifi', tel().collegato === true && tel().via === 'wifi')
vero('il processo che non c’è vale più del registro', componi({ registro: T, processo: false }).aperto === false)

console.log('la lente')
vero('…built-in_video:5 è lo 0,5×', lenteDi('com.apple.avfoundation.avcapturedevice.built-in_video:5::zoom=1.0') === '05')
vero('…built-in_video:0 è l’1,0×, anche col 2×', lenteDi('com.apple.avfoundation.avcapturedevice.built-in_video:0::zoom=2.0') === '10')
vero('una fotocamera sconosciuta vale quello che le hai insegnato', lenteDi('0', { 0: '05' }) === '05' && lenteDi('0') === '10')
vero('senza fotocamera non decide', lenteDi(null) === null)

console.log('la scena')
const scena = leggiScena({ id: 's1', name: 'Tastiera', elements: [
  { type: { web: { _0: { url: 'http://localhost:2350/o/tutto?fps=60' } } }, settings: { isHidden: true, xPosition: 0, yPosition: 0, width: 1, height: 1, opacity: 1 } },
  { type: { web: { _0: { url: 'https://esempio.it/' } } }, settings: { xPosition: 0, yPosition: 0, width: 1, height: 1 } },
  { type: { feed: { _0: { deviceID: 'A', deviceName: 'iPhone', defaultDevice: false, deviceConfiguration: { zoom: 1.5, panX: 0.1, backgroundMode: 'blur', retouch: true } } } }, settings: { xPosition: 0, yPosition: 0, width: 1, height: 1 } },
] })
const preset = { devicesSettings: { A: { CameraID: 'com.apple.avfoundation.avcapturedevice.built-in_video:5::zoom=1.0', MirrorVideo: true, WhiteBalanceTemperature: { v: 3000, e: true }, DesiredResolution: { Width: 1920, Height: 1080 }, DesiredFPS: 60 }, B: { CameraID: '0' } } }
const d = componi({ scena, preset, config: { SelectedProfile: { Name: 'Streaming', Resolution: { Width: 1920, Height: 1080 }, FrameRate: { Value: 60 } }, lastDeviceId: 'B' }, porta: 2350 })
vero('il nostro livello web: trovato, nascosto, a tutto schermo, a 60', d.livello?.pagina === 'tutto' && d.livello.nascosto === true && d.livello.pieno === true && d.livello.fps === 60 && d.livello.quanti === 1)
vero('il telefono è quello della webcam della scena, non l’ultimo usato', d.telefono?.id === 'A' && d.telefono.nome === 'iPhone')
vero('la fotocamera: grandangolo, specchiata, zoom e sfondo della scena, bianco a mano', d.camera.ottica === 0.5 && d.camera.specchio === true && d.camera.zoom === 1.5 && d.camera.sfondo === 'blur' && d.camera.bianco === 3000)
vero('il profilo che va in onda', d.profilo.w === 1920 && d.profilo.fps === 60)
vero('su un’altra porta quel livello non è nostro', componi({ scena, preset, porta: 2357 }).livello === null)

console.log(rotti ? `\n${rotti} controlli non passano` : '\ntutto a posto')
process.exit(rotti ? 1 : 0)
