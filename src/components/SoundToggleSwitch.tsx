import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface SoundToggleSwitchProps {
  isMuted: boolean;
  onToggle: () => void;
  id?: string;
}

export const SoundToggleSwitch: React.FC<SoundToggleSwitchProps> = ({
  isMuted,
  onToggle,
  id = 'sound-toggle-switch'
}) => {
  return (
    <button
      id={id}
      type="button"
      onClick={onToggle}
      className={`relative inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium font-body transition-all cursor-pointer backdrop-blur-xl apple-press shrink-0 border ${
        isMuted
          ? 'bg-[#FF453A]/15 hover:bg-[#FF453A]/25 border-[#FF453A]/30 text-[#FF453A] shadow-[0_2px_8px_rgba(255,69,58,0.2)]'
          : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.12] text-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
      }`}
      title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
      aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
    >
      {isMuted ? (
        <VolumeX className="w-3.5 h-3.5 text-[#FF453A] shrink-0" />
      ) : (
        <Volume2 className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
      )}
      <span className="hidden sm:inline font-body text-xs font-medium">
        {isMuted ? 'Muted' : 'Sound'}
      </span>
    </button>
  );
};
