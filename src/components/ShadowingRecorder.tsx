import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Play, Repeat } from 'lucide-react';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';

interface ShadowingRecorderProps {
  nativeAudioId: string;
  phraseLabel: string;
  onRecorded?: () => void;
}

function getSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

export const ShadowingRecorder: React.FC<ShadowingRecorderProps> = ({
  nativeAudioId,
  phraseLabel,
  onRecorded,
}) => {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [comparing, setComparing] = useState(false);
  const [playingUser, setPlayingUser] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recordedUrlRef = useRef<string | null>(null);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    recordedUrlRef.current = recordedUrl;
  }, [recordedUrl]);

  const stopUserRecording = () => {
    if (userAudioRef.current) {
      userAudioRef.current.pause();
      userAudioRef.current.currentTime = 0;
      userAudioRef.current = null;
    }
    setPlayingUser(false);
  };

  useEffect(() => {
    return () => {
      if (recordedUrlRef.current) URL.revokeObjectURL(recordedUrlRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
      if (userAudioRef.current) {
        userAudioRef.current.pause();
        userAudioRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    stopCurrentAudio();
    stopUserRecording();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Este navegador no permite grabación de micrófono en este contexto.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setLevel(Math.min(100, Math.round((avg / 90) * 100)));
        rafRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();

      const mimeType = getSupportedMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || 'audio/webm',
        });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        onRecorded?.();
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      setMicError('Activa el permiso de micrófono para grabar y comparar tu pronunciación.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setRecording(false);
    setLevel(0);
  };

  const playUserRecording = (): Promise<void> => {
    if (!recordedUrl) return Promise.resolve();
    stopCurrentAudio();
    stopUserRecording();
    return new Promise((resolve) => {
      const a = new Audio(recordedUrl);
      userAudioRef.current = a;
      setPlayingUser(true);
      const done = () => {
        if (userAudioRef.current === a) {
          userAudioRef.current = null;
          setPlayingUser(false);
        }
        resolve();
      };
      a.addEventListener('ended', done, { once: true });
      a.addEventListener('error', done, { once: true });
      a.play().catch(done);
    });
  };

  const toggleUserRecording = () => {
    if (playingUser) {
      stopUserRecording();
    } else {
      void playUserRecording();
    }
  };

  const playABComparison = async () => {
    if (!recordedUrl || comparing) return;
    stopUserRecording();
    setComparing(true);
    try {
      const ok = await playNativeAudio(nativeAudioId, { playbackRate: 1.0 });
      if (!ok) return;
      await new Promise((r) => setTimeout(r, 320));
      await playUserRecording();
    } finally {
      setComparing(false);
    }
  };

  const formattedTime = `0:${String(elapsedSec).padStart(2, '0')}`;

  return (
    <div className="mt-3 rounded-[11px] border border-[#E4D8BF] bg-[#F6EFE1] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#5F5A4F]">
          Práctica de voz (graba y compara contra el audio de Lisboa)
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#D4C6AB] bg-[#FFFDF8] px-2.5 py-1 text-xs font-semibold text-[#16233B] hover:bg-[#FCECE4] hover:border-[#C4532D]/40 transition cursor-pointer"
              aria-label={`Grabar ${phraseLabel}`}
            >
              <Mic className="h-3.5 w-3.5 text-[#C4532D]" />
              <span>{recordedUrl ? 'Grabar otra vez' : 'Grabar'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#C4532D] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Detener</span>
            </button>
          )}

          {recordedUrl && !recording && (
            <>
              <button
                type="button"
                onClick={toggleUserRecording}
                aria-pressed={playingUser}
                className={`inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  playingUser
                    ? 'bg-[#C4532D] border-[#C4532D] text-white'
                    : 'border-[#D4C6AB] bg-[#FFFDF8] text-[#16233B] hover:bg-[#EFE6D4]'
                }`}
              >
                {playingUser ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Play className="h-3 w-3 fill-current" />
                )}
                <span>{playingUser ? 'Detener' : 'Mi voz'}</span>
              </button>
              <button
                type="button"
                disabled={comparing}
                onClick={() => void playABComparison()}
                className="btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-xs disabled:opacity-50 cursor-pointer"
              >
                <Repeat className="h-3 w-3" />
                <span>{comparing ? 'Reproduciendo...' : 'Nativo → Yo'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {recording && (
        <div className="mt-2.5 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#C4532D] animate-pulse" />
          <span className="tabular-nums text-[11px] font-semibold text-[#C4532D]">REC {formattedTime}</span>
          <div className="h-1.5 flex-1 rounded-full bg-[#E4D8BF] overflow-hidden">
            <div
              className="h-full bg-[#C4532D] transition-all duration-75"
              style={{ width: `${Math.max(6, level)}%` }}
            />
          </div>
        </div>
      )}

      {micError && (
        <p role="alert" className="mt-2 text-xs text-[#A4381C]">
          {micError}
        </p>
      )}
    </div>
  );
};
