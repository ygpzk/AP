#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""I tre tasti di gomma del lumacotchi, staccati dalla scocca (1.12.2026).

pzkko: «devo vedere il tasto in rilievo e se lo premo va giù, come un telecomando con i tasti di gomma».
Finché i tasti erano stampati dentro l'immagine della scocca non potevano muoversi: sopra c'era solo un pulsante
invisibile. Questo script li stacca davvero:

  - trova i tre tasti crema sotto lo schermo di `lumacotchi.webp` (l'immagine generata, che resta com'è);
  - li ritaglia uno per uno → `lumacotchi-tasto-a.webp`, `-b`, `-c` (ognuno è il suo, coi suoi graffi);
  - al loro posto, nella scocca, scava la sede: un buco scuro con l'ombra in alto a sinistra, da dove viene la
    luce → `lumacotchi-scocca.webp`;
  - scrive dove stanno, in percentuale → `lumacotchi.tasti.json`.

Nella pagina il tasto è un'immagine sopra la sua sede: a riposo sporge (ha la sua ombra), premuto scende di un
paio di pixel dentro la sede e l'ombra sparisce. Niente aloni e niente cerchi: si vede perché si muove.

Uso:  python scripts/lumacotchi-tasti.py     (dopo aver rigenerato lumacotchi.webp con immagini.py)
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

for flusso in (sys.stdout, sys.stderr):
    try:
        flusso.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

QUI = Path(__file__).resolve().parent.parent / "public" / "art" / "chiocciola"
im = Image.open(QUI / "lumacotchi.webp").convert("RGBA")
a = np.asarray(im).astype(np.int32)
R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
H, W = R.shape

# la gomma crema: chiara, poco satura, più rossa che blu. Si cerca solo sotto lo schermo.
crema = (A > 200) & (R > 190) & (G > 172) & (B > 130) & (np.abs(R - G) < 48) & ((R - B) > 22)
crema[: int(H * 0.74)] = False

# le macchie connesse (un riempimento a macchia d'olio: scipy qui non c'è)
visto = np.zeros_like(crema, dtype=bool)
macchie = []
for y0, x0 in zip(*np.where(crema)):
    if visto[y0, x0]:
        continue
    coda, punti = deque([(y0, x0)]), []
    visto[y0, x0] = True
    while coda:
        y, x = coda.popleft()
        punti.append((y, x))
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and crema[yy, xx] and not visto[yy, xx]:
                visto[yy, xx] = True
                coda.append((yy, xx))
    if len(punti) > 1500:
        macchie.append(np.array(punti))

macchie.sort(key=lambda p: p[:, 1].mean())
if len(macchie) != 3:
    sys.exit(f"mi aspettavo tre tasti, ne ho trovati {len(macchie)}: l'immagine è cambiata, guarda la soglia della crema")

tasti = []
for nome, p in zip("abc", macchie):
    cy, cx = p[:, 0].mean(), p[:, 1].mean()
    # il raggio dall'area sbaglia per difetto (i riflessi scuri non sono «crema»): si prende il bordo più lontano
    r = float(np.percentile(np.hypot(p[:, 0] - cy, p[:, 1] - cx), 99.5))
    tasti.append({"nome": nome, "cx": float(cx), "cy": float(cy), "r": r})
    print(f"  tasto {nome}: centro {cx:.0f},{cy:.0f}  raggio {r:.0f}")

# stesso raggio e stessa altezza per tutti e tre: sono lo stesso stampo
r = float(np.median([t["r"] for t in tasti])) + 2.0
cy = float(np.median([t["cy"] for t in tasti]))
for t in tasti:
    t["r"], t["cy"] = r, cy

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
scocca = np.asarray(im).astype(np.float32).copy()
dati = {"larghezza": W, "altezza": H, "tasti": []}

for t in tasti:
    d = np.hypot(yy - t["cy"], xx - t["cx"])

    # ── il tasto: un cerchio ritagliato col bordo morbido ──
    lato = int(round(r * 2 + 8))
    x0, y0 = int(round(t["cx"] - lato / 2)), int(round(t["cy"] - lato / 2))
    pezzo = np.asarray(im.crop((x0, y0, x0 + lato, y0 + lato))).astype(np.float32).copy()
    dd = d[y0:y0 + lato, x0:x0 + lato]
    pezzo[..., 3] = np.clip((r - dd) / 1.6, 0, 1) * 255
    Image.fromarray(pezzo.astype(np.uint8), "RGBA").save(QUI / f"lumacotchi-tasto-{t['nome']}.webp", "WEBP", quality=94, method=6)

    # ── la sede: dove stava il tasto resta il buco. La luce viene da in alto a sinistra, quindi la parete
    #    in alto a sinistra è in ombra e quella in basso a destra prende un filo di luce. ──
    rs = r + 3.5
    dentro = np.clip((rs - d) / 1.8, 0, 1)
    # da -1 (in alto a sinistra) a +1 (in basso a destra)
    lato_luce = ((xx - t["cx"]) * 0.55 + (yy - t["cy"]) * 0.83) / rs
    fondo = np.clip(0.42 + 0.34 * lato_luce, 0.12, 0.9)          # quanto è chiaro il fondo della sede
    bordo = np.clip((d - (rs - 7)) / 7, 0, 1)                    # la parete, più scura del fondo
    chiaro = fondo * (1 - 0.45 * bordo * (lato_luce < 0.15))
    colore = np.stack([150 * chiaro + 26, 62 * chiaro + 10, 14 * chiaro + 4], axis=-1)
    for k in range(3):
        scocca[..., k] = scocca[..., k] * (1 - dentro) + colore[..., k] * dentro

    dati["tasti"].append({
        "nome": t["nome"],
        "x": round(100 * x0 / W, 3), "y": round(100 * y0 / H, 3),
        "larghezza": round(100 * lato / W, 3), "altezza": round(100 * lato / H, 3),
    })

fuori = Image.fromarray(np.clip(scocca, 0, 255).astype(np.uint8), "RGBA")
fuori.save(QUI / "lumacotchi-scocca.webp", "WEBP", quality=92, method=6)
(QUI / "lumacotchi.tasti.json").write_text(json.dumps(dati, indent=2) + "\n", encoding="utf-8")
print(f"  scocca con le sedi → lumacotchi-scocca.webp ({(QUI / 'lumacotchi-scocca.webp').stat().st_size // 1024} kB)")
print(json.dumps(dati["tasti"]))
