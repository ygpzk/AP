#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Diretta OS: la bandiera «Tecnologia», disegnata nello stile di pzkko.it.

Non è una bandiera di uno stato: è quella nostra, per la diretta. Sta nel catalogo insieme alle altre
(pubblico/bandiere.js la aggiunge in cima al gruppo «altre»). Il pezzo la tratta come tutte le altre:
stoffa, pieghe, scotch e luce della stanza. Qui ci sono solo il disegno e la miniatura per la regia.

    python strumenti/bandiera-tecnologia.py

Scrive:
    pubblico/bandiere/disegno/tecnologia.png   1500 × 1000, i colori di pzkko.it
    pubblico/bandiere/mini/tecnologia.webp      132 × 88, per il catalogo della regia

Se un giorno la foto di stoffa la genera Replicate (strumenti/bandiere.py), il pezzo usa quella al posto
del disegno: non cambia niente qui.
"""
from pathlib import Path

from PIL import Image, ImageDraw

RADICE = Path(__file__).resolve().parent.parent
DISEGNO = RADICE / "pubblico" / "bandiere" / "disegno"
MINI = RADICE / "pubblico" / "bandiere" / "mini"

W, H = 1500, 1000
NERO = (11, 9, 14)
LIME = (204, 255, 0)
VIOLA = (157, 0, 255)
VIOLA_SCURO = (64, 20, 92)
GRIGLIA = (23, 16, 31)
GRIGLIA_FORTE = (34, 22, 46)
BIANCO = (246, 244, 248)

# un carattere a pixel 5 × 7: le lettere che servono a «PZK» e «TECNOLOGIA»
GLIFI = {
    "P": ("11110", "10001", "10001", "11110", "10000", "10000", "10000"),
    "Z": ("11111", "00001", "00010", "00100", "01000", "10000", "11111"),
    "K": ("10001", "10010", "10100", "11000", "10100", "10010", "10001"),
    "T": ("11111", "00100", "00100", "00100", "00100", "00100", "00100"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "C": ("01111", "10000", "10000", "10000", "10000", "10000", "01111"),
    "N": ("10001", "11001", "10101", "10011", "10001", "10001", "10001"),
    "O": ("01110", "10001", "10001", "10001", "10001", "10001", "01110"),
    "L": ("10000", "10000", "10000", "10000", "10000", "10000", "11111"),
    "G": ("01111", "10000", "10000", "10111", "10001", "10001", "01110"),
    "I": ("11111", "00100", "00100", "00100", "00100", "00100", "11111"),
    "A": ("01110", "10001", "10001", "11111", "10001", "10001", "10001"),
}


def testo_a_pixel(d, testo, x, y, blocco, colore, ombra=None, passo=1):
    """Scrive una riga di lettere a pixel. `ombra` è (colore, dx, dy), disegnata prima."""
    larga = len(testo) * (5 * blocco + passo * blocco) - passo * blocco
    if ombra:
        c, dx, dy = ombra
        testo_a_pixel(d, testo, x + dx, y + dy, blocco, c, None, passo)
    for n, ch in enumerate(testo):
        glifo = GLIFI[ch]
        for riga, bit in enumerate(glifo):
            for col, acceso in enumerate(bit):
                if acceso == "1":
                    x0 = x + n * (5 * blocco + passo * blocco) + col * blocco
                    y0 = y + riga * blocco
                    d.rectangle([x0, y0, x0 + blocco - 1, y0 + blocco - 1], fill=colore)
    return larga


def traccia(d, punti, colore, spessore=10, pad=0):
    """Una pista da circuito stampato: segmenti a squadri e, in fondo, un pad quadrato."""
    d.line(punti, fill=colore, width=spessore, joint="curve")
    for x, y in punti[1:-1]:
        r = spessore + 2
        d.rectangle([x - r, y - r, x + r, y + r], fill=colore)
    if pad:
        x, y = punti[-1]
        d.rectangle([x - pad, y - pad, x + pad, y + pad], fill=colore)


def disegna():
    im = Image.new("RGBA", (W, H), NERO)
    d = ImageDraw.Draw(im)

    # il fondo: dal nero in alto al prugna in basso, con la griglia dei circuiti
    for y in range(H):
        k = y / (H - 1)
        c = tuple(round(a + (b - a) * k) for a, b in zip(NERO, (28, 13, 40)))
        d.line([(0, y), (W, y)], fill=c)
    for x in range(0, W, 30):
        d.line([(x, 0), (x, H)], fill=GRIGLIA, width=2)
    for y in range(0, H, 30):
        d.line([(0, y), (W, y)], fill=GRIGLIA, width=2)
    for x in range(0, W, 150):
        d.line([(x, 0), (x, H)], fill=GRIGLIA_FORTE, width=4)
    for y in range(0, H, 150):
        d.line([(0, y), (W, y)], fill=GRIGLIA_FORTE, width=4)

    # le piste attorno al processore: qualche traccia accesa, le altre appena leggibili
    tracce = [
        ([(560, 350), (470, 350), (470, 290), (330, 290), (330, 230), (180, 230), (180, 140)], VIOLA_SCURO, 0),
        ([(560, 410), (390, 410), (390, 480), (250, 480), (250, 620), (120, 620)], VIOLA_SCURO, 26),
        ([(560, 470), (470, 470), (470, 560), (320, 560), (320, 700), (170, 700)], VIOLA_SCURO, 0),
        ([(940, 350), (1030, 350), (1030, 290), (1170, 290), (1170, 230), (1320, 230), (1320, 140)], VIOLA_SCURO, 0),
        ([(940, 410), (1110, 410), (1110, 480), (1250, 480), (1250, 620), (1380, 620)], VIOLA_SCURO, 26),
        ([(940, 470), (1030, 470), (1030, 560), (1180, 560), (1180, 700), (1330, 700)], VIOLA_SCURO, 0),
        ([(750, 230), (750, 160), (640, 160), (640, 80)], VIOLA_SCURO, 0),
        ([(690, 230), (690, 120), (820, 120), (820, 60)], VIOLA_SCURO, 18),
        ([(810, 230), (810, 120), (900, 120), (900, 60)], VIOLA_SCURO, 0),
    ]
    for punti, colore, pad in tracce:
        traccia(d, punti, colore, 10, pad)
    # tre piste accese, così la bandiera ha un segno anche da lontano
    traccia(d, [(560, 380), (440, 380), (440, 320), (300, 320), (300, 250), (180, 250), (180, 170)], LIME, 12, 15)
    traccia(d, [(940, 380), (1060, 380), (1060, 320), (1200, 320), (1200, 250), (1320, 250), (1320, 170)], VIOLA, 12, 15)
    traccia(d, [(750, 230), (750, 150), (620, 150), (620, 70)], LIME, 12, 15)

    # i pad e le vie: quadratini pieni, tutti sullo stesso passo
    for x, y, c in [(180, 140, VIOLA), (1320, 140, LIME), (120, 620, LIME), (1380, 620, VIOLA),
                    (180, 170, LIME), (1320, 170, VIOLA), (620, 70, LIME), (820, 60, VIOLA),
                    (900, 60, VIOLA), (470, 290, VIOLA), (1030, 290, VIOLA)]:
        d.rectangle([x - 19, y - 19, x + 19, y + 19], fill=c)
    for x, y in [(410, 480), (590, 480), (910, 480), (1090, 480), (330, 290), (1170, 290)]:
        d.rectangle([x - 8, y - 8, x + 8, y + 8], fill=LIME)

    # il processore: pin, corpo, die e il marchio
    for i in range(8):
        x = 600 + i * 42
        y = 570 + i * 42
        d.rectangle([x - 9, 176, x + 9, 212], fill=LIME)
        d.rectangle([x - 9, 548, x + 9, 584], fill=LIME)
        d.rectangle([546, y - 9, 582, y + 9], fill=LIME)
        d.rectangle([918, y - 9, 954, y + 9], fill=LIME)
    d.rectangle([580, 210, 920, 550], fill=(27, 11, 38, 255))
    d.rectangle([580, 210, 920, 550], outline=LIME, width=10)
    d.rectangle([596, 226, 904, 534], outline=VIOLA, width=5)
    d.rectangle([640, 270, 860, 490], fill=(5, 3, 10, 255))
    d.rectangle([640, 270, 860, 490], outline=VIOLA, width=6)
    for x, y in [(600, 228), (900, 228), (600, 532), (900, 532)]:
        d.rectangle([x - 9, y - 9, x + 9, y + 9], fill=VIOLA)
    # il marchio sul die, in grande
    testo_a_pixel(d, "PZK", 648, 316, 12, LIME, (VIOLA, 6, 6), passo=1)
    # quattro piedini angolari del die
    for x in (652, 848):
        for y in (282, 478):
            d.rectangle([x - 4, y - 4, x + 4, y + 4], fill=LIME)

    # le due strisce della bandiera: lime in alto, viola in basso
    d.rectangle([0, 0, W, 34], fill=LIME)
    d.rectangle([0, 42, W, 50], fill=VIOLA)
    d.rectangle([0, H - 50, W, H - 42], fill=VIOLA)
    d.rectangle([0, H - 34, W, H], fill=LIME)

    # la parola: grande, a pixel, con l'ombra viola fuori registro (stampa, non schermo)
    testo_a_pixel(d, "TECNOLOGIA", 160, 690, 20, LIME, (VIOLA, 12, 12), passo=1)
    # una riga di punti sotto, come i contatti di una scheda
    for x in range(200, 1300, 36):
        d.rectangle([x, 860, x + 14, 874], fill=VIOLA_SCURO)
    for x in (200, 520, 860, 1180):
        d.rectangle([x, 860, x + 14, 874], fill=LIME)

    # qualche pixel di luce agli angoli, per non lasciare il fondo vuoto
    for x, y, c in [(90, 90, LIME), (1410, 90, VIOLA), (90, 910, VIOLA), (1410, 910, LIME),
                    (240, 120, VIOLA), (1260, 120, LIME), (240, 880, LIME), (1260, 880, VIOLA)]:
        d.rectangle([x - 6, y - 6, x + 6, y + 6], fill=c)
    return im


def main():
    DISEGNO.mkdir(parents=True, exist_ok=True)
    MINI.mkdir(parents=True, exist_ok=True)
    im = disegna()
    disegno = DISEGNO / "tecnologia.png"
    im.convert("RGB").save(disegno, optimize=True)
    piccola = im.convert("RGB").copy()
    piccola.thumbnail((132, 132), Image.LANCZOS)
    piccola.save(MINI / "tecnologia.webp", "WEBP", quality=84, method=6)
    print(f"tecnologia: {disegno.relative_to(RADICE)} {im.size[0]} × {im.size[1]}, miniatura {piccola.size[0]} × {piccola.size[1]}")


if __name__ == "__main__":
    main()
