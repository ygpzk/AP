#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""La chiocciola col guscio da colorare (1.12.2026).

pzkko: «anche nel player la lumaca è sbagliata: la voglio del colore della copertina. Analizzi la cover della
canzone o del programma e fai la chiocciola di quel colore, il guscio tutto sfumato».

Per colorare solo il guscio servono due pezzi, ricavati dalla posa «striscia» della mascotte:

  - `lumaca-corpo.webp`   la chiocciola intera, ma col guscio portato a un grigio chiaro che tiene la grana e le
                          ombre della stampa (il contorno nero e la spirale crema restano come sono);
  - `lumaca-guscio.webp`  la sagoma del solo guscio, da usare come maschera.

Nella pagina sopra il corpo si stende la sfumatura dei colori della copertina, ritagliata con la maschera e
moltiplicata sul grigio: il guscio prende quei colori e resta stampato, non verniciato.

Uso:  python scripts/lumaca-guscio.py     (dopo aver rigenerato la mascotte con immagini.py)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

for flusso in (sys.stdout, sys.stderr):
    try:
        flusso.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

QUI = Path(__file__).resolve().parent.parent / "public" / "art" / "chiocciola"
im = Image.open(QUI / "striscia.webp").convert("RGBA")
a = np.asarray(im).astype(np.float32)
R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]

# il guscio è l'unica cosa arancione del disegno
arancio = (A > 128) & (R > 140) & (R - B > 80) & (G > 40) & (G < 170) & (R - G > 30)
# la grana della stampa lascia puntini fuori soglia: un filtro di maggioranza li richiude senza toccare il bordo
sagoma = Image.fromarray((arancio * 255).astype(np.uint8), "L").filter(ImageFilter.MedianFilter(5))
m = np.asarray(sagoma) > 127

# la scia blu dietro al piede non serve sulla barra del brano: si taglia tutto quello che sta a sinistra del guscio
xs = np.where(m.any(axis=0))[0]
ys = np.where((A > 40).any(axis=1))[0]
x0 = max(0, int(xs[0]) - 8)
riquadro = (x0, max(0, int(ys[0]) - 2), im.width, min(im.height, int(ys[-1]) + 3))

# il guscio in grigio chiaro: la luminanza di prima, riportata attorno a un quasi bianco
luce = 0.299 * R + 0.587 * G + 0.114 * B
mezzo = float(np.median(luce[m]))
grigio = np.clip(luce * (228.0 / mezzo), 0, 255)
corpo = a.copy()
for k in range(3):
    corpo[..., k] = np.where(m, grigio, a[..., k])
# i trattini blu della scia che restano sotto il piede: via anche quelli (sono l'unico blu del disegno)
corpo[..., 3] = np.where((B > R + 40) & (B > 110), 0, corpo[..., 3])
Image.fromarray(corpo.astype(np.uint8), "RGBA").crop(riquadro).save(QUI / "lumaca-corpo.webp", "WEBP", quality=92, method=6)

maschera = np.zeros_like(a)
maschera[..., :3] = 255
maschera[..., 3] = np.asarray(sagoma.filter(ImageFilter.GaussianBlur(0.8)))
Image.fromarray(maschera.astype(np.uint8), "RGBA").crop(riquadro).save(QUI / "lumaca-guscio.webp", "WEBP", lossless=True, method=6)

w, h = riquadro[2] - riquadro[0], riquadro[3] - riquadro[1]
(QUI / "lumaca.json").write_text(json.dumps({"larghezza": w, "altezza": h}, indent=2) + "\n", encoding="utf-8")
print(f"  lumaca-corpo.webp e lumaca-guscio.webp  {w}×{h}  (guscio: {int(m.sum())} pixel)")
