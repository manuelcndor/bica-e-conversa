let currentAudio: HTMLAudioElement | null = null;
let currentResolve: ((played: boolean) => void) | null = null;
let currentListener: ((playingId: string | null) => void) | null = null;
let currentErrorListener: ((message: string) => void) | null = null;

export function setAudioStateListener(cb: (playingId: string | null) => void) {
  currentListener = cb;
}

export function setAudioErrorListener(cb: (message: string) => void) {
  currentErrorListener = cb;
}

export function stopCurrentAudio() {
  const audio = currentAudio;
  const resolve = currentResolve;
  currentAudio = null;
  currentResolve = null;

  if (audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore media element reset errors when already unloaded
    }
  }
  currentListener?.(null);
  resolve?.(false);
}

/**
 * Plays a pre-generated native neural MP3 from /audio/<audioId>.mp3.
 * Supports crisp 0.76x pitch-preserved playback (or dedicated slow MP3s)
 * and reports playback/network errors cleanly via setAudioErrorListener.
 */
export async function playNativeAudio(
  audioId: string,
  options?: { playbackRate?: number; stateKey?: string }
): Promise<boolean> {
  stopCurrentAudio();
  const rate = options?.playbackRate ?? 1.0;
  const stateKey = options?.stateKey ?? (rate !== 1.0 ? `${audioId}::slow` : audioId);
  const src = `/audio/${encodeURIComponent(audioId)}.mp3`;
  const audio = new Audio(src);
  audio.preload = 'auto';
  audio.playbackRate = rate;
  // Keep natural Lisbon vocal pitch when slowed down
  if ('preservesPitch' in audio) {
    (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
  }

  currentAudio = audio;
  currentListener?.(stateKey);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (played: boolean, errorMsg?: string) => {
      if (settled) return;
      settled = true;
      if (currentAudio === audio) {
        currentAudio = null;
        currentResolve = null;
        currentListener?.(null);
      }
      if (errorMsg) {
        currentErrorListener?.(errorMsg);
      }
      resolve(played);
    };

    currentResolve = (played) => finish(played);

    audio.addEventListener('ended', () => finish(true), { once: true });
    audio.addEventListener(
      'error',
      () => {
        if (currentAudio !== audio) {
          finish(false);
          return;
        }
        finish(
          false,
          'No se pudo reproducir el audio de Lisboa. Verifica tu conexión e inténtalo de nuevo.'
        );
      },
      { once: true }
    );

    audio.play().catch((err: unknown) => {
      if (currentAudio !== audio) {
        finish(false);
        return;
      }
      const name =
        typeof err === 'object' && err !== null && 'name' in err
          ? String((err as { name?: unknown }).name)
          : '';
      if (name === 'AbortError') {
        finish(false);
        return;
      }
      if (name === 'NotAllowedError') {
        finish(
          false,
          'Pulsa de nuevo para permitir la reproducción de audio en tu navegador.'
        );
        return;
      }
      finish(
        false,
        'No se pudo reproducir el audio de Lisboa. Verifica tu conexión e inténtalo de nuevo.'
      );
    });
  });
}
