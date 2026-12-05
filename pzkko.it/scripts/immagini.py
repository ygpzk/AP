#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Le immagini di pzkko.it, generate su Replicate (rifatto l'1.12.2026).

Rifà il vecchio `tools/pzkko/immagini.mjs`, che non c'è più su questo pc ma è citato in tutti i
`public/art/**/*.webp.json`. Stesso metodo di allora, così l'arte nuova resta uguale a quella già stampata nel sito:

  - si chiede al modello UN FOGLIO solo, con più disegni separati su fondo magenta pieno (#FF00FF);
  - il magenta si toglie con una chiave cromatica, quindi ogni pezzo resta ritagliato, con l'alfa;
  - il foglio si taglia a griglia, ogni cella si rifila sul disegno e si salva in webp;
  - accanto a ogni webp si scrive un `.webp.json` con dentro il prompt intero, come gli altri.

Il foglio unico non è un capriccio: pezzi chiesti insieme escono con la stessa mano, gli stessi inchiostri e la
stessa luce. Chiesti uno per uno, no.

IL TOKEN NON STA QUI E NON VA SCRITTO DA NESSUNA PARTE. Si legge solo da REPLICATE_API_TOKEN:

    REPLICATE_API_TOKEN=... python scripts/immagini.py --prompt scripts/prompts/chiocciola.txt \\
        --out public/art/chiocciola --celle 3x3 --nomi striscia,balla,lavora,parla,gioca,mangia,auto,guscio,dorme

Opzioni utili:
  --misura 2048x2048     una delle misure del modello (le elenca --help)
  --qualita high         low | medium | high | auto
  --celle 3x2            la griglia del foglio; --celle 1x1 per un'immagine sola
  --nomi a,b,c           un nome per cella, in ordine di lettura (riga per riga)
  --intero               non togliere il magenta: il foglio si salva com'è (sfondi, texture, muri)
  --largo 900            il lato lungo massimo di ogni pezzo salvato (0 = non ridurre)
  --margine 12           i pixel di aria lasciati attorno al disegno quando si rifila
  --foglio               salva anche il foglio intero, per guardarlo
  --riprova 3            quante volte riprovare se il modello non risponde
  --riferimento f.webp   un'immagine da far vedere al modello («la stessa mano di questo foglio»)
  --da-foglio f.png      ritaglia un foglio già scaricato, senza rigenerarlo
  --finestra-verde       buca lo schermo disegnato in verde pieno e ne scrive la misura in <nome>.vetro.json
"""
import argparse
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

# la console di Windows è cp1252: senza questo le frecce e gli accenti fanno saltare lo script a metà lavoro
for flusso in (sys.stdout, sys.stderr):
    try:
        flusso.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

API = "https://api.replicate.com/v1"
MODELLO = "openai/gpt-image-2"
MISURE = ['1024x1024', '1536x1024', '1024x1536', '1536x1152', '1152x1536', '2048x2048',
          '2048x1152', '1152x2048', '3840x2160', '2160x3840', '1:1', '3:2', '2:3', '4:3', '3:4', '16:9', '9:16']


def chiave():
    t = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    if not t:
        sys.exit("manca REPLICATE_API_TOKEN nell'ambiente (non si scrive su file, si passa solo al comando)")
    return t


def chiama(percorso, dati=None, metodo="GET"):
    corpo = json.dumps(dati).encode() if dati is not None else None
    req = urllib.request.Request(f"{API}{percorso}", data=corpo, method=metodo)
    req.add_header("Authorization", f"Bearer {chiave()}")
    req.add_header("Content-Type", "application/json")
    # niente dati personali nell'intestazione: un nome generico e basta
    req.add_header("User-Agent", "pzkko-immagini/1.0")
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode())


def genera(prompt, misura, qualita, riprova=3, riferimenti=()):
    """Manda il prompt al modello e aspetta il foglio. Torna (bytes, id della previsione).

    `riferimenti` sono immagini da far vedere al modello («la stessa mano di questo foglio»): servono quando un
    lavoro è troppo grande per un foglio solo e i fogli devono comunque sembrare disegnati insieme.
    """
    ultimo = None
    for giro in range(1, riprova + 1):
        try:
            ingresso = {
                "prompt": prompt,
                "aspect_ratio": misura,
                "quality": qualita,
                "output_format": "png",
                "number_of_images": 1,
                "moderation": "low",
            }
            if riferimenti:
                ingresso["input_images"] = list(riferimenti)
            p = chiama("/predictions", {"version": MODELLO, "input": ingresso}, "POST")
            inizio = time.time()
            while p["status"] in ("starting", "processing"):
                if time.time() - inizio > 900:
                    raise RuntimeError("il modello ci sta mettendo troppo")
                time.sleep(3)
                p = chiama(f"/predictions/{p['id']}")
                print(f"   … {p['status']} ({int(time.time() - inizio)}s)", end="\r", flush=True)
            print(" " * 40, end="\r")
            if p["status"] != "succeeded":
                raise RuntimeError(f"{p['status']}: {p.get('error')}")
            uscita = p["output"]
            url = uscita[0] if isinstance(uscita, list) else uscita
            with urllib.request.urlopen(url, timeout=300) as r:
                return r.read(), p["id"]
        except Exception as e:  # noqa: BLE001
            ultimo = e
            print(f"   giro {giro} andato male: {e}")
            if giro < riprova:
                time.sleep(4 * giro)
    raise RuntimeError(f"non ce l'ho fatta: {ultimo}")


def togli_magenta(im, basso=38, alto=115, pulizia=0.92):
    """La chiave cromatica sul magenta (#FF00FF).

    Il magenta ha rosso e blu alti e verde a zero: `d = min(R,B) - G` è grande solo lì (il bianco, il nero, il
    rosso, l'arancio e il blu danno numeri bassi). Sotto `basso` il pixel resta pieno, sopra `alto` sparisce, in
    mezzo c'è la sfumatura che fa il bordo morbido. Poi si toglie l'alone: sui bordi il magenta tinge di viola il
    disegno, e `pulizia` glielo porta via riportando rosso e blu verso il verde.
    """
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    d = np.minimum(R, B) - G
    alfa = 1.0 - np.clip((d - basso) / float(alto - basso), 0.0, 1.0)

    spill = np.clip(d, 0, None) * pulizia
    vivo = alfa > 0
    R = np.where(vivo, np.clip(R - spill, 0, 255), R)
    B = np.where(vivo, np.clip(B - spill, 0, 255), B)

    fuori = np.dstack([R, G, B, alfa * 255.0]).astype(np.uint8)
    return Image.fromarray(fuori, "RGBA")


def buca_verde(im, basso=40, alto=120, pulizia=0.9):
    """Toglie il verde pieno (#00FF00) e dice dov'era.

    Serve agli oggetti con uno schermo: si fa generare lo schermo in verde piatto, poi lo si buca, e al suo posto
    la pagina ci mette la roba viva. Torna (immagine, finestra in percentuale) oppure (immagine, None) se di verde
    non ce n'è. La misura la scrive in percentuale perché l'immagine poi si ridimensiona.
    """
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    d = G - np.maximum(R, B)
    dentro = d > basso
    if dentro.sum() < 64:
        return im, None

    righe = np.where(dentro.any(axis=1))[0]
    colonne = np.where(dentro.any(axis=0))[0]
    y0, y1, x0, x1 = righe[0], righe[-1] + 1, colonne[0], colonne[-1] + 1

    tolto = np.clip((d - basso) / float(alto - basso), 0.0, 1.0)
    spill = np.clip(d, 0, None) * pulizia
    G2 = np.where(d > 0, np.clip(G - spill, 0, 255), G)
    alfa = a[..., 3] * (1.0 - tolto)
    return (Image.fromarray(np.dstack([R, G2, B, alfa]).astype(np.uint8), "RGBA"),
            {"x": round(100 * x0 / im.width, 3), "y": round(100 * y0 / im.height, 3),
             "larghezza": round(100 * (x1 - x0) / im.width, 3), "altezza": round(100 * (y1 - y0) / im.height, 3)})


def bande(profilo, quante, vuoto=8):
    """Dove tagliare un profilo di alfa per ottenere `quante` fette.

    Si guardano le strisce vuote (nessun pixel acceso) e si taglia in mezzo alle più larghe. Serve perché i disegni
    non cadono mai esattamente nelle celle di una griglia: uno sborda, un altro è più stretto, e una griglia fissa
    taglierebbe via un pezzo. Se le strisce vuote non bastano si torna alla griglia, che è meglio di niente.
    """
    acceso = profilo > vuoto
    if quante <= 1:
        return [(0, len(profilo))]
    buchi, i, n = [], 0, len(profilo)
    while i < n:
        if acceso[i]:
            i += 1
            continue
        j = i
        while j < n and not acceso[j]:
            j += 1
        if i > 0 and j < n:  # i vuoti al bordo non sono separazioni
            buchi.append((i, j))
        i = j
    buchi.sort(key=lambda b: b[1] - b[0], reverse=True)
    tagli = sorted((a + b) // 2 for a, b in buchi[:quante - 1])
    if len(tagli) != quante - 1:
        passo = n / quante
        tagli = [round(passo * (k + 1)) for k in range(quante - 1)]
    bordi = [0, *tagli, n]
    return list(zip(bordi[:-1], bordi[1:]))


def fette(im, colonne, righe):
    """Taglia il foglio in `righe` × `colonne` pezzi, riga per riga, seguendo le bande vuote."""
    alfa = np.asarray(im.split()[-1]).astype(np.int32)
    pezzi = []
    for y0, y1 in bande(alfa.max(axis=1), righe):
        riga = alfa[y0:y1]
        for x0, x1 in bande(riga.max(axis=0), colonne):
            pezzi.append(im.crop((x0, y0, x1, y1)))
    return pezzi


def rifila(im, margine=12):
    """Toglie l'aria attorno al disegno, lasciando `margine` pixel."""
    alfa = np.asarray(im.split()[-1])
    righe = np.where(alfa.max(axis=1) > 8)[0]
    colonne = np.where(alfa.max(axis=0) > 8)[0]
    if righe.size == 0 or colonne.size == 0:
        return None
    y0, y1 = righe[0], righe[-1] + 1
    x0, x1 = colonne[0], colonne[-1] + 1
    y0 = max(0, y0 - margine); x0 = max(0, x0 - margine)
    y1 = min(im.height, y1 + margine); x1 = min(im.width, x1 + margine)
    return im.crop((x0, y0, x1, y1))


def riduci(im, largo):
    if not largo or max(im.size) <= largo:
        return im
    s = largo / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument("--prompt", required=True, help="il file di testo col prompt")
    ap.add_argument("--out", required=True, help="la cartella dove finiscono i webp")
    ap.add_argument("--celle", default="1x1", help="la griglia del foglio, per esempio 3x2")
    ap.add_argument("--nomi", default="", help="un nome per cella, separati da virgola")
    ap.add_argument("--misura", default="2048x2048", choices=MISURE)
    ap.add_argument("--qualita", default="high", choices=["low", "medium", "high", "auto"])
    ap.add_argument("--intero", action="store_true", help="non togliere il magenta")
    ap.add_argument("--largo", type=int, default=900)
    ap.add_argument("--margine", type=int, default=12)
    ap.add_argument("--foglio", action="store_true")
    ap.add_argument("--riprova", type=int, default=3)
    ap.add_argument("--qualita-webp", type=int, default=92)
    ap.add_argument("--da-foglio", default="", help="ritaglia un foglio già scaricato invece di generarne uno nuovo "
                                                   "(per riprovare il ritaglio senza ripagare la generazione)")
    ap.add_argument("--riferimento", action="append", default=[],
                    help="un'immagine da far vedere al modello come riferimento di stile (si può ripetere)")
    ap.add_argument("--finestra-verde", action="store_true",
                    help="buca anche il verde pieno (uno schermo da riempire) e scrive dov'era in <nome>.vetro.json")
    a = ap.parse_args()

    prompt = Path(a.prompt).read_text(encoding="utf-8").strip()
    colonne, righe = (int(x) for x in a.celle.lower().split("x"))
    nomi = [n.strip() for n in a.nomi.split(",") if n.strip()]
    if nomi and len(nomi) != colonne * righe:
        sys.exit(f"servono {colonne * righe} nomi, ne hai dati {len(nomi)}")
    if not nomi:
        nomi = [f"pezzo-{i + 1}" for i in range(colonne * righe)]

    fuori = Path(a.out)
    fuori.mkdir(parents=True, exist_ok=True)

    if a.da_foglio:
        print(f"» ritaglio il foglio già qui: {a.da_foglio}")
        foglio = Image.open(a.da_foglio).convert("RGB")
        pid = "foglio già scaricato"
    else:
        print(f"» {MODELLO}, {a.misura}, qualità {a.qualita}, griglia {colonne}×{righe}")
        riferimenti = []
        for f in a.riferimento:
            tipo = {".png": "png", ".webp": "webp", ".jpg": "jpeg", ".jpeg": "jpeg"}.get(Path(f).suffix.lower(), "png")
            riferimenti.append(f"data:image/{tipo};base64," + base64.b64encode(Path(f).read_bytes()).decode())
        grezzo, pid = genera(prompt, a.misura, a.qualita, a.riprova, riferimenti)
        print(f"» foglio arrivato (previsione {pid})")
        foglio = Image.open(io.BytesIO(grezzo)).convert("RGB")
    if a.foglio and not a.da_foglio:
        # il nome porta i pezzi dentro, così due generazioni nella stessa cartella non si cancellano a vicenda
        f = fuori / f"_foglio-{'-'.join(nomi)[:60]}.png"
        foglio.save(f)
        print(f"  foglio intero → {f}")

    oggi = date.today().isoformat()
    base = (f"Generated with {MODELLO} on Replicate (prediction {pid}, {oggi}, "
            f"quality {a.qualita}, {a.misura}) for pzkko.it")

    if a.intero:
        pezzi = [(nomi[0], foglio.convert("RGBA"), "kept whole, background not removed")]
    else:
        pulito = togli_magenta(foglio)
        pezzi = []
        celle = fette(pulito, colonne, righe)
        for nome, cella in zip(nomi, celle):
            tagliata = rifila(cella, a.margine)
            if tagliata is None:
                print(f"  ⚠ la cella «{nome}» è vuota: il modello non ci ha disegnato niente")
                continue
            pezzi.append((nome, tagliata, f'cut out of the {colonne}x{righe} sheet (cell "{nome}"), '
                                          "magenta background removed with a chroma key"))

    for nome, im, come in pezzi:
        im = riduci(im, a.largo)
        vetro = None
        if a.finestra_verde:
            im, vetro = buca_verde(im)
            come += "; the flat green screen punched out to a transparent window"
        f = fuori / f"{nome}.webp"
        im.save(f, "WEBP", quality=a.qualita_webp, method=6, lossless=False)
        (fuori / f"{nome}.webp.json").write_text(json.dumps({
            "prompt": f"{base}; {come} by scripts/immagini.py.\n\nPrompt:\n{prompt}",
        }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if vetro:
            (fuori / f"{nome}.vetro.json").write_text(json.dumps(vetro, indent=2) + "\n", encoding="utf-8")
            print(f"  finestra: {vetro['larghezza']}% × {vetro['altezza']}% a {vetro['x']}%, {vetro['y']}%")
        elif a.finestra_verde:
            print(f"  ⚠ in «{nome}» non ho trovato nessuno schermo verde")
        print(f"  {nome}.webp  {im.width}×{im.height}  {f.stat().st_size // 1024} kB")

    print("» fatto")


if __name__ == "__main__":
    main()
