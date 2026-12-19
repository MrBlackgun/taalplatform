#!/usr/bin/env python3
"""Maakt de audiobestanden voor de app met Piper (gratis stemmen die op je eigen pc draaien).

Wat het doet
  1. Leest tools/texts.json (alle teksten uit de lessen; gemaakt met `npm run texts`).
  2. Downloadt de stemmen (eenmalig, ongeveer 60 MB per stem) naar tools/voices/.
  3. Maakt voor elke tekst een klein mp3-bestand: audio/<stem>/<hash>.mp3
     (<hash> is dezelfde code die de app uit de tekst berekent, zie audio-keys.js).
  4. Maakt audio/stil.mp3: een halve seconde stilte, die de Autostand gebruikt voor de pauzes.

Gebruik
  python tools/generate_audio.py --sample          luister eerst naar 3 voorbeeldzinnen per stem
  python tools/generate_audio.py                   alles maken (bestaande bestanden worden overgeslagen)
  python tools/generate_audio.py --stems irina nl  alleen deze stemmen
  python tools/generate_audio.py --check           controleren of alles er is en hoe groot het is

Je mag het script stoppen (Ctrl+C) en later opnieuw starten: het gaat verder waar het bleef.
"""
import argparse, json, sys, time, urllib.request
from pathlib import Path

try:  # zodat Russische letters ook in een Windows-venster geen foutmelding geven
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
TEXTS = ROOT / "tools" / "texts.json"
VOICE_DIR = ROOT / "tools" / "voices"
SAMPLE_DIR = ROOT / "tools" / "sample"
AUDIO_DIR = ROOT / "audio"

# Moet gelijk zijn aan audioKbps in config.js (npm run check controleert dat): de Autostand rekent hiermee de duur uit.
KBPS = 32
OUT_RATE = 22050   # alle bestanden hebben dezelfde samplefrequentie, anders kun je ze niet aan elkaar plakken
EXT = "mp3"

# stem in de app -> naam van de Piper-stem. Wil je een andere stem? Pas het rechterdeel aan.
VOICES = {
    "irina": "ru_RU-irina-medium",
    "denis": "ru_RU-denis-medium",
    "dmitri": "ru_RU-dmitri-medium",
    "ruslan": "ru_RU-ruslan-medium",
    "nl": "nl_NL-pim-medium",       # Nederlandse stem voor de vertalingen in de Autostand
}
HF = "https://huggingface.co/rhasspy/piper-voices/resolve/main"


def voice_urls(name):
    lang_region, speaker, quality = name.split("-")
    base = f"{HF}/{lang_region.split('_')[0]}/{lang_region}/{speaker}/{quality}/{name}"
    return base + ".onnx", base + ".onnx.json"


def download(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"  downloaden: {url.rsplit('/', 1)[1]} ...", flush=True)
    with urllib.request.urlopen(url) as r, open(tmp, "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
    tmp.replace(dest)


def load_voice(stem):
    """Laadt een Piper-stem (en downloadt hem als dat nodig is)."""
    name = VOICES[stem]
    model, conf = VOICE_DIR / f"{name}.onnx", VOICE_DIR / f"{name}.onnx.json"
    if not (model.exists() and conf.exists()):
        u1, u2 = voice_urls(name)
        print(f"Stem {stem} ({name}) ontbreekt, eenmalig downloaden:")
        download(u1, model)
        download(u2, conf)
    try:
        from piper_tts import PiperVoice      # nieuwere versies van piper-tts
    except ImportError:
        from piper import PiperVoice          # oudere versies
    return PiperVoice.load(str(model), config_path=str(conf))


def synth(voice, text):
    """Tekst -> (samplefrequentie, int16-getallen). Werkt met oude en nieuwe versies van piper-tts."""
    import numpy as np
    parts, rate, gap = [], None, None
    if hasattr(voice, "synthesize_stream_raw"):               # piper-tts 1.2 en ouder
        rate = voice.config.sample_rate
        chunks = [np.frombuffer(b, dtype=np.int16) for b in voice.synthesize_stream_raw(text)]
    else:                                                      # piper-tts 1.3 en nieuwer
        chunks = []
        for ch in voice.synthesize(text):
            rate = ch.sample_rate
            chunks.append(np.frombuffer(ch.audio_int16_bytes, dtype=np.int16))
    if not chunks or rate is None:
        raise RuntimeError("Piper gaf geen geluid terug")
    gap = np.zeros(int(rate * 0.25), dtype=np.int16)           # kort stilte tussen zinnen
    for i, c in enumerate(chunks):
        if i:
            parts.append(gap)
        parts.append(c)
    return rate, np.concatenate(parts)


def trim(rate, x, pad_ms=40, thresh=250):
    """Knipt stilte vooraan en achteraan weg (kleiner bestand, en de pauzes in de Autostand kloppen beter)."""
    import numpy as np
    loud = np.flatnonzero(np.abs(x.astype(np.int32)) > thresh)
    if loud.size == 0:
        return x
    pad = int(rate * pad_ms / 1000)
    return x[max(0, loud[0] - pad): loud[-1] + pad + 1]


def to_mp3(rate, x):
    """int16-geluid -> mp3 (mono, KBPS kbit/s, OUT_RATE Hz, geen extra tags zodat bestanden aan elkaar passen)."""
    import numpy as np
    import lameenc
    peak = float(np.max(np.abs(x.astype(np.int32)))) or 1.0
    x = (x.astype(np.float32) * (0.89 * 32767 / peak)).astype(np.int16)   # iets onder het maximum tegen vervorming
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS)
    enc.set_in_sample_rate(rate)
    enc.set_out_sample_rate(OUT_RATE)
    enc.set_channels(1)
    enc.set_quality(2)
    return bytes(enc.encode(x.tobytes()) + enc.flush())


def silence_mp3(ms):
    import numpy as np
    import lameenc
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS); enc.set_in_sample_rate(OUT_RATE); enc.set_out_sample_rate(OUT_RATE)
    enc.set_channels(1); enc.set_quality(2)
    return bytes(enc.encode(np.zeros(int(OUT_RATE * ms / 1000), dtype=np.int16).tobytes()) + enc.flush())


def path_for(stem, h):
    return AUDIO_DIR / stem / f"{h}.{EXT}"


def load_texts():
    if not TEXTS.exists():
        sys.exit("tools/texts.json ontbreekt. Draai eerst:  npm run texts   (of: node tools/make-texts.mjs)")
    return json.loads(TEXTS.read_text(encoding="utf-8"))


def items_for(stem, data):
    return data["nl"] if stem == "nl" else data["ru"]


def generate(stems, data, limit=None):
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    sil = AUDIO_DIR / "stil.mp3"
    if not sil.exists():
        sil.write_bytes(silence_mp3(500))
    for stem in stems:
        todo = [it for it in items_for(stem, data) if not path_for(stem, it["h"]).exists()]
        if limit:
            todo = todo[:limit]
        total = len(items_for(stem, data))
        print(f"\n=== {stem}: {total - len([i for i in items_for(stem, data) if not path_for(stem, i['h']).exists()])} van {total} al klaar, {len(todo)} te maken ===")
        if not todo:
            continue
        voice = load_voice(stem)
        (AUDIO_DIR / stem).mkdir(parents=True, exist_ok=True)
        t0 = time.time()
        for n, it in enumerate(todo, 1):
            try:
                rate, x = synth(voice, it["t"])
                data_mp3 = to_mp3(rate, trim(rate, x))
            except Exception as e:
                print(f"  overgeslagen: «{it['t']}» ({e})")
                continue
            p = path_for(stem, it["h"])
            tmp = p.with_suffix(".part")
            tmp.write_bytes(data_mp3)
            tmp.replace(p)                      # pas een heel bestand krijgt zijn echte naam
            if n % 25 == 0 or n == len(todo):
                el = time.time() - t0
                print(f"  {n}/{len(todo)}  nog ongeveer {int(el / n * (len(todo) - n) / 60) + 1} min", flush=True)


def sample(stems, data):
    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)
    for stem in stems:
        voice = load_voice(stem)
        pick = (["Здравствуйте, меня зовут Мартин.", "Сколько стоит билет?", "Я работаю инженером."]
                if stem != "nl" else ["Ik werk als ingenieur.", "Hoeveel kost het kaartje?", "Dit is mijn auto."])
        for i, t in enumerate(pick, 1):
            rate, x = synth(voice, t)
            (SAMPLE_DIR / f"{stem}-{i}.mp3").write_bytes(to_mp3(rate, trim(rate, x)))
        print(f"  {stem}: voorbeelden in tools/sample/")
    print("\nLuister naar tools/sample/*.mp3. Bevalt een stem niet, haal hem dan weg met --stems of pas VOICES bovenin aan.")


def check(stems, data):
    ok = True
    grand = 0
    for stem in stems:
        items = items_for(stem, data)
        missing = [i for i in items if not path_for(stem, i["h"]).exists()]
        size = sum(path_for(stem, i["h"]).stat().st_size for i in items if path_for(stem, i["h"]).exists())
        grand += size
        print(f"{stem:7} {len(items) - len(missing):5} van {len(items)} aanwezig, {size / 1e6:6.2f} MB")
        if missing:
            ok = False
            print("        ontbreekt o.a.:", ", ".join(m["t"] for m in missing[:5]))
    print(f"Totaal: {grand / 1e6:.1f} MB" + ("" if (AUDIO_DIR / 'stil.mp3').exists() else "  (audio/stil.mp3 ontbreekt)"))
    return ok


def main():
    ap = argparse.ArgumentParser(description="Audio maken voor de app met Piper")
    ap.add_argument("--stems", nargs="+", choices=list(VOICES), default=list(VOICES))
    ap.add_argument("--sample", action="store_true", help="alleen 3 voorbeeldzinnen per stem")
    ap.add_argument("--check", action="store_true", help="alleen controleren, niets maken")
    ap.add_argument("--limit", type=int, help="maximaal zoveel bestanden per stem (om te proberen)")
    a = ap.parse_args()
    data = load_texts()
    if a.check:
        sys.exit(0 if check(a.stems, data) else 1)
    if a.sample:
        sample(a.stems, data)
        return
    generate(a.stems, data, a.limit)
    print()
    check(a.stems, data)
    print("\nKlaar. Zet de map audio/ in je repo (zie README, onderdeel Audio) en verhoog version in config.js.")


if __name__ == "__main__":
    main()
