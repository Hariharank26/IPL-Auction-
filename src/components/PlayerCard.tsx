import React, { useState, useEffect } from 'react';
import { AuctionPlayer } from '../types/auction';
import { formatCurrencyCr } from '../data/config';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { getPlayerStats } from '../data/playerStats';
import {
  TrendingUp,
  Zap,
  Target,
  BarChart2,
  Shield,
  Award,
  ChevronRight
} from 'lucide-react';

interface PlayerCardProps {
  player: AuctionPlayer | null;
  totalPoolCount: number;
  currentIndex: number;
  onOpenCatalog?: () => void;
  onOpenScouting?: () => void;
}

export const getRoleLabel = (role: string) => {
  switch (role) {
    case 'BATSMAN':
      return 'Top-Order Batter';
    case 'WICKETKEEPER':
      return 'Wicketkeeper-Batter';
    case 'ALL_ROUNDER':
      return 'Elite All-Rounder';
    case 'FAST_BOWLER':
      return 'Strike Fast Bowler';
    case 'SPIN_BOWLER':
      return 'Mystery Spinner';
    default:
      return role;
  }
};

/** Compact Mobile Header Bar for fast-paced live bidding */
export const MobilePlayerBar: React.FC<{
  player: AuctionPlayer | null;
  totalPoolCount: number;
  onOpenStats?: () => void;
  onOpenCatalog?: () => void;
}> = ({ player, totalPoolCount, onOpenStats, onOpenCatalog }) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [player?.id]);

  if (!player) {
    return (
      <div className="w-full bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-2.5 flex items-center justify-between shadow-sm">
        <span className="text-xs text-white/45 italic font-body">Waiting for next player on podium...</span>
      </div>
    );
  }

  return (
    <div
      onClick={onOpenStats}
      className="w-full bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-2 flex items-center justify-between gap-2.5 shadow-md active:scale-[0.98] transition-all cursor-pointer shrink-0 apple-press"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="w-12 h-12 rounded-xl bg-black/60 border border-white/15 overflow-hidden flex-shrink-0 relative shadow-sm">
          <img
            src={imageError ? generatePlayerAvatarSvg(player) : getPlayerPhotoUrl(player)}
            alt={player.name}
            onError={() => setImageError(true)}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <span className="absolute bottom-0 right-0 bg-black/85 border-t border-l border-amber-400/40 text-amber-300 text-[9px] font-bold px-1.5 leading-tight rounded-tl font-mono">
            ? PTS
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[9px] font-body font-medium px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-white/90">
              Lot #{player.sequence}/{totalPoolCount}
            </span>
            <span className="text-xs">
              {player.isIndian ? '🇮🇳' : '✈️'}
            </span>
          </div>

          <h4 className="text-sm font-semibold text-white truncate leading-tight font-display tracking-tight">
            {player.name}
          </h4>

          <p className="text-[11px] text-white/60 font-body truncate">
            {getRoleLabel(player.role)} • Base: <strong className="text-[#FF9F0A] font-medium font-mono tabular-nums">{formatCurrencyCr(player.basePrice)}</strong>
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenStats?.();
        }}
        className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] font-medium tracking-wide shrink-0 cursor-pointer transition apple-press font-body"
      >
        <BarChart2 className="w-3.5 h-3.5 text-white/80" />
        <span>Profile</span>
      </button>
    </div>
  );
};

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  totalPoolCount,
  currentIndex,
  onOpenCatalog,
  onOpenScouting
}) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [player?.id]);

  if (!player) {
    return (
      <section className="w-full bg-[#12141c]/75 backdrop-blur-2xl rounded-3xl border border-white/[0.08] overflow-hidden flex flex-col items-center justify-center p-6 text-center h-full min-h-[360px] shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-3xl mb-3 shadow-inner">
          🏏
        </div>
        <p className="text-xs font-medium uppercase text-white/45 tracking-widest font-body">
          Waiting for next player on auction podium...
        </p>
      </section>
    );
  }

  const stats = getPlayerStats(player);

  return (
    <section className="w-full bg-[#12141c]/75 backdrop-blur-2xl rounded-3xl border border-white/[0.08] overflow-hidden flex flex-col select-none shadow-[0_16px_40px_rgba(0,0,0,0.45)] h-full relative transition-all">
      {/* Stadium Light Cone */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 blur-2xl rounded-full pointer-events-none bg-[#30D158]/10" />

      {/* 1. Header Image & Crest */}
      <div className="relative h-44 sm:h-52 bg-[#0a0c12] flex items-end justify-center overflow-hidden shrink-0">
        <div className="absolute inset-0 bg-stadium-mesh opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12141c] via-[#12141c]/40 to-transparent z-10" />

        {/* Player Photo */}
        <img
          src={imageError ? generatePlayerAvatarSvg(player) : getPlayerPhotoUrl(player)}
          alt={player.name}
          onError={() => setImageError(true)}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-95 transition-transform duration-300"
        />

        {/* Top Lot Tag & Country */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between">
          {onOpenCatalog ? (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="bg-black/60 backdrop-blur-md hover:bg-black/80 border border-white/15 hover:border-white/30 text-white text-[11px] px-3 py-1 rounded-full font-body font-medium shadow-sm flex items-center gap-1.5 cursor-pointer transition apple-press"
            >
              <span className="text-white/50">Lot</span> #{player.sequence}/{totalPoolCount}
              <span className="text-[#FF9F0A] text-[10px] font-semibold ml-0.5">Register</span>
            </button>
          ) : (
            <span className="bg-black/60 backdrop-blur-md border border-white/15 text-white text-[11px] px-3 py-1 rounded-full font-body font-medium shadow-sm">
              <span className="text-white/50">Lot</span> #{player.sequence}/{totalPoolCount}
            </span>
          )}
          <span className="bg-black/60 backdrop-blur-md border border-white/15 text-[11px] px-3 py-1 rounded-full font-medium text-white shadow-sm font-body">
            {player.isIndian ? '🇮🇳 India' : '✈️ Overseas'}
          </span>
        </div>

        {/* Sealed Points Badge (Revealed at Auction End) */}
        <div
          className="absolute top-12 left-3 z-20 flex flex-col items-center bg-black/70 backdrop-blur-md border border-amber-400/35 rounded-2xl px-2.5 py-1.5 shadow-lg"
          title="Player points are sealed until the end of the auction"
        >
          <span className="text-[8px] uppercase font-bold tracking-widest text-amber-300/80 font-body">PTS</span>
          <span className="text-xl font-bold font-display leading-none text-amber-300 tabular-nums">
            ?
          </span>
          <span className="text-[8px] uppercase font-semibold tracking-wider text-white/50 mt-0.5 font-body">
            Sealed
          </span>
        </div>

        {/* Player Name */}
        <div className="absolute bottom-3 left-3 right-3 z-20">
          <h2 className="text-xl sm:text-2xl font-bold leading-tight text-white font-display tracking-tight drop-shadow truncate">
            {player.name}
          </h2>
        </div>
      </div>

      {/* 2. Attributes & Stats Section */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3 overflow-y-auto no-scrollbar bg-transparent">
        {/* Role Banner */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl px-3.5 py-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-white/45 tracking-wider uppercase font-body">
            Specialization
          </span>
          <span className="text-xs font-semibold text-[#30D158] font-body">
            {getRoleLabel(player.role)}
          </span>
        </div>

        {/* Attributes Bars */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-2.5 text-center">
            <div className="flex justify-between items-center mb-1.5 text-xs font-body">
              <span className="text-white/45 font-medium">BAT</span>
              <strong className="text-white font-semibold font-mono tabular-nums">{player.battingRating}</strong>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-[#FF9F0A] rounded-full"
                style={{ width: `${player.battingRating}%` }}
              />
            </div>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-2.5 text-center">
            <div className="flex justify-between items-center mb-1.5 text-xs font-body">
              <span className="text-white/45 font-medium">BOWL</span>
              <strong className="text-white font-semibold font-mono tabular-nums">{player.bowlingRating}</strong>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-400 rounded-full"
                style={{ width: `${player.bowlingRating}%` }}
              />
            </div>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-2.5 text-center">
            <div className="flex justify-between items-center mb-1.5 text-xs font-body">
              <span className="text-white/45 font-medium">FIELD</span>
              <strong className="text-white font-semibold font-mono tabular-nums">{player.fieldingRating}</strong>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-[#30D158] rounded-full"
                style={{ width: `${player.fieldingRating}%` }}
              />
            </div>
          </div>
        </div>

        {/* Real T20 Stats Mini Grid */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-3">
          <div className="flex items-center justify-between mb-2 text-xs font-body">
            <span className="text-white/45 font-medium uppercase tracking-wider text-[10px]">Career Record</span>
            {onOpenScouting && (
              <button
                type="button"
                onClick={onOpenScouting}
                className="text-[#30D158] hover:underline font-medium text-xs flex items-center gap-0.5 cursor-pointer apple-press"
              >
                <span>Scout Dossier</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center font-mono">
            <div className="bg-white/[0.04] p-1.5 rounded-xl border border-white/[0.06]">
              <span className="text-[9px] text-white/40 block font-body">MAT</span>
              <span className="text-xs font-semibold text-white tabular-nums">{stats?.matches || 30}</span>
            </div>
            <div className="bg-white/[0.04] p-1.5 rounded-xl border border-white/[0.06]">
              <span className="text-[9px] text-white/40 block font-body">RUNS</span>
              <span className="text-xs font-semibold text-[#FF9F0A] tabular-nums">{stats?.runs ?? '—'}</span>
            </div>
            <div className="bg-white/[0.04] p-1.5 rounded-xl border border-white/[0.06]">
              <span className="text-[9px] text-white/40 block font-body">SR</span>
              <span className="text-xs font-semibold text-[#30D158] tabular-nums">{stats?.strikeRate ?? '—'}</span>
            </div>
            <div className="bg-white/[0.04] p-1.5 rounded-xl border border-white/[0.06]">
              <span className="text-[9px] text-white/40 block font-body">WKTS</span>
              <span className="text-xs font-semibold text-cyan-300 tabular-nums">{stats?.wickets ?? '—'}</span>
            </div>
          </div>
        </div>

        {/* Base Price Plaque */}
        <div className="bg-white/[0.05] border border-white/[0.1] rounded-2xl p-3 flex items-center justify-between shrink-0 shadow-sm">
          <span className="text-[11px] uppercase font-body font-semibold text-white/50 tracking-wider">
            Opening Base Reserve
          </span>
          <span className="text-base sm:text-lg font-bold text-[#FF9F0A] font-mono tabular-nums">
            {formatCurrencyCr(player.basePrice)}
          </span>
        </div>
      </div>
    </section>
  );
};
