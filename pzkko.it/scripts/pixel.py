#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Le animazioni a pixel della chiocciola, a 10 fotogrammi al secondo (1.12.2026).

pzkko: «la farei animata in pixel a 10fps in loop, per canzoni, app, dorme, mangia, in auto, parla».

I fogli li disegna il modello (scripts/prompts/pixel-*.txt, generati con immagini.py): dodici tessere bianche su
fondo magenta, quattro colonne per tre righe, ogni riga un'animazione in quattro tempi. Questo script li porta sullo
schermo del lumacotchi:

  1. trova le tessere (le bande di magenta le separano);
  2. misura quanto è grosso un pixel disegnato dal modello (tessera per tessera) e porta il disegno sullo schermo
     in modo che ogni pixel del modello valga due punti: stessa grandezza in tutti i fotogrammi, tratti interi;
  3. allinea i quattro tempi di una riga sul guscio, che è la parte che non si muove;
  4. monta la sequenza a 10 scatti al secondo (SEQUENZE qui sotto: quale tempo, spostato di quanto, a ogni scatto)
     su uno schermo di LARGO × ALTO pixel logici;
  5. scrive un'immagine per scena in public/art/chiocciola/pixel/ e il foglio pixel.css che le fa andare: una
     griglia di scatti letta con steps(), quindi 10 fps esatti e nessun ciclo in JavaScript.

Uso:  python scripts/pixel.py            (rifà tutto dai fogli in scripts/sorgenti/)
      python scripts/pixel.py --vedi f   (scrive anche un foglio di controllo ingrandito in f)
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

for flusso in (sys.stdout, sys.stderr):
    try:
        flusso.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

RADICE = Path(__file__).resolve().parent.parent
SORGENTI = RADICE / "scripts" / "sorgenti"
FUORI = RADICE / "public" / "art" / "chiocciola" / "pixel"

# lo schermo del lumacotchi, in punti: nella pagina un punto è un px, e 138 × 102 riempie il vetro.
# Un pixel disegnato dal modello vale PASSO_SCHERMO punti, quindi a schermo i pixel della chiocciola sono quadretti
# da 2 px, grossi e leggibili.
LARGO, ALTO = 138, 102
PASSO_SCHERMO = 2
TERRA = 95                      # la riga su cui poggia la chiocciola
INCHIOSTRO = (35, 43, 26, 242)  # il nero-verde dei cristalli liquidi

FOGLI = [
    ("pixel-a", ["striscia", "balla", "dorme"]),
    ("pixel-b", ["lavora", "parla", "gioca"]),
    ("pixel-c", ["mangia", "auto", "guscio"]),
]


# ── 1. le tessere ─────────────────────────────────────────────────────────────────────────────────────────────────
def bande(pieno, quante):
    """Gli intervalli dove `pieno` è vero, tenendo i `quante` più lunghi (le tessere), in ordine."""
    tratti, i, n = [], 0, len(pieno)
    while i < n:
        if not pieno[i]:
            i += 1
            continue
        j = i
        while j < n and pieno[j]:
            j += 1
        tratti.append((i, j))
        i = j
    tratti.sort(key=lambda t: t[1] - t[0], reverse=True)
    if len(tratti) < quante:
        raise SystemExit(f"cercavo {quante} tessere in fila, ne vedo {len(tratti)}: il foglio non è una griglia pulita")
    return sorted(tratti[:quante])


def tessere(foglio, colonne=4, righe=3):
    a = np.asarray(foglio.convert("RGB")).astype(np.int32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    carta = (np.minimum(R, B) - G) < 70          # tutto quello che non è magenta
    grigio = np.asarray(foglio.convert("L")).astype(np.float32)
    fuori = []
    for y0, y1 in bande(carta.mean(axis=1) > 0.45, righe):
        riga = []
        for x0, x1 in bande(carta[y0:y1].mean(axis=0) > 0.6, colonne):
            m = 5  # il bordo della tessera è sfumato dal modello: si lascia fuori
            riga.append(grigio[y0 + m:y1 - m, x0 + m:x1 - m])
        fuori.append(riga)
    return fuori


# ── 2. la griglia dei pixel ───────────────────────────────────────────────────────────────────────────────────────
def bordi(tessera):
    """Quanto bordo c'è lungo ogni colonna e ogni riga: i pixel del modello cambiano colore proprio lì."""
    g = tessera / 255.0
    bx = np.concatenate(([0], np.abs(np.diff(g, axis=1)).sum(axis=0)))   # bx[x]: fra la colonna x-1 e la x
    by = np.concatenate(([0], np.abs(np.diff(g, axis=0)).sum(axis=1)))
    return bx, by


def pettine(b, p):
    """Per un passo `p`, la fase migliore e quanto bene il pettine di linee cade sui bordi (1 = a caso)."""
    n = len(b)
    media = b.mean() + 1e-9
    meglio = (-1.0, 0.0)
    for fase in np.arange(0, p, 0.1):
        x = np.arange(fase, n - 1, p)
        i = np.floor(x).astype(int)
        t = x - i
        v = (b[i] * (1 - t) + b[np.minimum(i + 1, n - 1)] * t).mean() / media
        if v > meglio[0]:
            meglio = (v, fase)
    return meglio


def passo_dai_tratti(tessere_):
    """Il passo a occhio, dalle lunghezze dei tratti d'inchiostro: una linea di un pixel misura p − s, una di due
    2p − s (s è lo sfumato del bordo), quindi la differenza fra i due mucchi è proprio p."""
    lunghezze = []
    for t in tessere_:
        scuro = t < 128
        for linee in (scuro, scuro.T):
            for riga in linee:
                if not riga.any():
                    continue
                d = np.diff(np.concatenate(([0], riga.astype(np.int8), [0])))
                lunghezze.extend((np.where(d == -1)[0] - np.where(d == 1)[0]).tolist())
    l = np.array([n for n in lunghezze if 3 <= n <= 40])
    m = int(np.argmax(np.bincount(l)))
    uno = l[(l >= m - 1) & (l <= m + 1)].mean()
    due = l[(l >= 2 * m - 2) & (l <= 2 * m + 4)].mean()
    return float(due - uno)


def passo_del_foglio(tessere_):
    """Il passo dei pixel, uno solo per tutto il foglio e uguale in largo e in alto (i pixel sono quadrati).

    Prima lo stimavo tessera per tessera, e poi asse per asse: sbagliava dove c'è poco inchiostro e in verticale,
    dove le righe di terra, lunghissime, pesano più di tutto il resto (gusci schiacciati). Adesso si parte dalla
    stima a occhio e la si rifinisce col pettine su tutte le tessere e tutti e due gli assi insieme; i profili si
    schiacciano con la radice, così una riga lunga non comanda da sola.
    """
    p0 = passo_dai_tratti(tessere_)
    profili = [np.sqrt(b) for t in tessere_ for b in bordi(t)]
    passi = np.arange(p0 * 0.94, p0 * 1.06, 0.005)
    voti = [np.mean([pettine(b, q)[0] for b in profili]) for q in passi]
    return float(passi[int(np.argmax(voti))])


def leggi_tessera(tessera, passo):
    """Da una tessera (grigi) al suo disegno sullo schermo (True = inchiostro).

    Il modello disegna «a pixel», ma non su una griglia vera: i cornini inclinati e gli occhi girati stanno a
    cavallo delle caselle, e rileggerli casella per casella perdeva i tratti (gusci bucati, cornini spezzati).
    Quindi il disegno si porta sullo schermo com'è, rimpicciolito in modo che un pixel del modello valga PASSO_SCHERMO
    punti: i tratti restano interi e la chiocciola ha la stessa grandezza in ogni tessera, anche in quelle che il
    modello ha disegnato un filo più piccole (il passo è il loro).
    """
    k = PASSO_SCHERMO / passo
    w, h = max(1, round(tessera.shape[1] * k)), max(1, round(tessera.shape[0] * k))
    piccolo = Image.fromarray(tessera.astype(np.uint8), "L").resize((w, h), Image.BOX)
    return np.asarray(piccolo) < 140


# ── 3. i quattro tempi messi d'accordo ────────────────────────────────────────────────────────────────────────────
def su_tela(f, alto, largo):
    t = np.zeros((alto, largo), dtype=bool)
    t[: f.shape[0], : f.shape[1]] = f[:alto, :largo]
    return t


def sposta(f, dy, dx):
    fuori = np.zeros_like(f)
    H, W = f.shape
    ya, yb = max(0, dy), min(H, H + dy)
    xa, xb = max(0, dx), min(W, W + dx)
    fuori[ya:yb, xa:xb] = f[ya - dy:yb - dy, xa - dx:xb - dx]
    return fuori


def allinea(tempi, raggio=20):
    """Sposta ogni tempo perché combaci il più possibile col primo: il guscio è la massa più grossa e ferma."""
    alto = max(t.shape[0] for t in tempi) + 2 * raggio
    largo = max(t.shape[1] for t in tempi) + 2 * raggio
    tele = [sposta(su_tela(t, alto, largo), raggio, raggio) for t in tempi]
    fuori = [tele[0]]
    for t in tele[1:]:
        meglio = (-1, 0, 0)
        for dy in range(-raggio, raggio + 1):
            for dx in range(-raggio, raggio + 1):
                n = int((sposta(t, dy, dx) & tele[0]).sum())
                if n > meglio[0]:
                    meglio = (n, dy, dx)
        fuori.append(sposta(t, meglio[1], meglio[2]))
    return fuori


def rifila(tempi):
    tutto = np.any(np.stack(tempi), axis=0)
    ys, xs = np.where(tutto.any(axis=1))[0], np.where(tutto.any(axis=0))[0]
    return [t[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] for t in tempi]


# ── 4. le sequenze: uno scatto ogni decimo di secondo ─────────────────────────────────────────────────────────────
# Ogni scatto è (tempo, dx, dy, specchiato). `x` è dove sta il bordo sinistro dello sprite sullo schermo.
def al_centro(w):
    return (LARGO - w) // 2


def seq_striscia(w, h):
    """Avanti e indietro sullo schermo, senza mai uscirne: un punto a scatto, e ai bordi si gira."""
    sx, dx_ = 2, max(4, LARGO - w - 2)
    passi, n = [], 0
    giro = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]
    for x in range(sx, dx_ + 1):
        passi.append((giro[n % 12], x, 0, False)); n += 1
    passi += [(0, dx_, 0, False)] * 5
    for x in range(dx_, sx - 1, -1):
        passi.append((giro[n % 12], x, 0, True)); n += 1
    passi += [(0, sx, 0, True)] * 5
    # la griglia degli scatti vuole un numero comodo: si allunga l'ultima sosta fino al multiplo di 8
    while len(passi) % 8:
        passi.append((0, sx, 0, True))
    return passi


def fermo(ordine, w, salti=None):
    x = al_centro(w)
    salti = salti or [0] * len(ordine)
    return [(f, x, dy, False) for f, dy in zip(ordine, salti)]


SEQUENZE = {
    "striscia": seq_striscia,
    # a tempo: il modello ha già disegnato il molleggio nei tempi 2 e 4; qui c'è solo il colpetto in più
    "balla": lambda w, h: fermo([0, 0, 1, 1, 2, 2, 3, 3] * 2, w, [0, 1, 0, -1, 0, 1, 0, -1] * 2),
    "dorme": lambda w, h: fermo([0] * 10 + [1] * 10 + [2] * 10 + [3] * 10, w),
    "lavora": lambda w, h: fermo([0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3], w),
    "parla": lambda w, h: fermo([0] * 4 + [1] * 3 + [2] * 3 + [3] * 3 + [2] * 2 + [3] * 3 + [0] * 2, w),
    "gioca": lambda w, h: fermo([0, 0, 1, 1, 2, 2, 3, 3] * 2, w, [0, 0, -1, 0, 0, 0, -1, 0] * 2),
    "mangia": lambda w, h: fermo([0] * 4 + [1] * 3 + [2] * 3 + [3] * 2 + [2] * 2 + [3] * 2 + [2] * 2 + [3] * 2, w),
    "auto": lambda w, h: fermo([0, 0, 1, 1, 2, 2, 3, 3] * 2, w, [0, 1, 0, -1, 0, 1, 0, -1] * 2),
    # quasi sempre ferma; ogni tanto trema
    "guscio": lambda w, h: fermo([0] * 14 + [1, 1, 2, 3, 3, 2, 1, 1, 2, 3, 3, 2] + [0] * 14, w),
}


def componi(tempi, passi):
    scatti = []
    h, w = tempi[0].shape
    for f, x, dy, specchio in passi:
        tela = np.zeros((ALTO, LARGO), dtype=bool)
        sprite = tempi[f][:, ::-1] if specchio else tempi[f]
        y = TERRA - h + dy
        ya, yb = max(0, y), min(ALTO, y + h)
        xa, xb = max(0, x), min(LARGO, x + w)
        if ya < yb and xa < xb:
            tela[ya:yb, xa:xb] = sprite[ya - y:yb - y, xa - x:xb - x]
        scatti.append(tela)
    return scatti


def griglia_di(n):
    """Colonne × righe della striscia: le immagini troppo larghe i telefoni le rimpiccioliscono da soli."""
    for c in range(min(n, 40), 0, -1):
        if n % c == 0:
            return c, n // c
    return n, 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vedi", default="", help="scrive qui un foglio di controllo ingrandito")
    a = ap.parse_args()
    FUORI.mkdir(parents=True, exist_ok=True)

    regole, elenco, controllo = [], {}, []
    for nome_foglio, scene in FOGLI:
        f = next((p for p in (SORGENTI / f"{nome_foglio}.png", SORGENTI / f"_foglio-{nome_foglio}.png") if p.exists()), None)
        if not f:
            print(f"  (manca il foglio {nome_foglio}: salto {', '.join(scene)})")
            continue
        griglia = tessere(Image.open(f))
        # Il passo si stima per tutto il foglio e poi tessera per tessera: il modello ogni tanto disegna una
        # tessera con i pixel un filo più piccoli, e letta col passo delle altre perde i tratti sottili (gusci
        # bucati). Se la stima di una tessera è strampalata (poco inchiostro) si torna a quella del foglio.
        px = passo_del_foglio([t for riga in griglia for t in riga])
        passi_riga = []
        for scena, riga in zip(scene, griglia):
            suoi = []
            for t in riga:
                try:
                    q = passo_del_foglio([t])
                except Exception:  # noqa: BLE001
                    q = px
                suoi.append(q if abs(q - px) / px < 0.2 else px)
            passi_riga.append(suoi)
            tempi = rifila(allinea([leggi_tessera(t, q) for t, q in zip(riga, suoi)]))
            h, w = tempi[0].shape
            passi = SEQUENZE[scena](w, h)
            scatti = componi(tempi, passi)
            c, r = griglia_di(len(scatti))
            im = np.zeros((r * ALTO, c * LARGO, 4), dtype=np.uint8)
            for k, s in enumerate(scatti):
                y, x = (k // c) * ALTO, (k % c) * LARGO
                im[y:y + ALTO, x:x + LARGO][s] = INCHIOSTRO
            Image.fromarray(im, "RGBA").save(FUORI / f"{scena}.png", optimize=True)
            peso = (FUORI / f"{scena}.png").stat().st_size
            elenco[scena] = {"scatti": len(scatti), "colonne": c, "righe": r, "sprite": [w, h]}
            anim = f"st-px-x {c / 10:g}s steps({c}, jump-none) infinite"
            if r > 1:
                anim += f", st-px-y {c * r / 10:g}s steps({r}, jump-none) infinite"
            regole.append(f'.st-pixel[data-scena="{scena}"] {{ background-image: url({scena}.png); '
                          f"background-size: {c * 100}% {r * 100}%; animation: {anim}; }}")
            print(f"  {scena:9s} sprite {w}×{h}  {len(scatti):3d} scatti ({len(scatti) / 10:g}s)  griglia {c}×{r}  {peso} byte")
            controllo.append((scena, tempi))
        print(f"  [{nome_foglio}: un pixel del modello = {px:.2f} px del foglio; tessera per tessera: "
              + " | ".join(" ".join(f"{q:.2f}" for q in suoi) for suoi in passi_riga) + "]")

    css = [
        "/* Le animazioni a pixel della chiocciola. GENERATO da scripts/pixel.py: non si ritocca a mano, si rilancia lo script.",
        f"   Lo schermo è di {LARGO} × {ALTO} punti; --st-px dice quanti px vale un punto (1 sul lumacotchi).",
        "   Ogni immagine è una griglia di scatti: steps() la fa scorrere uno scatto ogni decimo di secondo, 10 fps esatti. */",
        f".st-pixel {{ display: block; width: calc({LARGO}px * var(--st-px, 1)); height: calc({ALTO}px * var(--st-px, 1)); "
        "background-repeat: no-repeat; background-position: 0 0; image-rendering: pixelated; }",
        *regole,
        "@keyframes st-px-x { from { background-position-x: 0%; } to { background-position-x: 100%; } }",
        "@keyframes st-px-y { from { background-position-y: 0%; } to { background-position-y: 100%; } }",
        "@media (prefers-reduced-motion: reduce) { .st-pixel { animation: none !important; } }",
        "",
    ]
    (FUORI / "pixel.css").write_text("\n".join(css), encoding="utf-8")
    (FUORI / "pixel.json").write_text(json.dumps({"largo": LARGO, "alto": ALTO, "scene": elenco}, indent=2) + "\n", encoding="utf-8")

    # l'altoparlante barrato: l'icona del cicalino spento, nell'angolo del vetro (9 × 7 pixel, ognuno da due punti)
    muto = ["...X.....", "..XX.....", "XXXX.X.X.", "XXXX..X..", "XXXX.X.X.", "..XX.....", "...X....."]
    icona = np.zeros((len(muto) * PASSO_SCHERMO, len(muto[0]) * PASSO_SCHERMO, 4), dtype=np.uint8)
    for y, riga in enumerate(muto):
        for x, c in enumerate(riga):
            if c == "X":
                icona[y * PASSO_SCHERMO:(y + 1) * PASSO_SCHERMO, x * PASSO_SCHERMO:(x + 1) * PASSO_SCHERMO] = INCHIOSTRO
    Image.fromarray(icona, "RGBA").save(FUORI / "muto.png", optimize=True)

    if a.vedi and controllo:
        z = 3
        hmax = max(t[0].shape[0] for _, t in controllo)
        wmax = max(t[0].shape[1] for _, t in controllo)
        foglio = Image.new("RGB", (4 * (wmax + 4) * z, len(controllo) * (hmax + 4) * z), (185, 197, 152))
        for r, (_, tempi) in enumerate(controllo):
            for c, t in enumerate(tempi):
                pezzo = Image.fromarray((~t * 255).astype(np.uint8), "L").resize((t.shape[1] * z, t.shape[0] * z), Image.NEAREST)
                maschera = Image.fromarray((t * 255).astype(np.uint8), "L").resize(pezzo.size, Image.NEAREST)
                foglio.paste((35, 43, 26), (c * (wmax + 4) * z + 2 * z, r * (hmax + 4) * z + 2 * z), maschera)
        foglio.save(a.vedi)
        print(f"  foglio di controllo → {a.vedi}")
    print("» fatto")


if __name__ == "__main__":
    main()
