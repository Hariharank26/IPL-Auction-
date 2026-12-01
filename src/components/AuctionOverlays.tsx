import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { AuctionPlayer, RoomTeam } from '../types/auction';
import { TEAMS } from '../data/teams';
import { formatCurrencyCr } from '../data/config';
import { Trophy, AlertCircle, Gavel, CheckCircle2, Shield, X, Sparkles } from 'lucide-react';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { soundManager } from '../utils/audio';

interface SoldOverlayProps {
  player: AuctionPlayer | null;
  winnerTeam: RoomTeam | null;
  soldPrice: number;
  onDismiss?: () => void;
}

export const SoldOverlay: React.FC<SoldOverlayProps> = ({
  player,
  winnerTeam,
  soldPrice,
  onDismiss
}) => {
  const [hammerStruck, setHammerStruck] = useState(false);
  const [flashActive, setFlashActive] = useState(true);

  useEffect(() => {
    if (winnerTeam) {
      // Sound effect
      soundManager.playSoldSound();

      // Quick hammer impact trigger
      const hammerTimer = setTimeout(() => {
        setHammerStruck(true);
      }, 100);

      // Flash wash duration
      const flashTimer = setTimeout(() => {
        setFlashActive(false);
      }, 500);

      // Confetti burst
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.55 },
        colors: [winnerTeam.teamConfig?.primaryColor || '#F4BD59', '#A3FF65', '#ffffff', '#F4BD59']
      });

      return () => {
        clearTimeout(hammerTimer);
        clearTimeout(flashTimer);
      };
    }
  }, [winnerTeam]);

  useEffect(() => {
    // Auto-dismiss safety timeout after 3.8 seconds
    const timer = setTimeout(() => {
      onDismiss?.();
    }, 3800);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!player || !winnerTeam) return null;

  const teamConfig = TEAMS[winnerTeam.teamId] || winnerTeam.teamConfig;
  const teamColor = teamConfig.primaryColor || '#3b82f6';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-2xl flex flex-col items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 select-none cursor-pointer"
      onClick={onDismiss}
    >
      {/* Team Color Stadium Ambient Glow */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
          flashActive ? 'opacity-30' : 'opacity-10'
        }`}
        style={{ backgroundColor: teamColor }}
      />

      <div
        className="bg-[#12141c]/90 border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-lg w-full text-center shadow-[0_25px_80px_rgba(0,0,0,0.85)] relative overflow-hidden cursor-default transition-all duration-300 backdrop-blur-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="absolute top-4 right-4 text-white/50 hover:text-white w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition cursor-pointer z-20 flex items-center justify-center apple-press"
            title="Dismiss overlay"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Ambient Top Light */}
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-3xl opacity-35 pointer-events-none"
          style={{ backgroundColor: teamColor }}
        />

        {/* Animated Hammer Down Badge */}
        <div className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide mb-3 shadow-md font-body bg-[#30D158] text-black">
          <Gavel className={`w-3.5 h-3.5 transition-transform duration-200 ${hammerStruck ? 'rotate-[-20deg] scale-110' : 'rotate-12'}`} />
          <span>HAMMER STRUCK • SOLD</span>
        </div>

        {/* Player Spotlight Card */}
        <div className="flex items-center justify-center gap-3.5 mb-3.5 bg-white/[0.04] p-3 rounded-2xl border border-white/[0.08] backdrop-blur-xl">
          <img
            src={getPlayerPhotoUrl(player)}
            alt={player.name}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player);
            }}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl object-cover border border-white/20 shadow-md shrink-0"
          />
          <div className="text-left min-w-0 flex-1">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-none font-display truncate">
              {player.name}
            </h2>
            <p className="text-xs text-white/60 font-body mt-1 flex items-center gap-1.5">
              <span>{player.role.replace('_', ' ')}</span>
              <span className="text-white/30">•</span>
              <span className="text-[#FF9F0A] font-semibold font-mono">Points Sealed</span>
              <span className="text-white/30">•</span>
              <span>{player.isIndian ? '🇮🇳 India' : '✈️ Overseas'}</span>
            </p>
          </div>
        </div>

        {/* Franchise Plaque */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-3.5 mb-4 flex items-center justify-center gap-3.5 shadow-sm backdrop-blur-xl">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-md border border-white/20 shrink-0 font-display"
            style={{ backgroundColor: teamColor }}
          >
            {teamConfig.abbr}
          </div>
          <div className="text-left min-w-0">
            <p className="text-[10px] uppercase text-white/45 font-medium tracking-wider font-body">
              ACQUIRED BY
            </p>
            <h4 className="text-lg font-bold text-white font-display tracking-tight truncate">
              {teamConfig.name}
            </h4>
            <p className="text-xs text-[#30D158] font-medium font-body">
              Manager: {winnerTeam.participantName}
            </p>
          </div>
        </div>

        {/* Winning Bid Grand Price */}
        <div>
          <span className="text-[11px] font-medium text-white/50 tracking-wider font-body block mb-0.5">
            FINAL HAMMER PRICE
          </span>
          <p className="text-4xl sm:text-5xl font-bold tracking-tight text-[#FFD60A] font-mono tabular-nums leading-none drop-shadow-[0_4px_25px_rgba(255,214,10,0.35)]">
            ₹{(soldPrice / 100).toFixed(2)}{' '}
            <span className="text-xl sm:text-2xl text-[#FFD60A]/80 font-semibold font-body">Crores</span>
          </p>
        </div>
      </div>
    </div>
  );
};

interface UnsoldOverlayProps {
  player: AuctionPlayer | null;
  onDismiss?: () => void;
}

export const UnsoldOverlay: React.FC<UnsoldOverlayProps> = ({ player, onDismiss }) => {
  useEffect(() => {
    // Quiet unsold gavel pass
    soundManager.playUnsoldSound();

    // Safety auto-dismiss after 3.2 seconds
    const timer = setTimeout(() => {
      onDismiss?.();
    }, 3200);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!player) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-2xl flex flex-col items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 select-none cursor-pointer"
      onClick={onDismiss}
    >
      <div
        className="bg-[#12141c]/90 border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-md w-full text-center shadow-2xl relative cursor-default transition-all backdrop-blur-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="absolute top-4 right-4 text-white/50 hover:text-white w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition cursor-pointer z-20 flex items-center justify-center apple-press"
            title="Dismiss overlay"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Quiet Somber Transition Indicator */}
        <div className="inline-flex items-center gap-2 bg-[#FF453A]/15 border border-[#FF453A]/30 px-4 py-1.5 rounded-full text-[#FF453A] text-xs font-semibold tracking-wide mb-4 font-body">
          <AlertCircle className="w-3.5 h-3.5 text-[#FF453A]" />
          <span>AUCTIONEER GAVEL • NO BIDS</span>
        </div>

        <div className="flex items-center justify-center gap-3.5 mb-3.5 bg-white/[0.04] p-3 rounded-2xl border border-white/[0.08] backdrop-blur-xl">
          <img
            src={getPlayerPhotoUrl(player)}
            alt={player.name}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player);
            }}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-2xl object-cover border border-white/20 shrink-0 opacity-70"
          />
          <div className="text-left min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-none font-display truncate">
              {player.name}
            </h2>
            <p className="text-xs text-white/50 font-body mt-1">
              {player.role.replace('_', ' ')} • Base: <span className="font-mono tabular-nums text-white/80">{formatCurrencyCr(player.basePrice)}</span>
            </p>
          </div>
        </div>

        <div className="bg-white/[0.03] border border-[#FF453A]/20 rounded-2xl p-4 shadow-sm backdrop-blur-xl">
          <p className="text-2xl sm:text-3xl font-bold text-[#FF453A] tracking-tight font-display leading-none">
            Passed Unsold
          </p>
          <p className="text-xs text-white/50 mt-1.5 font-body">
            Player remains in reserve pool for accelerated re-auction
          </p>
        </div>
      </div>
    </div>
  );
};
