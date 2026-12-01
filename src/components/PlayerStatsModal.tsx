import React, { useEffect } from 'react';
import { PlayerData, AuctionPlayer } from '../types/auction';
import { formatCurrencyCr } from '../data/config';
import { TEAMS } from '../data/teams';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { getPlayerStats } from '../data/playerStats';
import { PlayerStatsTerminalCard } from './PlayerStatsTerminalCard';
import {
  X,
  Flame,
  CheckCircle2,
  AlertCircle,
  Zap
} from 'lucide-react';

interface PlayerStatsModalProps {
  player: PlayerData | AuctionPlayer | null;
  isOpen: boolean;
  onClose: () => void;
  canonicalLotNumber?: number;
  hideOverallPoints?: boolean;
  liveStatus?: {
    status: 'PENDING' | 'LIVE' | 'SOLD' | 'UNSOLD' | 'UPCOMING' | 'WAITING' | string;
    teamId?: string;
    soldPrice?: number;
  } | null;
}

export const PlayerStatsModal: React.FC<PlayerStatsModalProps> = ({
  player,
  isOpen,
  onClose,
  canonicalLotNumber,
  hideOverallPoints = true,
  liveStatus
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !player) return null;

  const soldTeam = liveStatus?.teamId ? TEAMS[liveStatus.teamId as keyof typeof TEAMS] : null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-2xl animate-in fade-in duration-300"
      onClick={onClose}
    >
      {/* Centered Spotlight Player Card */}
      <div
        className="relative w-full max-w-sm sm:max-w-md bg-[#12141c]/90 border border-white/[0.12] rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 backdrop-blur-3xl font-body"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Glass Header Ribbon */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white/[0.03] backdrop-blur-md border-b border-white/[0.08] shrink-0 z-20">
          <div className="flex items-center gap-2">
            <span className="bg-white/10 text-white font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full border border-white/10 tabular-nums">
              {canonicalLotNumber ? `Lot #${canonicalLotNumber}` : 'Auction Pool'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/70 hover:text-white flex items-center justify-center transition-all cursor-pointer apple-press"
            title="Close card (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Card Body */}
        <div className="overflow-y-auto p-3.5 sm:p-4 space-y-3 no-scrollbar">
          {/* Collectible Trading Card Hero Poster */}
          <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-white/[0.03] border border-white/[0.08] shadow-inner flex items-end justify-center">
            {/* Ambient Spotlight */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-[#0A84FF]/15 blur-2xl rounded-full pointer-events-none" />

            {/* High-definition Player Photo */}
            <img
              src={getPlayerPhotoUrl(player, { revealOverall: !hideOverallPoints })}
              alt={player.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player, { revealOverall: !hideOverallPoints });
              }}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top opacity-95 scale-105"
            />

            {/* Gradient Overlay for bottom text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#12141c] via-[#12141c]/50 to-transparent" />

            {/* Points Crest Shield at Top-Left */}
            <div
              className="absolute top-2.5 left-2.5 z-10 flex flex-col items-center bg-black/70 border border-white/20 rounded-xl px-2 py-1 shadow-md backdrop-blur-xl"
              title={hideOverallPoints ? 'Overall points are revealed at the end of the auction' : 'Official Player Points'}
            >
              <span className="text-[8px] uppercase font-semibold tracking-wider text-white/60">
                {hideOverallPoints ? 'PTS' : 'OVR'}
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono leading-none text-[#FFD60A] tabular-nums">
                {hideOverallPoints ? '?' : player.overallRating}
              </span>
              {hideOverallPoints && (
                <span className="text-[7px] uppercase font-semibold tracking-wider text-amber-300/75 mt-0.5">
                  Sealed
                </span>
              )}
            </div>

            {/* Nationality Flag Badge at Top-Right */}
            <div className="absolute top-2.5 right-2.5 z-10 bg-black/60 border border-white/20 px-2 py-0.5 rounded-full text-[10px] font-medium text-white shadow-md flex items-center gap-1 backdrop-blur-md">
              <span>{player.isIndian ? '🇮🇳 India' : '✈️ Overseas'}</span>
            </div>

            {/* Player Name and Role in Bottom Banner */}
            <div className="absolute bottom-2.5 left-3 right-3 z-10">
              <h2 className="text-xl sm:text-2xl font-bold text-white font-display uppercase tracking-tight leading-tight truncate">
                {player.name}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs">
                <span className="bg-white/10 text-white/90 border border-white/15 font-semibold px-2 py-0.5 rounded-full uppercase font-body text-[10px]">
                  {player.role.replace('_', ' ')}
                </span>
                <span className="text-white/60 text-[11px] font-body">
                  {player.nationality}
                </span>
              </div>
            </div>
          </div>

          {/* Pricing & Auction Status Row */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-2.5 flex items-center justify-between shadow-sm backdrop-blur-xl">
            <div>
              <span className="text-[10px] uppercase font-medium text-white/45 block font-body">Base Reserve</span>
              <span className="text-base font-bold text-white font-mono tabular-nums block">
                {formatCurrencyCr(player.basePrice)}
              </span>
            </div>

            <div>
              {liveStatus ? (
                liveStatus.status === 'SOLD' && soldTeam ? (
                  <span
                    className="text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded-full text-white inline-flex items-center gap-1 shadow font-body"
                    style={{ backgroundColor: soldTeam.primaryColor }}
                  >
                    <CheckCircle2 className="w-3 h-3" /> Sold ({soldTeam.shortName}) ₹{((liveStatus.soldPrice || 0) / 100).toFixed(2)} Cr
                  </span>
                ) : liveStatus.status === 'LIVE' ? (
                  <span className="bg-[#FF453A] text-white text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow animate-pulse font-body">
                    <Flame className="w-3 h-3" /> Live on Stage
                  </span>
                ) : liveStatus.status === 'UNSOLD' ? (
                  <span className="bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/30 text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded-full inline-flex items-center gap-1 font-body">
                    <AlertCircle className="w-3 h-3 text-[#FF453A]" /> Unsold
                  </span>
                ) : (
                  <span className="bg-white/10 text-white/70 border border-white/10 text-[10px] font-medium tracking-wider px-2.5 py-1 rounded-full font-body inline-flex">
                    Upcoming Lot
                  </span>
                )
              ) : (
                <span className="text-[10px] text-[#30D158] font-medium bg-[#30D158]/10 border border-[#30D158]/30 px-2.5 py-1 rounded-full inline-flex font-body">
                  Registered Lot
                </span>
              )}
            </div>
          </div>

          {/* 3. Apple Telemetry Widget */}
          <PlayerStatsTerminalCard player={player} />

          {/* Tactical Scout Rating Progress Bars */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-2.5 space-y-2 backdrop-blur-xl">
            <span className="text-[10px] uppercase font-semibold text-[#0A84FF] flex items-center gap-1 border-b border-white/[0.06] pb-1 font-body">
              <Zap className="w-3 h-3 text-[#0A84FF]" /> Scout Attribute Ratings
            </span>
            <div className="space-y-1.5 font-body text-xs">
              <div>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-white/60">Batting Skill</span>
                  <span className="font-bold text-white font-mono tabular-nums">{player.battingRating}/100</span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#0A84FF] h-full rounded-full" style={{ width: `${player.battingRating}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-white/60">Bowling Variation</span>
                  <span className="font-bold text-white font-mono tabular-nums">{player.bowlingRating}/100</span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#30D158] h-full rounded-full" style={{ width: `${player.bowlingRating}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-white/60">Fielding & Reflexes</span>
                  <span className="font-bold text-white font-mono tabular-nums">{player.fieldingRating}/100</span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#FFD60A] h-full rounded-full" style={{ width: `${player.fieldingRating}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer Quick Dismiss */}
        <div className="px-4 py-2.5 bg-white/[0.02] border-t border-white/[0.08] flex items-center justify-between shrink-0">
          <span className="text-[10px] font-body text-white/40">
            Tap outside or press ESC to dismiss
          </span>
          <button
            onClick={onClose}
            className="apple-btn-system-blue text-xs px-4 py-1.5 cursor-pointer apple-press"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
