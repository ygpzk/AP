#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Diretta OS: tutte le bandiere del mondo, vere, di stoffa (2.12.2026).

Il pezzo «bandiera» (pubblico/bandiera.js) appende al muro una bandiera del catalogo. Le bandiere sono di due tipi,
tutte e due in pubblico/bandiere/:

  disegno/<id>.png   il disegno vero, con le proporzioni ufficiali: quello di Wikipedia (dominio pubblico), preso da
                     flagcdn.com. Per le quattro che non sono stati (pace, arcobaleno, pirati, scacchi) è il disegno
                     del catalogo di prima (copie/bandiere-prima-foto-2026-12-02.js), già salvato qui.
  stoffa/<id>.webp   la foto di una bandiera vera, di stoffa: la fa Replicate partendo dal disegno («trasforma questo
                     disegno nella foto della stessa bandiera»), così stemmi, stelle e scritte restano quelli giusti.
                     Accanto, <id>.webp.json col prompt, il modello, la previsione e quanto somiglia al disegno.

Il pezzo usa la foto se c'è, se no il disegno con la stoffa fatta da lui. Una foto si tiene solo se somiglia al
disegno (si confrontano i colori, sfocati, dopo averla allineata): quelle che non somigliano si rifanno, e se dopo i
tentativi non va ancora la bandiera resta col suo disegno. Mai una bandiera sbagliata in onda.

IL TOKEN NON STA QUI E NON VA SCRITTO DA NESSUNA PARTE. Si legge solo da REPLICATE_API_TOKEN:

    python strumenti/bandiere.py scarica              i disegni, il catalogo, le miniature (niente token, gratis)
    REPLICATE_API_TOKEN=... python strumenti/bandiere.py prova
                                                      sei bandiere difficili con quattro modelli, per scegliere
                                                      (24 immagini, meno di un dollaro): cache/bandiere/prova.png
    REPLICATE_API_TOKEN=... python strumenti/bandiere.py genera --modello qwen/qwen-image-edit-plus
                                                      tutte quelle che non hanno ancora la foto
    python strumenti/bandiere.py fogli                i fogli per guardarle: disegno e foto una accanto all'altra

Opzioni di «genera»: --solo br,mx (solo queste), --rifai (anche quelle che la foto ce l'hanno), --tentativi 3,
--paralleli 6, --massimo 12 (dollari: oltre non chiede più niente), --soglia 9 (ΔE medio massimo fra la foto e il
disegno), --dettaglio 22 (il pezzetto peggiore) e --perso 0.4 (quanto disegno può sparire). «scarta br,mx» toglie quelle foto: la bandiera torna al disegno.
Le immagini che arrivano restano in cache/bandiere/grezze/: «controlla» le rivaluta senza pagare di nuovo.
"""
import argparse
import base64
import io
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

for flusso in (sys.stdout, sys.stderr):
    try:
        flusso.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass

RADICE = Path(__file__).resolve().parent.parent
PUB = RADICE / "pubblico" / "bandiere"
DISEGNO, STOFFA, MINI = PUB / "disegno", PUB / "stoffa", PUB / "mini"
CATALOGO = PUB / "catalogo.js"
CACHE = RADICE / "cache" / "bandiere"
GREZZE = CACHE / "grezze"
API = os.environ.get("BANDIERE_API", "https://api.replicate.com/v1")  # (un altro indirizzo solo per provare lo script con un Replicate finto)
FONTE = "https://flagcdn.com/w1280/{}.png"
AGENTE = "direttaos-bandiere/1.0"  # (niente dati personali nelle intestazioni: un nome generico e basta)
LARGA = 1440  # la foto salvata: il pezzo la disegna larga al massimo 900 × 1,6 pixel

# ── le bandiere: i 193 stati dell'ONU, i due osservatori (Vaticano, Palestina), Kosovo e Taiwan; poi le altre ──
GRUPPI = [("europa", "europa"), ("asia", "asia"), ("africa", "africa"), ("americhe", "americhe"), ("oceania", "oceania"), ("altre", "altre")]
STATI = {
    "europa": "al=Albania ad=Andorra at=Austria by=Bielorussia be=Belgio ba=Bosnia ed Erzegovina bg=Bulgaria hr=Croazia cz=Cechia "
              "dk=Danimarca ee=Estonia fi=Finlandia fr=Francia de=Germania gr=Grecia hu=Ungheria is=Islanda ie=Irlanda it=Italia "
              "lv=Lettonia li=Liechtenstein lt=Lituania lu=Lussemburgo mt=Malta md=Moldavia mc=Principato di Monaco me=Montenegro "
              "nl=Paesi Bassi mk=Macedonia del Nord no=Norvegia pl=Polonia pt=Portogallo ro=Romania ru=Russia sm=San Marino "
              "rs=Serbia sk=Slovacchia si=Slovenia es=Spagna se=Svezia ch=Svizzera ua=Ucraina gb=Regno Unito va=Vaticano xk=Kosovo",
    "asia": "af=Afghanistan am=Armenia az=Azerbaigian bh=Bahrein bd=Bangladesh bt=Bhutan bn=Brunei kh=Cambogia cn=Cina cy=Cipro "
            "ge=Georgia in=India id=Indonesia ir=Iran iq=Iraq il=Israele jp=Giappone jo=Giordania kz=Kazakistan kw=Kuwait "
            "kg=Kirghizistan la=Laos lb=Libano my=Malesia mv=Maldive mn=Mongolia mm=Myanmar np=Nepal kp=Corea del Nord om=Oman "
            "pk=Pakistan ph=Filippine qa=Qatar sa=Arabia Saudita sg=Singapore kr=Corea del Sud lk=Sri Lanka sy=Siria "
            "tj=Tagikistan th=Thailandia tl=Timor Est tr=Turchia tm=Turkmenistan ae=Emirati Arabi Uniti uz=Uzbekistan "
            "vn=Vietnam ye=Yemen ps=Palestina tw=Taiwan",
    "africa": "dz=Algeria ao=Angola bj=Benin bw=Botswana bf=Burkina Faso bi=Burundi cv=Capo Verde cm=Camerun "
              "cf=Repubblica Centrafricana td=Ciad km=Comore cg=Repubblica del Congo cd=Repubblica Democratica del Congo "
              "ci=Costa d’Avorio dj=Gibuti eg=Egitto gq=Guinea Equatoriale er=Eritrea sz=eSwatini et=Etiopia ga=Gabon "
              "gm=Gambia gh=Ghana gn=Guinea gw=Guinea-Bissau ke=Kenya ls=Lesotho lr=Liberia ly=Libia mg=Madagascar "
              "mw=Malawi ml=Mali mr=Mauritania mu=Mauritius ma=Marocco mz=Mozambico na=Namibia ne=Niger ng=Nigeria rw=Ruanda "
              "st=São Tomé e Príncipe sn=Senegal sc=Seychelles sl=Sierra Leone so=Somalia za=Sudafrica ss=Sudan del Sud "
              "sd=Sudan tz=Tanzania tg=Togo tn=Tunisia ug=Uganda zm=Zambia zw=Zimbabwe",
    "americhe": "ag=Antigua e Barbuda ar=Argentina bs=Bahamas bb=Barbados bz=Belize bo=Bolivia br=Brasile ca=Canada cl=Cile "
                "co=Colombia cr=Costa Rica cu=Cuba dm=Dominica do=Repubblica Dominicana ec=Ecuador sv=El Salvador gd=Grenada "
                "gt=Guatemala gy=Guyana ht=Haiti hn=Honduras jm=Giamaica mx=Messico ni=Nicaragua pa=Panama py=Paraguay "
                "pe=Perù kn=Saint Kitts e Nevis lc=Santa Lucia vc=Saint Vincent e Grenadine sr=Suriname "
                "tt=Trinidad e Tobago us=Stati Uniti uy=Uruguay ve=Venezuela",
    "oceania": "au=Australia fj=Figi ki=Kiribati mh=Isole Marshall fm=Micronesia nr=Nauru nz=Nuova Zelanda pw=Palau "
               "pg=Papua Nuova Guinea ws=Samoa sb=Isole Salomone to=Tonga tv=Tuvalu vu=Vanuatu",
}
# le altre: quattro dal sito delle bandiere, quattro dal catalogo di prima (il disegno è già in disegno/)
ALTRE = [("gb-eng", "Inghilterra", "England"), ("gb-sct", "Scozia", "Scotland"), ("gb-wls", "Galles", "Wales"),
         ("eu", "Unione Europea", "the European Union"),
         ("pace", "Pace", "the Italian rainbow PACE peace flag"), ("arcobaleno", "Arcobaleno", "the rainbow pride flag"),
         ("pirati", "Pirati", "a Jolly Roger pirate flag"), ("scacchi", "A scacchi", "a black and white chequered racing flag")]
DAL_CATALOGO_DI_PRIMA = {"pace", "arcobaleno", "pirati", "scacchi"}
# le più difficili da rifare: stemmi, scritte, tante stelle. Nei fogli vengono per prime, da guardare bene
DIFFICILI = "br mx es sa lk bt ec sv bz pt ad sm va mz ir iq af ki fj dm gt ni bo cy kz mn eg ug pg ws tm ar kh".split()


def parse(s):
    out, cur = [], None
    for pezzo in s.split(" "):
        if "=" in pezzo and len(pezzo.split("=")[0]) == 2 and pezzo.split("=")[0].isalpha():
            cur = pezzo.split("=", 1)
            out.append(cur)
        else:
            cur[1] += " " + pezzo
    return out


def tutte():
    """[(id, nome, gruppo, nome inglese per il prompt)], nell'ordine del catalogo"""
    inglesi = nomi_inglesi()
    righe = []
    for g, s in STATI.items():
        voci = sorted(parse(s), key=lambda x: x[1].lower().replace("é", "e").replace("ã", "a"))
        righe += [(c, n, g, inglesi.get(c, n)) for c, n in voci]
    righe += [(c, n, "altre", en) for c, n, en in ALTRE]
    return righe


def nomi_inglesi():
    f = CACHE / "inglesi.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    try:
        d = json.loads(scarica_url("https://flagcdn.com/en/codes.json").decode("utf-8"))
    except Exception:  # noqa: BLE001
        return {}
    CACHE.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    return d


def scarica_url(u):
    req = urllib.request.Request(u, headers={"User-Agent": AGENTE})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


# ── i disegni, il catalogo, le miniature ──────────────────────────────────────────────────────────────────────────
def cmd_scarica(a):
    DISEGNO.mkdir(parents=True, exist_ok=True)
    nuove = 0
    for c, n, g, _ in tutte():
        f = DISEGNO / f"{c}.png"
        if c in DAL_CATALOGO_DI_PRIMA:
            if not f.exists():
                print(f"  manca {f.name}: è il disegno del catalogo di prima, va rifatto da copie/bandiere-prima-foto-2026-12-02.js")
            continue
        if f.exists() and not a.rifai:
            continue
        im = Image.open(io.BytesIO(scarica_url(FONTE.format(c)))).convert("RGBA")
        im.save(f, optimize=True)
        nuove += 1
        print(f"  {c} {n}: {im.size[0]} × {im.size[1]}")
    print(f"disegni: {nuove} scaricati, {len(list(DISEGNO.glob('*.png')))} in tutto")
    cmd_catalogo(a)
    cmd_miniature(a)


def ha_forma(im):
    """non è un rettangolo pieno (il Nepal): ha dei pixel trasparenti"""
    return im.mode == "RGBA" and np.asarray(im.getchannel("A")).min() < 200


def cmd_catalogo(a):
    righe = []
    for c, n, g, _ in tutte():
        f = DISEGNO / f"{c}.png"
        if not f.exists():
            continue
        im = Image.open(f)
        voce = f"  {{ id: {json.dumps(c)}, nome: {json.dumps(n, ensure_ascii=False)}, gruppo: {json.dumps(g)}, r: {im.size[0] / im.size[1]:.4f}"
        voce += ", forma: true }," if ha_forma(im.convert("RGBA")) else " },"
        righe.append(voce)
    testo = ("// GENERATO da strumenti/bandiere.py: non si ritocca a mano, si rilancia «python strumenti/bandiere.py catalogo».\n"
             "// Ogni bandiera: id (il codice del paese, o un nome), nome, continente, r (larga / alta, le proporzioni ufficiali)\n"
             "// e forma (non è un rettangolo: il disegno ha i bordi trasparenti). Il disegno sta in disegno/<id>.png, la foto\n"
             "// della stoffa, se c'è, in stoffa/<id>.webp, la miniatura in mini/<id>.webp.\n"
             f"export const GRUPPI = {json.dumps(GRUPPI, ensure_ascii=False)}\n\n"
             "export const CATALOGO = [\n" + "\n".join(righe) + "\n]\n")
    CATALOGO.write_text(testo, encoding="utf-8", newline="\n")
    print(f"catalogo: {len(righe)} bandiere in {CATALOGO.relative_to(RADICE)}")


def cmd_miniature(a):
    MINI.mkdir(parents=True, exist_ok=True)
    fatte = 0
    for c, *_ in tutte():
        s, d = STOFFA / f"{c}.webp", DISEGNO / f"{c}.png"
        sorgente = s if s.exists() else d
        if not sorgente.exists():
            continue
        f = MINI / f"{c}.webp"
        if f.exists() and f.stat().st_mtime >= sorgente.stat().st_mtime and not a.rifai:
            continue
        im = Image.open(sorgente).convert("RGBA")
        im.thumbnail((132, 132), Image.LANCZOS)
        im.save(f, "WEBP", quality=82, method=6)
        fatte += 1
    print(f"miniature: {fatte} rifatte")


# ── il confronto: quanto la foto somiglia al disegno ─────────────────────────────────────────────────────────────
def lineare(im, w, h, sfoca):
    """l'immagine piccola (w × h), sfocata, in RGB lineare 0…1 (la luce si moltiplica lì)"""
    x = im.convert("RGB").resize((w, h), Image.LANCZOS)
    if sfoca:
        x = x.filter(ImageFilter.GaussianBlur(sfoca))
    c = np.asarray(x, dtype=np.float64) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lab(lin):
    """RGB lineare → CIELAB (D65)"""
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = lin @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def normalizza(x, ref, dentro):
    """La luce della foto non è quella del disegno: più scura, più calda o più fredda. Una luce moltiplica ogni canale
    per un numero, e così si toglie: per ogni canale il numero che porta la foto più vicino al disegno (entro un
    limite: si corregge la luce, non i colori sbagliati)."""
    xs, rs = x[dentro], ref[dentro]
    g = (xs * rs).sum(0) / ((xs * xs).sum(0) + 1e-9)
    g = np.clip(g, 0.6, 2.6)
    g = np.clip(g, g.mean() * 0.8, g.mean() * 1.25)  # (i canali insieme: una luce colorata, non un colore cambiato)
    return lab(np.clip(x * g, 0, 1.2))


def finestre(m, lato):
    """la media di m su ogni finestra lato × lato (con le somme cumulate)"""
    c = np.pad(m, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    return (c[lato:, lato:] - c[:-lato, lato:] - c[lato:, :-lato] + c[:-lato, :-lato]) / (lato * lato)


def sfuma(m, sigma):
    """una sfocatura gaussiana di una mappa (in due passate, righe e colonne)"""
    r = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    m = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode="edge"), k, "valid"), 1, m)
    return np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode="edge"), k, "valid"), 0, m)


def bordi(L):
    """quanto cambia il colore da un punto al vicino: dove c'è disegno (stelle, scritte, stemmi) è alto. Sfumato di
    qualche pixel: un bordo spostato di un pixel deve contare come un bordo che c'è, non come uno che manca"""
    gx = np.abs(np.diff(L, axis=1, append=L[:, -1:])).sum(-1)
    gy = np.abs(np.diff(L, axis=0, append=L[-1:, :])).sum(-1)
    return sfuma(gx + gy, 2.5)


def confronta(disegno, foto):
    """Allinea la foto al disegno (la foto può avere un bordo, o la bandiera un filo spostata o schiacciata) e dice
    quanto si scosta:
      media      ΔE medio sui colori sfocati: i colori e il disegno grande;
      dettaglio  il pezzetto peggiore, a una risoluzione doppia: uno stemma storto, una stella spostata;
      perso      quanto disegno è sparito nel pezzetto peggiore (0 niente, 1 tutto): le stelle che non ci sono più,
                 una scritta diventata una macchia, uno stemma semplificato.
    Torna anche il riquadro della foto dove sta la bandiera, e la foto ritagliata lì."""
    ratio = disegno.size[0] / disegno.size[1]
    d0 = disegno.convert("RGBA")
    alfa0 = d0.getchannel("A")
    bianco = Image.alpha_composite(Image.new("RGBA", d0.size, (255, 255, 255, 255)), d0)

    def scala(W, sfoca):
        H = max(8, round(W / ratio))
        ref = lineare(bianco, W, H, sfoca)
        dentro = np.asarray(alfa0.resize((W, H), Image.BILINEAR), dtype=np.float64) / 255 > 0.6
        return W, H, ref, lab(ref), dentro

    def misura(base, rect, W, H, ref, dentro, sfoca):
        fw, fh = base.size
        l, t, r, b = rect
        return normalizza(lineare(base.crop((round(l * fw), round(t * fh), round(r * fw), round(b * fh))), W, H, sfoca), ref, dentro)

    def rett(cx, cy, s, sy):
        return (cx - s / 2, cy - sy / 2, cx + s / 2, cy + sy / 2)

    def valido(cx, cy, s, sy):
        l, t, r, b = rett(cx, cy, s, sy)
        return 0.3 < s <= 1.0 and 0.3 < sy <= 1.0 and l >= -0.002 and t >= -0.002 and r <= 1.002 and b <= 1.002

    # 1. dove sta la bandiera nella foto: prima a grandi passi, piccola e sfocata
    W1, H1, ref1, lab1, dentro1 = scala(160, 1.6)
    base1 = foto.convert("RGB")
    base1.thumbnail((480, 480), Image.LANCZOS)

    def voto1(p):
        x = misura(base1, rett(*p), W1, H1, ref1, dentro1, 1.6)
        return float(np.sqrt(((x - lab1) ** 2).sum(-1))[dentro1].mean())

    meglio = None
    for s in (1.0, 0.95, 0.9, 0.85, 0.8, 0.75):
        for sy in (s * 0.94, s, s * 1.06):
            for cx in np.linspace(s / 2, 1 - s / 2, 5):
                for cy in np.linspace(sy / 2, 1 - sy / 2, 5):
                    p = (float(cx), float(cy), s, sy)
                    if valido(*p):
                        v = voto1(p)
                        if meglio is None or v < meglio[0]:
                            meglio = (v, p)
    # 2. poi a passi piccoli, un parametro alla volta, finché non migliora più
    v0, p0 = meglio
    for passo in (0.02, 0.01, 0.005):
        meglio_qui = True
        while meglio_qui:
            meglio_qui = False
            for i in range(4):
                for d in (-passo, passo):
                    p = list(p0)
                    p[i] += d
                    p = tuple(p)
                    if valido(*p):
                        v = voto1(p)
                        if v < v0 - 1e-6:
                            v0, p0, meglio_qui = v, p, True
    # 3. l'ultima rifinitura a risoluzione doppia, a passi di un terzo di pixel: gli stemmi minuti (l'Ecuador, il
    #    Salvador) vanno sovrapposti bene, se no un pezzetto giusto sembra sbagliato
    W2, H2, ref2, lab2, dentro2 = scala(320, 0.7)
    base2 = foto.convert("RGB")
    base2.thumbnail((960, 960), Image.LANCZOS)

    def voto2(p):
        x = misura(base2, rett(*p), W2, H2, ref2, dentro2, 0.7)
        return float(np.sqrt(((x - lab2) ** 2).sum(-1))[dentro2].mean())

    v0 = voto2(p0)
    for passo in (0.003, 0.0015, 0.0008):
        meglio_qui = True
        while meglio_qui:
            meglio_qui = False
            for i in range(4):
                for d in (-passo, passo):
                    p = list(p0)
                    p[i] += d
                    p = tuple(p)
                    if valido(*p):
                        v = voto2(p)
                        if v < v0 - 1e-6:
                            v0, p0, meglio_qui = v, p, True
    r1 = rett(*p0)
    x1 = misura(base1, r1, W1, H1, ref1, dentro1, 1.6)
    d1 = np.sqrt(((x1 - lab1) ** 2).sum(-1))[dentro1]
    # 4. i dettagli: a 320, poco sfocata, a pezzetti di 16 × 16. La luminosità conta la metà (le pieghe della stoffa
    #    la cambiano); il pezzetto peggiore è il «dettaglio». E dove il disegno ha dei bordi (le stelle, le scritte),
    #    quanti ne sono rimasti nella foto: il «perso»
    x2 = misura(base2, r1, W2, H2, ref2, dentro2, 0.7)
    e = x2 - lab2
    dc = np.sqrt((e[..., 0] / 2) ** 2 + e[..., 1] ** 2 + e[..., 2] ** 2)
    lato = 16
    # (lungo la sagoma di una bandiera che non è un rettangolo, il Nepal, la foto ha lo sfondo: tre pixel non contano)
    stretto = sfuma(dentro2.astype(np.float64), 1.5) > 0.98 if not dentro2.all() else dentro2
    dc = dc * stretto
    pieni = finestre(stretto.astype(np.float64), lato) > 0.99
    dettaglio = float(finestre(dc, lato)[pieni].max()) if pieni.any() else float(dc[dentro2].mean())
    pesa = np.array([0.5, 1.0, 1.0])
    br, bf = finestre(bordi(lab2 * pesa) * dentro2, lato), finestre(bordi(x2 * pesa) * dentro2, lato)
    disegnati = pieni & (br > 6)
    perso = float(np.clip((br - bf) / np.maximum(br, 1e-6), 0, 1)[disegnati].max()) if disegnati.any() else 0.0
    l, t, r, b = r1
    X, Y = foto.size
    ritaglio = foto.crop((round(l * X), round(t * Y), round(r * X), round(b * Y)))
    voto = {"media": round(float(d1.mean()), 2), "p95": round(float(np.percentile(d1, 95)), 2), "dettaglio": round(dettaglio, 2),
            "perso": round(perso, 3), "riquadro": [round(l, 3), round(t, 3), round(r, 3), round(b, 3)]}
    return voto, ritaglio


# Provate su 27 foto finte giuste (più scure, più calde, col bordo, spostate, con le pieghe, pulite o col rumore) e 14
# sbagliate (un'altra bandiera, lo stemma tolto, sfocato o spostato, le stelle o la scritta che non ci sono, un
# trigramma in meno): le giuste arrivano a 5 / 10 / 0,22, ogni sbagliata supera almeno una soglia (la più vicina:
# senza stelle, 17 di dettaglio ma 0,57 di perso; tutte le altre oltre 27 di dettaglio). Le foto vere hanno più trama:
# «prova» dice se allargarle.
SOGLIE = {"media": 9.0, "dettaglio": 22.0, "perso": 0.4}


def passa(voto, a=None):
    m = getattr(a, "soglia", None) or SOGLIE["media"]
    d = getattr(a, "dettaglio", None) or SOGLIE["dettaglio"]
    p = getattr(a, "perso", None) or SOGLIE["perso"]
    return voto.get("media", 99) <= m and voto.get("dettaglio", 99) <= d and voto.get("perso", 1) <= p


def finita(disegno, ritaglio):
    """la foto pronta per il pezzo: le proporzioni del disegno, larga al massimo LARGA, e la forma del disegno"""
    w = min(LARGA, max(ritaglio.size[0], 900))
    h = round(w * disegno.size[1] / disegno.size[0])
    out = ritaglio.convert("RGB").resize((w, h), Image.LANCZOS).convert("RGBA")
    if ha_forma(disegno):
        out.putalpha(disegno.convert("RGBA").getchannel("A").resize((w, h), Image.LANCZOS))
    return out


# ── Replicate ────────────────────────────────────────────────────────────────────────────────────────────────────
def chiave():
    t = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    if not t:
        sys.exit("manca REPLICATE_API_TOKEN nell'ambiente (non si scrive su file, si passa solo al comando)")
    return t


def chiama(url, dati=None, metodo="GET", aspetta=False):
    req = urllib.request.Request(url if url.startswith("http") else f"{API}{url}",
                                 data=json.dumps(dati).encode() if dati is not None else None, method=metodo)
    req.add_header("Authorization", f"Bearer {chiave()}")
    req.add_header("Content-Type", "application/json")
    req.add_header("User-Agent", AGENTE)
    if aspetta:
        req.add_header("Prefer", "wait=60")
    with urllib.request.urlopen(req, timeout=150) as r:
        return json.loads(r.read().decode())


# i modelli che sanno rifare un'immagine partendo da un'altra, e quanto costa una foto (i prezzi di Replicate,
# dicembre 2026: si controllano sulla pagina di ogni modello)
MODELLI = {
    "qwen/qwen-image-edit-plus": (0.03, lambda p, img: {"prompt": p, "image": [img], "aspect_ratio": "match_input_image", "output_format": "png", "go_fast": False}),
    "bytedance/seedream-4": (0.03, lambda p, img: {"prompt": p, "image_input": [img], "size": "2K", "aspect_ratio": "match_input_image", "sequential_image_generation": "disabled", "max_images": 1}),
    "google/nano-banana": (0.039, lambda p, img: {"prompt": p, "image_input": [img], "aspect_ratio": "match_input_image", "output_format": "png"}),
    "black-forest-labs/flux-kontext-pro": (0.04, lambda p, img: {"prompt": p, "input_image": img, "aspect_ratio": "match_input_image", "output_format": "png", "safety_tolerance": 2}),
}

PROMPT = ("Turn this flat flag artwork into a real photograph of the same flag made of fabric: it is the flag of {en}. "
          "Keep the design exactly as in the image: the same colors, the same proportions and positions, the same emblem, "
          "stars and lettering, every detail in the same place. Change nothing, add nothing, remove nothing. "
          "The flag fills the whole frame edge to edge, seen straight on and perfectly flat: no background, no border, "
          "no pole, no rope, no hands, no wall. Real printed polyester fabric with a fine visible weave, a soft natural "
          "sheen, a few gentle creases from being folded, neatly hemmed edges. Soft even daylight from the front, "
          "no shadows, no vignette, no glare.")


def riferimento(disegno):
    """il disegno da far vedere al modello: largo 1024, in un data URI (sotto i 256 kB, se no in JPEG)"""
    im = disegno.convert("RGBA")
    sfondo = Image.new("RGBA", im.size, (255, 255, 255, 255))
    im = Image.alpha_composite(sfondo, im).convert("RGB")
    im = im.resize((1024, round(1024 * im.size[1] / im.size[0])), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, "PNG", optimize=True)
    tipo = "png"
    if b.tell() > 250_000:
        b = io.BytesIO()
        im.save(b, "JPEG", quality=93)
        tipo = "jpeg"
    return f"data:image/{tipo};base64,{base64.b64encode(b.getvalue()).decode()}"


class Cassa:
    """quanto si è speso: oltre il massimo non si chiede più niente"""
    def __init__(self, massimo):
        self.massimo, self.speso, self.n, self.lucchetto = massimo, 0.0, 0, threading.Lock()

    def paga(self, prezzo):
        with self.lucchetto:
            if self.speso + prezzo > self.massimo + 1e-9:
                return False
            self.speso += prezzo
            self.n += 1
            return True


def una_foto(modello, prompt, img, dove, cassa):
    """una previsione: torna (immagine, id) o (None, motivo)"""
    prezzo, ingresso = MODELLI[modello]
    if not cassa.paga(prezzo):
        return None, "speso il massimo"
    try:
        p = chiama(f"/models/{modello}/predictions", {"input": ingresso(prompt, img)}, "POST", aspetta=True)
        fino = time.time() + 300
        while p.get("status") not in ("succeeded", "failed", "canceled") and time.time() < fino:
            time.sleep(2.5)
            p = chiama(p["urls"]["get"])
    except urllib.error.HTTPError as e:
        return None, f"{e.code} {e.read().decode(errors='replace')[:300]}"
    except Exception as e:  # noqa: BLE001
        return None, str(e)[:300]
    if p.get("status") != "succeeded":
        return None, f"{p.get('status')}: {str(p.get('error'))[:300]}"
    out = p.get("output")
    url = out[0] if isinstance(out, list) else out
    dati = scarica_url(url)
    dove.parent.mkdir(parents=True, exist_ok=True)
    dove.write_bytes(dati)
    return Image.open(io.BytesIO(dati)), p.get("id")


def salva_foto(c, disegno, ritaglio, info):
    STOFFA.mkdir(parents=True, exist_ok=True)
    out = finita(disegno, ritaglio)
    out.save(STOFFA / f"{c}.webp", "WEBP", quality=86, method=6)
    (STOFFA / f"{c}.webp.json").write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")


def cmd_genera(a):
    chiave()
    if a.modello not in MODELLI:
        sys.exit(f"modello sconosciuto: {a.modello} (ci sono: {', '.join(MODELLI)})")
    solo = set(a.solo.split(",")) if a.solo else None
    lista = [x for x in tutte() if (solo is None or x[0] in solo) and (DISEGNO / f"{x[0]}.png").exists()]
    if not a.rifai and solo is None:
        lista = [x for x in lista if not (STOFFA / f"{x[0]}.webp").exists()]
    prezzo = MODELLI[a.modello][0]
    print(f"{len(lista)} bandiere con {a.modello}: almeno {len(lista) * prezzo:.2f} $, al massimo {min(a.massimo, len(lista) * a.tentativi * prezzo):.2f} $")
    cassa = Cassa(a.massimo)
    esiti = {}
    ferma = []

    def lavora(voce):
        c, n, g, en = voce
        if ferma:
            return
        # (se dopo dodici bandiere ne passa meno del 40%, o le soglie sono troppo strette per questo modello o il modello
        #  sbaglia: inutile pagare il resto. Si guardano i fogli e si decide)
        finite = [e for e in esiti.values() if e["prove"]]
        if len(finite) >= 12 and sum(e["tenuta"] for e in finite) < 0.4 * len(finite):
            ferma.append(True)
            passate = sum(e["tenuta"] for e in finite)
            print(f"\nmi fermo: delle prime {len(finite)} ne sono passate {passate}. Guarda i fogli (comando «fogli») e "
                  "cache/bandiere/grezze, poi «controlla» con soglie più larghe (--dettaglio, --perso), o un altro --modello", flush=True)
            return
        disegno = Image.open(DISEGNO / f"{c}.png")
        img, prompt = riferimento(disegno), PROMPT.format(en=en)
        prove = []
        for k in range(a.tentativi):
            dove = GREZZE / a.modello.replace("/", "_") / f"{c}-{int(time.time())}-{k}.png"
            foto, chi = una_foto(a.modello, prompt, img, dove, cassa)
            if foto is None:
                prove.append({"errore": chi})
                if chi == "speso il massimo" or chi.startswith(("401", "402", "422")):
                    break
                continue
            voto, ritaglio = confronta(disegno, foto)
            prove.append({"id": chi, **voto, "file": str(dove.relative_to(RADICE))})
            if passa(voto, a):
                salva_foto(c, disegno, ritaglio, {"bandiera": n, "modello": a.modello, "previsione": chi, "data": date.today().isoformat(),
                                                   "prompt": prompt, "somiglianza": voto, "tentativo": k + 1})
                break
        buone = [p for p in prove if "media" in p and passa(p, a)]
        esiti[c] = {"nome": n, "prove": prove, "tenuta": bool(buone)}
        stato = "foto" if buone else ("errore: " + prove[-1].get("errore", "") if prove and "errore" in prove[-1] else "resta il disegno")
        print(f"  {c:7} {n:32} {stato}  {'  '.join(f"{p['media']}/{p['dettaglio']}/{p['perso']}" if 'media' in p else 'x' for p in prove)}", flush=True)

    with ThreadPoolExecutor(a.paralleli) as giro:
        list(giro.map(lavora, lista))
    CACHE.mkdir(parents=True, exist_ok=True)
    (CACHE / f"esiti-{int(time.time())}.json").write_text(json.dumps(esiti, ensure_ascii=False, indent=2), encoding="utf-8")
    tenute = sum(1 for e in esiti.values() if e["tenuta"])
    print(f"\n{tenute} foto tenute, {len(esiti) - tenute} restano col disegno; {cassa.n} immagini chieste, {cassa.speso:.2f} $")
    no = [c for c, e in esiti.items() if not e["tenuta"]]
    if no:
        print("restano col disegno:", ", ".join(no))
    cmd_miniature(a)
    cmd_fogli(a)


# ── la prova: sei bandiere difficili con tutti i modelli, una tavola per scegliere ───────────────────────────────
def cmd_prova(a):
    chiave()
    ids = a.solo.split(",") if a.solo else ["br", "mx", "es", "sa", "lk", "it"]
    modelli = a.modelli.split(",") if a.modelli else list(MODELLI)
    voci = {x[0]: x for x in tutte()}
    cassa = Cassa(a.massimo)
    risultati = {}

    def lavora(arg):
        m, c = arg
        disegno = Image.open(DISEGNO / f"{c}.png")
        dove = CACHE / "prova" / m.replace("/", "_") / f"{c}.png"
        t0 = time.time()
        foto, chi = una_foto(m, PROMPT.format(en=voci[c][3]), riferimento(disegno), dove, cassa)
        if foto is None:
            risultati[(m, c)] = {"errore": chi}
            print(f"  {m:36} {c}: {chi}", flush=True)
            return
        voto, ritaglio = confronta(disegno, foto)
        risultati[(m, c)] = {**voto, "secondi": round(time.time() - t0), "ritaglio": ritaglio}
        print(f"  {m:36} {c}: media {voto['media']} dettaglio {voto['dettaglio']} {'passa' if passa(voto) else 'NO'} ({round(time.time() - t0)} s)", flush=True)

    with ThreadPoolExecutor(a.paralleli) as giro:
        list(giro.map(lavora, [(m, c) for m in modelli for c in ids]))
    # la tavola: una riga per bandiera, il disegno e poi un modello per colonna
    cw, ch = 360, 250
    tav = Image.new("RGB", (cw * (len(modelli) + 1), 40 + ch * len(ids)), (232, 228, 218))
    dr = ImageDraw.Draw(tav)
    font = carattere(17)
    for j, m in enumerate(["disegno"] + modelli):
        dr.text((10 + cw * j, 12), m, fill=(22, 22, 22), font=font)
    for i, c in enumerate(ids):
        y = 40 + ch * i
        incolla(tav, Image.open(DISEGNO / f"{c}.png"), 10, y + 6, cw - 20, ch - 40)
        for j, m in enumerate(modelli):
            r = risultati.get((m, c), {})
            x = cw * (j + 1)
            if "ritaglio" in r:
                incolla(tav, r["ritaglio"], x + 10, y + 6, cw - 20, ch - 40)
                dr.text((x + 10, y + ch - 30), f"media {r['media']}  dettaglio {r['dettaglio']}  {r['secondi']} s", fill=(22, 22, 22) if passa(r) else (179, 18, 31), font=font)
            else:
                dr.text((x + 10, y + 40), (r.get("errore") or "")[:40], fill=(179, 18, 31), font=font)
    CACHE.mkdir(parents=True, exist_ok=True)
    tav.save(CACHE / "prova.png")
    print(f"\ntavola: {(CACHE / 'prova.png')}  ({cassa.n} immagini, {cassa.speso:.2f} $)")
    for m in modelli:
        v = [risultati[(m, c)]["media"] for c in ids if "media" in risultati.get((m, c), {})]
        if v:
            print(f"  {m:36} media delle medie {sum(v) / len(v):.2f} su {len(v)}")


# ── i fogli per guardarle: disegno e foto, una coppia per cella ──────────────────────────────────────────────────
def carattere(n):
    for f in ("C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, n)
    return ImageFont.load_default()


def incolla(tav, im, x, y, w, h):
    im = im.convert("RGBA")
    im.thumbnail((w, h), Image.LANCZOS)
    tav.paste(im, (x + (w - im.size[0]) // 2, y + (h - im.size[1]) // 2), im)


def cmd_fogli(a):
    voci = [x for x in tutte() if (STOFFA / f"{x[0]}.webp").exists()]
    voci.sort(key=lambda x: (x[0] not in DIFFICILI, x[2], x[1]))
    if not voci:
        print("fogli: nessuna foto ancora")
        return
    cartella = CACHE / "fogli"
    cartella.mkdir(parents=True, exist_ok=True)
    for vecchio in cartella.glob("foglio-*.png"):
        vecchio.unlink()
    cw, ch, col, per = 440, 170, 4, 32
    font = carattere(15)
    for n0 in range(0, len(voci), per):
        parte = voci[n0:n0 + per]
        righe = (len(parte) + col - 1) // col
        tav = Image.new("RGB", (cw * col, ch * righe), (232, 228, 218))
        dr = ImageDraw.Draw(tav)
        for k, (c, n, g, _) in enumerate(parte):
            x, y = cw * (k % col), ch * (k // col)
            incolla(tav, Image.open(DISEGNO / f"{c}.png"), x + 8, y + 8, cw // 2 - 14, ch - 34)
            incolla(tav, Image.open(STOFFA / f"{c}.webp"), x + cw // 2, y + 8, cw // 2 - 14, ch - 34)
            info = json.loads((STOFFA / f"{c}.webp.json").read_text(encoding="utf-8")) if (STOFFA / f"{c}.webp.json").exists() else {}
            v = info.get("somiglianza", {})
            dr.text((x + 8, y + ch - 24), f"{c} {n[:22]}  {v.get('media', '')} {v.get('dettaglio', '')}", fill=(22, 22, 22), font=font)
        f = cartella / f"foglio-{n0 // per + 1}.png"
        tav.save(f)
    print(f"fogli: {(len(voci) + per - 1) // per} in {cartella}")


def cmd_controlla(a):
    """rivaluta le immagini già arrivate (cache/bandiere/grezze), senza pagare: tiene la migliore che passa"""
    cartella = GREZZE / a.modello.replace("/", "_")
    tenute = 0
    for c, n, g, en in tutte():
        prove = sorted(cartella.glob(f"{c}-*.png"))
        if not prove or not (DISEGNO / f"{c}.png").exists():
            continue
        disegno = Image.open(DISEGNO / f"{c}.png")
        meglio = None
        for f in prove:
            voto, ritaglio = confronta(disegno, Image.open(f))
            if meglio is None or voto["media"] < meglio[0]["media"]:
                meglio = (voto, ritaglio, f)
        voto, ritaglio, f = meglio
        if passa(voto, a):
            salva_foto(c, disegno, ritaglio, {"bandiera": n, "modello": a.modello, "file": str(f.relative_to(RADICE)), "data": date.today().isoformat(),
                                               "prompt": PROMPT.format(en=en), "somiglianza": voto})
            tenute += 1
        else:
            (STOFFA / f"{c}.webp").unlink(missing_ok=True)
            (STOFFA / f"{c}.webp.json").unlink(missing_ok=True)
        print(f"  {c:7} {n:32} media {voto['media']} dettaglio {voto['dettaglio']} {'foto' if passa(voto, a) else 'disegno'}")
    print(f"{tenute} foto tenute")
    cmd_miniature(a)
    cmd_fogli(a)


def cmd_scarta(a):
    """toglie le foto di queste bandiere: in diretta tornano al disegno (le immagini arrivate restano in cache)"""
    for c in filter(None, (a.quali or a.solo).split(",")):
        for f in (STOFFA / f"{c}.webp", STOFFA / f"{c}.webp.json", MINI / f"{c}.webp"):
            if f.exists():
                f.unlink()
        print(f"  {c}: torna al disegno")
    cmd_miniature(a)
    cmd_fogli(a)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cosa", choices=["scarica", "catalogo", "miniature", "prova", "genera", "fogli", "controlla", "scarta"])
    ap.add_argument("quali", nargs="?", default="", help="per «scarta»: le bandiere, separate da virgole")
    ap.add_argument("--modello", default="qwen/qwen-image-edit-plus")
    ap.add_argument("--modelli", default="", help="per «prova»: quali, separati da virgole")
    ap.add_argument("--solo", default="", help="solo queste bandiere, separate da virgole (br,mx)")
    ap.add_argument("--rifai", action="store_true", help="rifà anche quello che c'è già")
    ap.add_argument("--tentativi", type=int, default=3)
    ap.add_argument("--paralleli", type=int, default=6)
    ap.add_argument("--massimo", type=float, default=12.0, help="dollari: oltre non si chiede più niente")
    ap.add_argument("--soglia", type=float, default=SOGLIE["media"], help="ΔE medio massimo fra la foto e il disegno")
    ap.add_argument("--dettaglio", type=float, default=SOGLIE["dettaglio"], help="il pezzetto peggiore, al massimo")
    ap.add_argument("--perso", type=float, default=SOGLIE["perso"], help="quanto disegno può sparire, al massimo (0…1)")
    a = ap.parse_args()
    {"scarica": cmd_scarica, "catalogo": cmd_catalogo, "miniature": cmd_miniature, "prova": cmd_prova,
     "genera": cmd_genera, "fogli": cmd_fogli, "controlla": cmd_controlla, "scarta": cmd_scarta}[a.cosa](a)


if __name__ == "__main__":
    main()
