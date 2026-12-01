"""Transcription locale de la voix pour la table de jeu (un extrait à la fois).

Repris de MindWake (lumina-prime/app/server/chat-transcribe.py) : faster-whisper
local, aucun appel réseau, aucun téléchargement. Lancé et gardé en vie par
voix/voix.mjs.

    python transcrire.py DOSSIER_DU_MODELE APPAREIL VOCABULAIRE LANGUE

Protocole : sur l'entrée standard, 4 octets (taille, gros-boutiste) puis l'audio
(webm, ogg, mp4, wav…) ; sur la sortie standard, une ligne JSON par extrait :
{"text", "durationSeconds", …} ou {"error"}.
"""
import glob
import io
import json
import os
import sys
import time

# Extraits courts en mono : de petites matrices, inutile de mobiliser tous les cœurs.
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import av
import numpy as np
from faster_whisper import WhisperModel
from faster_whisper.vad import VadOptions, get_speech_timestamps

RATE = 16000
MAX_SECONDS = 65
vad = VadOptions(min_silence_duration_ms=500, speech_pad_ms=160)


def speech_samples(data):
    """Décode, borne la durée, et ne garde que les passages où l'on parle."""
    chunks = []
    samples = 0
    resampler = av.AudioResampler(format="s16", layout="mono", rate=RATE)
    with av.open(io.BytesIO(data)) as container:
        stream = container.streams.audio[0]
        for frame in container.decode(stream):
            frame.pts = None
            for part in resampler.resample(frame):
                samples += part.samples
                if samples > MAX_SECONDS * RATE:
                    raise ValueError("audio_too_long")
                chunks.append(part.to_ndarray().ravel())
        chunks.extend(part.to_ndarray().ravel() for part in resampler.resample(None))
    if not chunks:
        raise ValueError("empty_audio")
    audio = np.concatenate(chunks).astype(np.float32) / 32768
    spans = get_speech_timestamps(audio, vad)
    speech = np.concatenate([audio[s["start"]:s["end"]] for s in spans]) if spans else audio[:0]
    return speech, len(audio) / RATE


def transcribe_options(hotwords, language):
    """Langue imposée (français par défaut) : sans elle, Whisper devine la langue de
    chaque extrait et se trompe sur les extraits courts. « auto » rétablit la détection."""
    options = {"beam_size": 5}
    if hotwords:
        options["hotwords"] = hotwords
    language = (language or "fr").strip().lower()
    if language != "auto":
        options["language"] = language
    return options


def load_model(device):
    return WhisperModel(sys.argv[1], device=device,
                        compute_type="float16" if device == "cuda" else "int8",
                        local_files_only=True, cpu_threads=4 if device == "cpu" else 1)


def main():
    dlls = []
    directories = [d for base in sys.path for d in glob.glob(os.path.join(base, "nvidia", "*", "bin"))]
    for directory in directories:
        os.environ["PATH"] = directory + os.pathsep + os.environ.get("PATH", "")
        if hasattr(os, "add_dll_directory"):
            dlls.append(os.add_dll_directory(directory))
    requested = sys.argv[2] if len(sys.argv) > 2 else "auto"
    device = "cpu" if requested == "cpu" else "cuda"
    try:
        model = load_model(device)
    except Exception:
        device = "cpu"
        model = load_model(device)
    hotwords = sys.argv[3] if len(sys.argv) > 3 else ""
    language = sys.argv[4] if len(sys.argv) > 4 else "fr"
    source = sys.stdin.buffer
    while header := source.read(4):
        size = int.from_bytes(header, "big")
        if len(header) != 4 or not 0 < size <= 4 * 1024 * 1024:
            break
        data = source.read(size)
        if len(data) != size:
            break
        started = time.monotonic()
        try:
            audio, duration = speech_samples(data)
            text = ""
            if len(audio):
                def recognize():
                    segments, _ = model.transcribe(audio, **transcribe_options(hotwords, language))
                    return " ".join(segment.text.strip() for segment in segments).strip()
                try:
                    text = recognize()
                except RuntimeError:          # carte graphique annoncée mais inutilisable
                    if device == "cpu":
                        raise
                    device = "cpu"
                    model = load_model(device)
                    text = recognize()
            result = {"text": text[:4000], "durationSeconds": duration,
                      "speechSeconds": len(audio) / RATE, "device": device,
                      "processingMs": round(1000 * (time.monotonic() - started))}
        except Exception as error:
            result = {"error": str(error) or "transcription_failed"}
        print(json.dumps(result, ensure_ascii=True), flush=True)


if __name__ == "__main__":
    main()
