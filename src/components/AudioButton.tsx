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
        ? 'bg-[#2B6338] text-white border-[#2B6338]'
        : 'bg-white text-[#2B6338] border-[#D7E6D9] hover:bg-[#EDF3EC]'
      : variant === 'subtle'
      ? isPlayingNormal
        ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
        : 'bg-white text-[#37352F] border-[#E3E2DF] hover:bg-[#F7F6F3]'
      : isPlayingNormal
      ? 'bg-[#2383E2] text-white border-[#2383E2]'
      : 'bg-[#1A1A1A] text-white border-[#1A1A1A] hover:bg-[#33322E]';

  const pad = compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-[13px]';

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handlePlay}
        aria-pressed={isPlayingNormal}
        className={`inline-flex items-center gap-1.5 rounded-[6px] border font-medium transition cursor-pointer ${pad} ${mainClass}`}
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
          className={`inline-flex items-center gap-1 rounded-[6px] border tabular-nums font-medium transition cursor-pointer ${
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
          } ${
            isPlayingSlow
              ? 'bg-[#2383E2] text-white border-[#2383E2]'
              : 'bg-white text-[#6F6E69] border-[#E3E2DF] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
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
