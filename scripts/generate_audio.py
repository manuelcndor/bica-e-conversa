#!/usr/bin/env python3
"""
Genera todos los audios MP3 nativos de Português de Portugal (pt-PT-DuarteNeural y
pt-PT-RaquelNeural) y las muestras de contraste de Português do Brasil
(pt-BR-AntonioNeural) directamente desde src/data/courseData.json.
"""
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "src" / "data" / "courseData.json"
OUT_DIR = ROOT / "public" / "audio"

VOICE_MAP = {
    "duarte": "pt-PT-DuarteNeural",
    "raquel": "pt-PT-RaquelNeural",
    "br_male": "pt-BR-AntonioNeural",
}


def collect_jobs(data: dict) -> dict[str, tuple[str, str, str]]:
    """Returns mapping audio_id -> (text, voice_name, rate)."""
    jobs: dict[str, tuple[str, str, str]] = {}

    for day in data["days"]:
        for ph in day["phrases"]:
            voice = VOICE_MAP[ph["speaker"]]
            jobs[ph["audioId"]] = (ph["ptPt"], voice, "+0%")

    for pair in data["pronunciationPairs"]:
        pt_voice = VOICE_MAP[pair["speaker"]]
        jobs[pair["audioPtId"]] = (pair["ptPtText"], pt_voice, "+0%")
        jobs[pair["audioPtSlowId"]] = (pair["ptPtText"], pt_voice, "-24%")
        jobs[pair["audioBrId"]] = (pair["ptBrText"], VOICE_MAP["br_male"], "+0%")

    for scenario in data["dialogueScenarios"]:
        for turn in scenario["turns"]:
            voice = VOICE_MAP[turn["speakerVoice"]]
            jobs[turn["audioId"]] = (turn["linePt"], voice, "+0%")
            for choice in turn["choices"]:
                # User replies spoken in natural Lisbon male voice (Duarte)
                jobs[choice["audioId"]] = (choice["ptPt"], VOICE_MAP["duarte"], "+0%")

    for gem in data["culturalGems"]:
        voice = VOICE_MAP[gem["speaker"]]
        jobs[gem["audioId"]] = (gem["ptPt"], voice, "+0%")
        jobs[gem["exampleAudioId"]] = (gem["examplePt"], voice, "+0%")

    return jobs


async def synth_one(
    sem: asyncio.Semaphore, audio_id: str, text: str, voice: str, rate: str
) -> tuple[str, int]:
    out_file = OUT_DIR / f"{audio_id}.mp3"
    if out_file.exists() and out_file.stat().st_size > 1000:
        return audio_id, out_file.stat().st_size

    async with sem:
        last_err = None
        voices_to_try = [voice]
        if voice == "pt-PT-RaquelNeural":
            voices_to_try.append("pt-PT-DuarteNeural")
        for v_idx, active_voice in enumerate(voices_to_try):
            attempts = 4 if v_idx == 0 else 3
            for attempt in range(attempts):
                try:
                    if out_file.exists():
                        out_file.unlink()
                    comm = edge_tts.Communicate(text=text, voice=active_voice, rate=rate)
                    await asyncio.wait_for(comm.save(str(out_file)), timeout=25.0)
                    size = out_file.stat().st_size
                    if size > 500:
                        await asyncio.sleep(0.25)
                        return audio_id, size
                except Exception as exc:
                    last_err = exc
                    await asyncio.sleep(1.0 * (attempt + 1))
        raise RuntimeError(f"Failed to synthesize {audio_id} ({voice}): {last_err}")


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    jobs = collect_jobs(data)
    print(f"Synthesizing {len(jobs)} native neural MP3 clips into {OUT_DIR}...")

    sem = asyncio.Semaphore(1)
    tasks = [
        synth_one(sem, audio_id, text, voice, rate)
        for audio_id, (text, voice, rate) in jobs.items()
    ]
    results = await asyncio.gather(*tasks)
    total_bytes = sum(size for _, size in results)
    print(
        f"Done! {len(results)} MP3 clips ready ({total_bytes / (1024 * 1024):.2f} MB)."
    )


if __name__ == "__main__":
    asyncio.run(main())
