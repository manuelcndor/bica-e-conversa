import React from 'react';
import { Play, Square } from 'lucide-react';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';
import { useCourse } from '../context/CourseContext';

interface AudioButtonProps {
  audioId: string;
  slowAudioId?: string;
  label?: string;
  variant?: 'pt' | 'br' | 'subtle';
  showSlow?: boolean;
  compact?: boolean;
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  audioId,
  slowAudioId,
  label,
  variant = 'pt',
  showSlow = true,
  compact = false,
}) => {
  const { playingAudioId } = useCourse();
  const slowStateKey = slowAudioId ?? `${audioId}::slow`;
  const isPlayingNormal = playingAudioId === audioId;
  const isPlayingSlow = playingAudioId === slowStateKey;

  const handlePlay = () => {
    if (isPlayingNormal) {
      stopCurrentAudio();
    } else {
      void playNativeAudio(audioId, { playbackRate: 1.0, stateKey: audioId });
    }
  };

  const handleSlow = () => {
    if (isPlayingSlow) {
      stopCurrentAudio();
      return;
    }
    if (slowAudioId) {
      void playNativeAudio(slowAudioId, { playbackRate: 1.0, stateKey: slowAudioId });
    } else {
      void playNativeAudio(audioId, { playbackRate: 0.76, stateKey: slowStateKey });
    }
  };

  const mainClass =
    variant === 'br'
      ? isPlayingNormal
        ? 'bg-[#26613E] text-[#FFFDF8] border-[#26613E] shadow-xs'
        : 'bg-[#FFFDF8] text-[#26613E] border-[#C5DEC9] hover:bg-[#E7F2EA]'
      : variant === 'subtle'
      ? isPlayingNormal
        ? 'bg-[#C4532D] text-[#FFFDF8] border-[#C4532D] shadow-xs'
        : 'bg-[#FFFDF8] text-[#16233B] border-[#D4C6AB] hover:bg-[#F6EFE1] hover:border-[#BFA986]'
      : isPlayingNormal
      ? 'bg-[#C4532D] text-[#FFFDF8] border-[#C4532D] shadow-xs'
      : 'bg-[#13468F] text-[#FFFDF8] border-[#13468F] hover:bg-[#0D346E] shadow-[0_2px_6px_-2px_rgba(19,70,143,0.45)]';

  const pad = compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-[13.5px]';

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handlePlay}
        aria-pressed={isPlayingNormal}
        className={`inline-flex items-center gap-1.5 rounded-[9px] border font-semibold transition cursor-pointer ${pad} ${mainClass}`}
        aria-label={
          isPlayingNormal
            ? `Detener ${label || 'audio'}`
            : label || 'Escuchar audio en portugués de Portugal'
        }
      >
        {isPlayingNormal ? (
          <>
            <Square className="h-3 w-3 fill-current" />
            <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
              <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '0ms' }} />
              <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '160ms' }} />
              <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '320ms' }} />
            </span>
          </>
        ) : (
          <Play className="h-3 w-3 fill-current" />
        )}
        <span>{isPlayingNormal ? 'Detener' : label || 'Escuchar'}</span>
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={handleSlow}
          aria-pressed={isPlayingSlow}
          aria-label={
            isPlayingSlow
              ? 'Detener audio lento'
              : 'Reproducir más lento manteniendo el tono natural'
          }
          className={`inline-flex items-center gap-1 rounded-[9px] border tabular-nums font-medium transition cursor-pointer ${
            compact ? 'px-2 py-1 text-[11.5px]' : 'px-2.5 py-1.5 text-xs'
          } ${
            isPlayingSlow
              ? 'bg-[#C4532D] text-[#FFFDF8] border-[#C4532D]'
              : 'bg-[#FFFDF8] text-[#5F5A4F] border-[#D9CCB5] hover:bg-[#FEF4D4] hover:text-[#16233B] hover:border-[#E5A317]'
          }`}
          title="Reproducir más lento manteniendo el tono natural"
        >
          {isPlayingSlow && <Square className="h-2.5 w-2.5 fill-current" />}
          <span>{slowAudioId ? 'Lento' : '0.76x'}</span>
        </button>
      )}
    </div>
  );
};
