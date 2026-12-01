import React, { useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  AuctionPlayer,
  AuctionState,
  BiddingWarState,
  RoomTeam,
  TeamId,
} from '../types/auction';
import {
  AUCTION_CONFIG,
  formatCurrencyCr,
  getAvailableBidOptions,
  getNextRequiredBidLakhs,
} from '../data/config';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { getPlayerStats } from '../data/playerStats';
import { getAuctionSetLabel, getTeamSpotlightColor } from '../data/rtm';
import { TEAMS } from '../data/teams';
import { Gavel, Flame, Zap, ArrowUpRight, ShieldOff, BarChart2, User } from 'lucide-react';

interface WarRoomCenterPodiumProps {
  auctionState: AuctionState;
  player: AuctionPlayer | null;
  playersPool: AuctionPlayer[];
  currentPlayerIndex: number;
  currentBid: number;
  highestBidderTeamId: TeamId | null;
  highestBidderName: string | null;
  biddingEndsAt: number;
  countdownSeconds: number;
  myTeam: RoomTeam | null;
  passedTeamIds?: TeamId[];
  isAcceleratedRound?: boolean;
  biddingWar?: BiddingWarState;
  maxSquad: number;
  canTeamBid: (teamId: TeamId, amount: number) => { canBid: boolean; reason?: string };
  onPlaceBid: (amount: number) => void;
  onPassLot: () => void;
  onOpenScouting: () => void;
  onOpenFullStats: () => void;
}

function getCountryFlag(nationality: string, isIndian: boolean): string {
  if (isIndian || nationality.toLowerCase() === 'india') return '🇮🇳';
  const nat = nationality.toLowerCase();
  if (nat.includes('australia')) return '🇦🇺';
  if (nat.includes('england')) return '🏴󠁧󠁢󠁥󠁮󠁧󠁿';
  if (nat.includes('south africa')) return '🇿🇦';
  if (nat.includes('new zealand')) return '🇳🇿';
  if (nat.includes('west indies')) return '🌴';
  if (nat.includes('afghanistan')) return '🇦🇫';
  if (nat.includes('sri lanka')) return '🇱🇰';
  if (nat.includes('bangladesh')) return '🇧🇩';
  return '🌍';
}

function getRoleDisplay(role: string): { icon: string; label: string } {
  switch (role) {
    case 'BATSMAN':
      return { icon: '🏏', label: 'Batter' };
    case 'WICKETKEEPER':
      return { icon: '🧤', label: 'Wicketkeeper' };
    case 'ALL_ROUNDER':
      return { icon: '⚔️', label: 'All-Rounder' };
    case 'FAST_BOWLER':
      return { icon: '⚡', label: 'Fast Bowler' };
    case 'SPIN_BOWLER':
      return { icon: '🎯', label: 'Spinner' };
    default:
      return { icon: '🏏', label: role };
  }
}

export const WarRoomCenterPodium: React.FC<WarRoomCenterPodiumProps> = ({
  auctionState,
  player,
  playersPool,
  currentPlayerIndex,
  currentBid,
  highestBidderTeamId,
  highestBidderName,
  biddingEndsAt,
  countdownSeconds,
  myTeam,
  passedTeamIds = [],
  isAcceleratedRound,
  biddingWar,
  maxSquad,
  canTeamBid,
  onPlaceBid,
  onPassLot,
  onOpenScouting,
  onOpenFullStats,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(countdownSeconds * 1000);
  const lastFiredSoldIdRef = useRef<string | null>(null);

  // Server-authoritative timer via requestAnimationFrame
  useEffect(() => {
    let rafId: number;

    const tick = () => {
      if (auctionState === 'BIDDING' && biddingEndsAt > 0) {
        setRemainingMs(Math.max(0, biddingEndsAt - Date.now()));
        rafId = requestAnimationFrame(tick);
      } else {
        setRemainingMs(Math.max(0, countdownSeconds * 1000));
      }
    };

    if (auctionState === 'BIDDING' && biddingEndsAt > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      setRemainingMs(Math.max(0, countdownSeconds * 1000));
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [auctionState, biddingEndsAt, countdownSeconds]);

  // Preload the next 3 players' cutout portraits in the background to prevent flicker
  useEffect(() => {
    if (!playersPool.length) return;
    for (let offset = 1; offset <= 3; offset++) {
      const nextP = playersPool[currentPlayerIndex + offset];
      if (nextP) {
        const img = new Image();
        img.src = getPlayerPhotoUrl(nextP);
      }
    }
  }, [playersPool, currentPlayerIndex]);

  // Subtle celebratory confetti burst when a lot is SOLD
  useEffect(() => {
    if (auctionState === 'SOLD' && player && lastFiredSoldIdRef.current !== player.id) {
      lastFiredSoldIdRef.current = player.id;
      const color = highestBidderTeamId ? getTeamSpotlightColor(highestBidderTeamId) : '#10B981';
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.45 },
        colors: [color, '#F59E0B', '#FFFFFF'],
        disableForReducedMotion: true,
      });
    } else if (auctionState === 'PLAYER_REVEAL') {
      lastFiredSoldIdRef.current = null;
    }
  }, [auctionState, player?.id, highestBidderTeamId]);

  if (!player) {
    return (
      <section className="war-room-card rounded-xl flex items-center justify-center h-full min-h-0 p-6">
        <div className="war-room-grain absolute inset-0" aria-hidden="true" />
        <p className="relative z-10 font-display text-xl text-white/50 uppercase tracking-wider">
          Preparing Next Auction Lot…
        </p>
      </section>
    );
  }

  const stats = getPlayerStats(player);
  const roleInfo = getRoleDisplay(player.role);
  const flag = getCountryFlag(player.nationality, player.isIndian);
  const isBowler = player.role === 'FAST_BOWLER' || player.role === 'SPIN_BOWLER';

  const spotlightTeamId = highestBidderTeamId || player.previousTeamId || null;
  const spotlightHex = getTeamSpotlightColor(spotlightTeamId);
  const leadingTeam = highestBidderTeamId ? TEAMS[highestBidderTeamId] : null;
  const prevTeam = player.previousTeamId ? TEAMS[player.previousTeamId] : null;

  // Countdown SVG Ring Geometry
  const maxDurationMs =
    auctionState === 'PLAYER_REVEAL'
      ? AUCTION_CONFIG.TIMERS.REVEAL_SECONDS * 1000
      : AUCTION_CONFIG.TIMERS.BIDDING_SECONDS * 1000;
  const clampedFraction = Math.min(1, Math.max(0, remainingMs / Math.max(1, maxDurationMs)));
  const secondsDisplay = (remainingMs / 1000).toFixed(1);
  const isFinal5s = auctionState === 'BIDDING' && remainingMs > 0 && remainingMs <= 5000;
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - clampedFraction);

  // Bid Options & Eligibility
  const isBiddingOrReveal = auctionState === 'BIDDING' || auctionState === 'PLAYER_REVEAL';
  const isMyTeamHighest = myTeam ? highestBidderTeamId === myTeam.teamId : false;
  const hasPassed = myTeam ? passedTeamIds.includes(myTeam.teamId) : false;
  const mySquadFull = myTeam ? myTeam.squad.length >= maxSquad : true;

  const minNextBid = getNextRequiredBidLakhs(currentBid, player.basePrice);
  const bidOptions = myTeam
    ? getAvailableBidOptions(currentBid, player.basePrice, myTeam.remainingPurse)
    : [];
  const primaryBid = bidOptions[0] ?? minNextBid;
  const jumpOptions = bidOptions.slice(1);
  const primaryValidation = myTeam
    ? canTeamBid(myTeam.teamId, primaryBid)
    : { canBid: false, reason: 'Spectating' };
  const canPlacePrimary =
    isBiddingOrReveal && !isMyTeamHighest && !mySquadFull && primaryValidation.canBid;

  const isSlamState = auctionState === 'SOLD' || auctionState === 'UNSOLD';

  return (
    <section
      className={`war-room-card rounded-xl flex flex-col justify-between h-full min-h-0 overflow-hidden relative transition-all duration-500 ${
        isSlamState ? 'animate-stamp-shake' : ''
      }`}
    >
      {/* Dynamic Team Spotlight Radial Glow (~8% opacity) */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-500 z-0"
        style={{
          background: `radial-gradient(circle at 50% 34%, ${spotlightHex}14 0%, transparent 65%)`,
        }}
        aria-hidden="true"
      />
      <div className="war-room-grain absolute inset-0 z-0" aria-hidden="true" />

      {/* Top Strip: Current Set Label + Circular Countdown Ring */}
      <header className="relative z-10 px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-body text-white/60">
            <span className="font-semibold text-[#F59E0B] uppercase tracking-wider truncate">
              {getAuctionSetLabel(player.role, isAcceleratedRound)}
            </span>
            <span className="text-white/25">·</span>
            <span className="font-mono text-white/75 tabular-nums shrink-0">
              Lot #{player.sequence}/{playersPool.length || 100}
            </span>
          </div>

          {biddingWar?.active && (
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-display font-bold uppercase tracking-wider text-[#F59E0B]">
              <Flame className="w-3.5 h-3.5 text-[#EF4444] fill-[#EF4444]" />
              <span>
                Bidding War: {TEAMS[biddingWar.teamAId]?.abbr} vs {TEAMS[biddingWar.teamBId]?.abbr} ({biddingWar.streak} bids)
              </span>
            </div>
          )}
        </div>

        {/* Circular SVG Countdown Ring */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right hidden sm:block">
            <span className="block text-[10px] uppercase tracking-wider text-white/40 font-body">
              {auctionState === 'PLAYER_REVEAL'
                ? 'Opening'
                : auctionState === 'BIDDING'
                ? 'Clock'
                : auctionState === 'SOLD'
                ? 'Hammer Down'
                : auctionState === 'UNSOLD'
                ? 'Passed'
                : 'RTM'}
            </span>
            <span
              className={`font-timer font-extrabold text-xl leading-none tabular-nums ${
                isFinal5s ? 'text-[#EF4444]' : 'text-white'
              }`}
            >
              {auctionState === 'BIDDING' || auctionState === 'PLAYER_REVEAL'
                ? `${secondsDisplay}s`
                : '0.0s'}
            </span>
          </div>

          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 50 50">
              <circle
                cx="25"
                cy="25"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="3.5"
              />
              <circle
                cx="25"
                cy="25"
                r={ringRadius}
                fill="none"
                stroke={
                  isFinal5s
                    ? '#EF4444'
                    : auctionState === 'SOLD'
                    ? '#10B981'
                    : '#F59E0B'
                }
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={
                  auctionState === 'BIDDING' || auctionState === 'PLAYER_REVEAL'
                    ? ringDashOffset
                    : ringCircumference
                }
              />
            </svg>
            <span
              className={`absolute font-timer font-extrabold text-sm tabular-nums ${
                isFinal5s ? 'text-[#EF4444]' : 'text-white'
              }`}
            >
              {auctionState === 'BIDDING' || auctionState === 'PLAYER_REVEAL'
                ? Math.ceil(remainingMs / 1000)
                : '0'}
            </span>
          </div>
        </div>
      </header>

      {/* Middle Showcase: Player Portrait, Identity, 3 Crisp Stat Cells, & Slam Stamp */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center px-4 py-2.5 gap-2.5 overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-4 min-h-0">
          {/* Cutout Portrait Frame */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 lg:w-40 lg:h-40 shrink-0 rounded-xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
            <img
              src={getPlayerPhotoUrl(player)}
              alt={player.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player);
              }}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0B0E14] to-transparent pointer-events-none" />
            <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] font-body text-white/80">
              <span>{flag} {player.isIndian ? 'IND' : 'OS'}</span>
              <span className="text-white/50 font-mono">OVR ?</span>
            </div>
          </div>

          {/* Player Name, Metadata, Base Price, & Attribute Bars */}
          <div className="flex-1 min-w-0 w-full text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-between gap-2">
              <span className="text-xs font-body font-semibold text-white/70 flex items-center gap-1.5">
                <span>{roleInfo.icon}</span>
                <span className="uppercase tracking-wider">{roleInfo.label}</span>
                <span className="text-white/25">·</span>
                <span className="text-white/50">{player.nationality}</span>
              </span>

              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenScouting}
                  className="text-[11px] font-body font-medium text-white/65 hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                  title="Tactical Squad Fit"
                >
                  <BarChart2 className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Fit</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenFullStats}
                  className="text-[11px] font-body font-medium text-white/65 hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                  title="Full Player Card"
                >
                  <User className="w-3.5 h-3.5 text-white/60" />
                  <span>Card</span>
                </button>
              </div>
            </div>

            <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-white uppercase tracking-tight leading-[0.95] mt-1 truncate">
              {player.name}
            </h2>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 mt-1.5 text-xs font-body text-white/65">
              <span>
                Base <strong className="text-white font-semibold tabular-nums">{formatCurrencyCr(player.basePrice)}</strong>
              </span>
              {prevTeam && (
                <>
                  <span className="text-white/25">·</span>
                  <span>
                    Prev <strong className="text-[#F59E0B] font-semibold">{prevTeam.abbr}</strong> (RTM Eligible)
                  </span>
                </>
              )}
              <span className="text-white/25">·</span>
              <span className="text-white/45">OVR Sealed</span>
            </div>

            {/* Compact BAT / BOWL / FIELD Skill Bars (OVR remains sealed until end) */}
            <div className="grid grid-cols-3 gap-2.5 mt-3">
              <div>
                <div className="flex justify-between text-[10px] font-body text-white/55 mb-0.5 tabular-nums">
                  <span>BAT</span>
                  <span className="text-white font-semibold">{player.battingRating}</span>
                </div>
                <div className="h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                  <div className="h-full bg-[#F59E0B]" style={{ width: `${player.battingRating}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-body text-white/55 mb-0.5 tabular-nums">
                  <span>BOWL</span>
                  <span className="text-white font-semibold">{player.bowlingRating}</span>
                </div>
                <div className="h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                  <div className="h-full bg-[#10B981]" style={{ width: `${player.bowlingRating}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-body text-white/55 mb-0.5 tabular-nums">
                  <span>FIELD</span>
                  <span className="text-white font-semibold">{player.fieldingRating}</span>
                </div>
                <div className="h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${player.fieldingRating}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Crisp Career Stat Cells */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#0B0E14]/75 border border-white/[0.08] rounded-lg px-3 py-2 text-center">
            <span className="block text-[10px] uppercase tracking-wider text-white/45 font-body">
              Matches
            </span>
            <span className="font-display font-bold text-xl sm:text-2xl text-white tabular-nums leading-tight">
              {stats.matches}
            </span>
          </div>

          <div className="bg-[#0B0E14]/75 border border-white/[0.08] rounded-lg px-3 py-2 text-center">
            <span className="block text-[10px] uppercase tracking-wider text-white/45 font-body">
              {isBowler ? 'Economy' : 'Strike Rate'}
            </span>
            <span className="font-display font-bold text-xl sm:text-2xl text-white tabular-nums leading-tight">
              {isBowler
                ? stats.bowlingEconomy?.toFixed(2) || '7.80'
                : stats.strikeRate?.toFixed(1) || '136.0'}
            </span>
          </div>

          <div className="bg-[#0B0E14]/75 border border-white/[0.08] rounded-lg px-3 py-2 text-center">
            <span className="block text-[10px] uppercase tracking-wider text-white/45 font-body">
              {isBowler ? 'Bowl Avg' : 'Bat Avg'}
            </span>
            <span className="font-display font-bold text-xl sm:text-2xl text-white tabular-nums leading-tight">
              {isBowler
                ? stats.bowlingAvg?.toFixed(1) || '24.5'
                : stats.battingAvg?.toFixed(1) || '31.4'}
            </span>
          </div>
        </div>

        {/* Inline -6deg SOLD / UNSOLD Slam Stamp Overlay */}
        {isSlamState && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0E14]/55 backdrop-blur-[2px] pointer-events-none">
            <div
              className={`stamp-clip -rotate-6 px-7 py-4 border-4 shadow-2xl text-center animate-in zoom-in-125 duration-200 ${
                auctionState === 'SOLD'
                  ? 'bg-[#0B0E14]/95 border-[#10B981] text-[#10B981] shadow-[0_0_45px_rgba(16,185,129,0.45)]'
                  : 'bg-[#0B0E14]/95 border-[#EF4444] text-[#EF4444] shadow-[0_0_45px_rgba(239,68,68,0.45)]'
              }`}
            >
              <div className="font-display font-black text-4xl sm:text-5xl tracking-wider uppercase leading-none">
                {auctionState === 'SOLD' ? 'SOLD' : 'UNSOLD'}
              </div>
              {auctionState === 'SOLD' && leadingTeam && (
                <div className="font-display font-bold text-base sm:text-lg text-white uppercase tracking-wide mt-1">
                  To {leadingTeam.abbr} · {formatCurrencyCr(currentBid)}
                </div>
              )}
              {auctionState === 'UNSOLD' && (
                <div className="font-body text-xs text-white/70 mt-1">
                  Moved to Accelerated Reserve Pool
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bid Trigger Deck */}
      <footer className="relative z-10 px-4 py-3 border-t border-white/[0.08] bg-[#0B0E14]/75 space-y-2.5 shrink-0">
        {/* Live Bid Ticker & Held By Franchise Banner */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-white/45 font-body">
              {currentBid > 0 ? 'Current Highest Bid' : 'Opening Reserve Price'}
            </span>
            <div className="font-display font-black text-3xl sm:text-4xl leading-none tabular-nums text-[#F59E0B] mt-0.5">
              {formatCurrencyCr(currentBid > 0 ? currentBid : player.basePrice)}
            </div>
          </div>

          <div className="text-right min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-white/45 font-body">
              Held By
            </span>
            {leadingTeam ? (
              <div className="flex items-center justify-end gap-2 mt-0.5">
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center font-display font-bold text-xs text-white border border-white/15 shrink-0"
                  style={{ backgroundColor: leadingTeam.primaryColor }}
                >
                  {leadingTeam.abbr}
                </div>
                <span className="font-display font-bold text-lg text-white uppercase tracking-wide truncate">
                  {leadingTeam.shortName}
                </span>
              </div>
            ) : (
              <span className="font-display font-semibold text-base text-white/45 uppercase">
                No Bids Yet
              </span>
            )}
          </div>
        </div>

        {/* Ergonomic Bid Deck: Primary [SPACE] Button + Jump Raises + Pass Toggle */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <button
            type="button"
            disabled={!canPlacePrimary}
            onClick={() => onPlaceBid(primaryBid)}
            className={`flex-1 py-3 px-4 rounded-lg font-display font-extrabold text-xl sm:text-2xl uppercase tracking-wide flex items-center justify-center gap-2.5 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isMyTeamHighest
                ? 'bg-[#10B981]/20 border border-[#10B981]/50 text-[#10B981]'
                : canPlacePrimary
                ? 'bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-[#0B0E14] shadow-[0_8px_24px_rgba(245,158,11,0.28)]'
                : 'bg-white/[0.06] border border-white/[0.08] text-white/50'
            }`}
          >
            <Gavel className="w-5 h-5 shrink-0" />
            <span>
              {isMyTeamHighest
                ? 'Leading Bid'
                : mySquadFull
                ? 'Squad Full'
                : hasPassed
                ? `Re-Enter · ${formatCurrencyCr(primaryBid)}`
                : `Bid ${formatCurrencyCr(primaryBid)}`}
            </span>
            {canPlacePrimary && (
              <span className="hidden md:inline text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#0B0E14]/20 text-[#0B0E14]">
                SPACE
              </span>
            )}
          </button>

          {/* Secondary Jump Bids & Pass Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            {jumpOptions.map((jumpAmount) => {
              const anchor = currentBid > 0 ? currentBid : player.basePrice;
              const diff = jumpAmount - anchor;
              const label = diff >= 100 ? `+₹${(diff / 100).toFixed(0)} Cr` : `+₹${diff}L`;
              const check = myTeam ? canTeamBid(myTeam.teamId, jumpAmount) : { canBid: false };
              const enabled = isBiddingOrReveal && !isMyTeamHighest && !mySquadFull && check.canBid;

              return (
                <button
                  key={jumpAmount}
                  type="button"
                  disabled={!enabled}
                  onClick={() => onPlaceBid(jumpAmount)}
                  className="px-3 py-3 rounded-lg bg-[#131822] hover:bg-white/[0.08] active:scale-95 border border-white/[0.1] text-white font-display font-bold text-sm uppercase tracking-wider transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1"
                  title={`Power Raise to ${formatCurrencyCr(jumpAmount)}`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              disabled={!isBiddingOrReveal || isMyTeamHighest || hasPassed || !myTeam}
              onClick={onPassLot}
              className={`px-3 py-3 rounded-lg border font-body font-semibold text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 disabled:cursor-not-allowed ${
                hasPassed
                  ? 'bg-white/[0.04] border-white/[0.08] text-white/40'
                  : isMyTeamHighest || !isBiddingOrReveal
                  ? 'bg-[#131822] border-white/[0.06] text-white/30 opacity-45'
                  : 'bg-[#131822] hover:bg-[#EF4444]/15 hover:border-[#EF4444]/40 hover:text-[#EF4444] border-white/[0.1] text-white/75'
              }`}
              title="Step out of this lot to speed up the timer"
            >
              <ShieldOff className="w-3.5 h-3.5" />
              <span>{hasPassed ? 'Passed' : 'Pass'}</span>
            </button>
          </div>
        </div>

        {/* Concise inline reason if capped by purse reserve */}
        {!primaryValidation.canBid && !isMyTeamHighest && myTeam && (
          <p className="text-[11px] font-body text-[#EF4444]/90 truncate">
            {primaryValidation.reason}
          </p>
        )}
      </footer>
    </section>
  );
};
