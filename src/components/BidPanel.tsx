import React, { useEffect, useState, useRef } from 'react';
import {
  AuctionPlayer,
  AuctionState,
  BidHistoryEntry,
  RoomTeam,
  TeamId,
  BiddingWarState
} from '../types/auction';
import {
  formatCurrencyCr,
  getAvailableBidOptions,
  getNextRequiredBidLakhs
} from '../data/config';
import { TEAMS } from '../data/teams';
import { soundManager } from '../utils/audio';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import {
  Clock,
  CornerDownLeft,
  Zap,
  ShieldCheck,
  Gavel,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Flame,
  ChevronUp,
  Sparkles,
  Target,
  BarChart2,
  Radio,
  Tv,
  Briefcase,
  Plus,
  Minus,
  Edit3,
  Swords
} from 'lucide-react';

export type ExperienceMode = 'ARENA' | 'MANAGER' | 'BROADCAST';

interface BidPanelProps {
  auctionState: AuctionState;
  player: AuctionPlayer | null;
  currentBid: number;
  highestBidderTeamId: TeamId | null;
  highestBidderName: string | null;
  myTeam: RoomTeam | null;
  bidHistory: BidHistoryEntry[];
  countdownSeconds: number;
  onPlaceBid: (amount: number) => void;
  lastActionMessage?: string;
  onToggleSound?: () => void;
  totalPlayersCount?: number;
  playersRemainingCount?: number;
  onOpenScouting?: () => void;
  experienceMode?: ExperienceMode;
  onChangeExperienceMode?: (mode: ExperienceMode) => void;
  maxSquad?: number;
  biddingWar?: BiddingWarState;
}

export const BidPanel: React.FC<BidPanelProps> = ({
  auctionState,
  player,
  currentBid,
  highestBidderTeamId,
  highestBidderName,
  myTeam,
  bidHistory,
  countdownSeconds,
  onPlaceBid,
  lastActionMessage,
  totalPlayersCount = 60,
  playersRemainingCount = 45,
  onOpenScouting,
  experienceMode = 'ARENA',
  onChangeExperienceMode,
  maxSquad = 7,
  biddingWar
}) => {
  // Active Player & Display
  const [displayedPlayer, setDisplayedPlayer] = useState<AuctionPlayer | null>(player);
  const prevPlayerIdRef = useRef<string | null>(player?.id ?? null);

  // Gavel Strike animation
  const [isGavelStriking, setIsGavelStriking] = useState(false);

  useEffect(() => {
    setDisplayedPlayer(player);
    prevPlayerIdRef.current = player?.id ?? null;
  }, [player]);

  const activePlayer = player || displayedPlayer;
  const isMyTeamHighest = Boolean(myTeam && highestBidderTeamId === myTeam.teamId);
  const isBiddingOpen = auctionState === 'BIDDING' || auctionState === 'PLAYER_REVEAL';
  const isPlayerReveal = auctionState === 'PLAYER_REVEAL';
  const isUrgentTimer = auctionState === 'BIDDING' && countdownSeconds <= 3;
  const isWar = auctionState === 'BIDDING' && Boolean(biddingWar?.active);

  // Sound triggers
  useEffect(() => {
    if (auctionState === 'BIDDING' && (countdownSeconds === 3 || countdownSeconds === 2 || countdownSeconds === 1)) {
      setIsGavelStriking(true);
      soundManager.playGavelSound();
      const timer = setTimeout(() => setIsGavelStriking(false), 380);
      return () => clearTimeout(timer);
    }
  }, [countdownSeconds, auctionState]);

  useEffect(() => {
    if (isUrgentTimer) {
      soundManager.playHeartbeatSound();
    }
  }, [countdownSeconds, isUrgentTimer]);

  // Financial & Bidding calculations
  const remainingPurse = myTeam?.remainingPurse ?? 9000;
  const basePriceLakhs = activePlayer?.basePrice ?? 200;
  const minNextBid = getNextRequiredBidLakhs(currentBid, basePriceLakhs);
  const canAffordMinNext = Boolean(myTeam && remainingPurse >= minNextBid);
  const isSquadFull = Boolean(myTeam && myTeam.squad.length >= maxSquad);

  // Available bid options: pass currentBidLakhs, basePriceLakhs, remainingPurseLakhs
  const calculatedBidOptions = myTeam
    ? getAvailableBidOptions(currentBid, basePriceLakhs, remainingPurse)
    : [];
  const bidOptions = calculatedBidOptions.length > 0 ? calculatedBidOptions : (canAffordMinNext ? [minNextBid] : []);

  // Custom Bid Stepper & Input state
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customBidAmount, setCustomBidAmount] = useState<number>(minNextBid);
  const [customBidInputText, setCustomBidInputText] = useState<string>((minNextBid / 100).toFixed(2));
  const [customBidError, setCustomBidError] = useState<string | null>(null);

  // Sync custom bid amount with minNextBid when next bid increases or player changes
  useEffect(() => {
    setCustomBidAmount(minNextBid);
    setCustomBidInputText((minNextBid / 100).toFixed(2));
    setCustomBidError(null);
  }, [minNextBid, activePlayer?.id]);

  const getIncrementStep = (amountLakhs: number) => {
    if (amountLakhs >= 1000) return 100;
    if (amountLakhs >= 500) return 50;
    return 25;
  };

  const handleStepUp = () => {
    const step = getIncrementStep(customBidAmount);
    const nextAmount = Math.min(remainingPurse, customBidAmount + step);
    setCustomBidAmount(nextAmount);
    setCustomBidInputText((nextAmount / 100).toFixed(2));
    setCustomBidError(null);
  };

  const handleStepDown = () => {
    const step = getIncrementStep(customBidAmount);
    const prevAmount = Math.max(minNextBid, customBidAmount - step);
    setCustomBidAmount(prevAmount);
    setCustomBidInputText((prevAmount / 100).toFixed(2));
    setCustomBidError(null);
  };

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setCustomBidInputText(text);
    const parsed = parseFloat(text);
    if (!isNaN(parsed)) {
      setCustomBidAmount(Math.round(parsed * 100));
      setCustomBidError(null);
    }
  };

  const handleBidClick = (amountLakhs: number) => {
    if (!isBiddingOpen || !myTeam || isMyTeamHighest || isSquadFull) return;
    soundManager.playPaddleTap();
    onPlaceBid(amountLakhs);
  };

  const handleCustomBidSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isBiddingOpen || !myTeam || isMyTeamHighest || isSquadFull) return;
    if (customBidAmount < minNextBid) {
      setCustomBidError(`Min bid is ${formatCurrencyCr(minNextBid)}`);
      return;
    }
    if (customBidAmount > remainingPurse) {
      setCustomBidError(`Exceeds purse (${formatCurrencyCr(remainingPurse)})`);
      return;
    }
    setCustomBidError(null);
    handleBidClick(customBidAmount);
  };

  // Keyboard Shortcuts (Enter or '1' to rapid-bid)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (!isBiddingOpen || !myTeam || isMyTeamHighest || isSquadFull || !canAffordMinNext) return;

      if (e.key === 'Enter' || e.key === '1') {
        if (bidOptions.length > 0) {
          e.preventDefault();
          handleBidClick(bidOptions[0]);
        }
      } else if (e.key === '2' && bidOptions.length > 1) {
        e.preventDefault();
        handleBidClick(bidOptions[1]);
      } else if (e.key === '3' && bidOptions.length > 2) {
        e.preventDefault();
        handleBidClick(bidOptions[2]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBiddingOpen, myTeam, isMyTeamHighest, isSquadFull, canAffordMinNext, bidOptions]);

  // Leading team identity
  const leadingTeam = highestBidderTeamId ? TEAMS[highestBidderTeamId] : null;
  const leaderColor = leadingTeam?.primaryColor || '#F4BD59';

  // Transition style (always fully visible & interactive)
  const getTransitionClasses = () => 'opacity-100 translate-y-0 scale-100 transition-all duration-200 ease-out';

  // Minimum required reserve calculation
  const currentSquadCount = myTeam?.squad.length || 0;
  const minSquadNeeded = maxSquad > 7 ? 11 : 5;
  const slotsNeeded = Math.max(0, minSquadNeeded - currentSquadCount);
  const requiredReserveLakhs = Math.max(0, slotsNeeded - 1) * 50;

  return (
    <section className="w-full flex-1 flex flex-col gap-2 min-h-0 select-none font-sans overflow-visible">
      {/* 1. TOP BROADCAST & FINANCIAL TELEMETRY HEADER STRIP */}
      <div className="bg-[#0B1015] border border-[#17232D] rounded-2xl p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg shrink-0">
        {/* Left: Mode Title & Live Indicator */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-rose-300 text-[10px] font-black uppercase font-sports tracking-wider">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse inline-block shadow-[0_0_8px_rgba(244,63,94,0.9)]" />
            <span>LIVE AUCTION</span>
          </div>
          <span className="text-white/20 hidden sm:inline">•</span>
          <span className="text-xs font-semibold tracking-tight text-white/80 font-body hidden sm:inline">
            Mega Auction 2026
          </span>
        </div>

        {/* Center: Experience Mode Switcher (Apple Segmented Control) */}
        {onChangeExperienceMode && (
          <div className="apple-segmented-container">
            <button
              type="button"
              onClick={() => onChangeExperienceMode('ARENA')}
              className={`apple-segmented-item ${experienceMode === 'ARENA' ? 'active' : ''}`}
            >
              <Flame className="w-3 h-3 text-[#30D158]" />
              <span>Arena</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeExperienceMode('MANAGER')}
              className={`apple-segmented-item ${experienceMode === 'MANAGER' ? 'active' : ''}`}
            >
              <Briefcase className="w-3 h-3 text-[#FF9F0A]" />
              <span>Manager</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeExperienceMode('BROADCAST')}
              className={`apple-segmented-item ${experienceMode === 'BROADCAST' ? 'active' : ''}`}
            >
              <Tv className="w-3 h-3 text-[#0077ED]" />
              <span>Broadcast</span>
            </button>
          </div>
        )}

        {/* Right: Telemetry Strip (Purse Left, Squad, Players Left) */}
        <div className="flex items-center gap-3 text-xs font-mono ml-auto">
          {myTeam && (
            <>
              <div className="text-right">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-white/45 block leading-tight">PURSE LEFT</span>
                <span className="text-xs sm:text-sm font-bold text-[#30D158] font-mono tabular-nums">
                  ₹{(myTeam.remainingPurse / 100).toFixed(2)} Cr
                </span>
              </div>
              <div className="text-right border-l border-white/10 pl-3">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-white/45 block leading-tight">SQUAD</span>
                <span className="text-xs sm:text-sm font-bold text-white font-mono tabular-nums">
                  {myTeam.squad.length}/{maxSquad}
                </span>
              </div>
            </>
          )}
          <div className="text-right border-l border-white/10 pl-3">
            <span className="text-[10px] font-semibold tracking-wider uppercase text-white/45 block leading-tight">REMAINING</span>
            <span className="text-xs sm:text-sm font-bold text-[#FF9F0A] font-mono tabular-nums">
              {playersRemainingCount}
            </span>
          </div>
        </div>
      </div>

      {/* 2. THE MAIN ARENA PODIUM STAGE (APPLE TRANSLUCENT MATERIAL) */}
      <div
        className={`flex-1 rounded-3xl border relative flex flex-col justify-between p-3 sm:p-4 shadow-[0_16px_40px_rgba(0,0,0,0.5)] overflow-y-auto min-h-0 transition-all duration-300 backdrop-blur-2xl ${
          isWar
            ? 'shadow-[0_0_50px_rgba(255,159,10,0.35)] ring-1 ring-[#FF9F0A]/40'
            : ''
        }`}
        style={{
          backgroundColor: isWar
            ? 'rgba(7, 8, 14, 0.92)'
            : 'rgba(18, 20, 28, 0.72)',
          borderColor: isWar
            ? 'rgba(255, 159, 10, 0.75)'
            : isPlayerReveal
            ? 'rgba(244, 189, 89, 0.5)'
            : highestBidderTeamId
            ? `${leaderColor}50`
            : 'rgba(255, 255, 255, 0.08)'
        }}
      >
        {/* Stadium Floodlight & Lens Flare Sweep */}
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-44 blur-3xl pointer-events-none transition-all duration-500 ${
            isWar
              ? 'opacity-55 bg-[#FF9F0A]'
              : isPlayerReveal
              ? 'opacity-40 bg-[#F4BD59]'
              : highestBidderTeamId
              ? 'opacity-25'
              : 'opacity-15 bg-[#A3FF65]'
          }`}
          style={{ backgroundColor: !isWar && !isPlayerReveal && highestBidderTeamId ? leaderColor : undefined }}
        />

        {/* Bidding War Shimmer Accent */}
        {isWar && (
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#FF9F0A] to-transparent shadow-[0_0_30px_rgba(255,159,10,0.95)] animate-pulse pointer-events-none" />
        )}

        {/* Stage Content Frame with Smooth Reveal Transitions */}
        <div className={`flex-1 min-h-0 flex flex-col justify-between w-full relative z-10 ${getTransitionClasses()}`}>
          {/* Header Row: Stage Status & 3D Gavel + Stadium LED Countdown */}
          <div className={`w-full flex items-center justify-between gap-2 shrink-0 backdrop-blur-xl px-3 py-1.5 rounded-2xl border transition-colors ${
            isWar ? 'bg-[#FF9F0A]/10 border-[#FF9F0A]/30' : 'bg-white/[0.04] border-white/[0.08]'
          }`}>
            {/* Stage Indicator Badge & Bidding War Duel Badge */}
            <div className="flex items-center gap-2">
              {isWar && biddingWar ? (
                <div className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#FF9F0A]/25 via-[#FF453A]/30 to-[#FF9F0A]/25 border border-[#FF9F0A]/60 text-white shadow-[0_0_20px_rgba(255,159,10,0.35)] animate-pulse">
                  <Swords className="w-3.5 h-3.5 text-[#FF9F0A]" />
                  <span className="text-[11px] font-bold font-display uppercase tracking-wider text-[#FF9F0A]">
                    {TEAMS[biddingWar.teamAId]?.shortName || biddingWar.teamAId} ⚔️ {TEAMS[biddingWar.teamBId]?.shortName || biddingWar.teamBId} DUEL
                  </span>
                  <span className="text-[9px] font-mono font-bold bg-[#FF9F0A] text-black px-1.5 py-0.2 rounded-full">
                    {biddingWar.streak} Bids
                  </span>
                </div>
              ) : isPlayerReveal ? (
                <span className="bg-[#FF9F0A]/15 text-[#FF9F0A] border border-[#FF9F0A]/30 text-xs px-2.5 py-0.5 rounded-full font-medium tracking-wide flex items-center gap-1.5">
                  <Zap className="w-3 h-3 fill-[#FF9F0A]" />
                  <span>Lot Reveal • {countdownSeconds || 3}s</span>
                </span>
              ) : auctionState === 'SOLD' ? (
                <span className="bg-[#30D158]/15 text-[#30D158] border border-[#30D158]/30 text-xs px-2.5 py-0.5 rounded-full font-medium tracking-wide flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-[#30D158]" /> <span>Sold</span>
                </span>
              ) : auctionState === 'UNSOLD' ? (
                <span className="bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/30 text-xs px-2.5 py-0.5 rounded-full font-medium tracking-wide flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-[#FF453A]" /> <span>Unsold</span>
                </span>
              ) : (
                <span className="bg-[#0077ED]/15 text-[#0077ED] border border-[#0077ED]/30 text-xs px-2.5 py-0.5 rounded-full font-medium tracking-wide flex items-center gap-1.5">
                  <Flame className="w-3 h-3 text-[#0077ED]" />
                  <span>Live Bidding</span>
                </span>
              )}
            </div>

            {/* 3-Call Hammer Counter with Bidding War Glow */}
            <div className={`hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border transition-all ${
              isWar
                ? 'bg-black/80 border-[#FF9F0A]/60 shadow-[0_0_20px_rgba(255,159,10,0.3)]'
                : 'bg-black/40 border-white/[0.08]'
            }`}>
              <div className={`relative flex items-center justify-center transition-all ${
                isWar
                  ? 'w-6 h-6 rounded-full bg-[#FF9F0A]/20 border border-[#FF9F0A] ring-2 ring-[#FF9F0A]/60 shadow-[0_0_15px_#FF9F0A] animate-pulse text-[#FF9F0A]'
                  : 'w-4 h-4'
              }`}>
                <Gavel className={`transition-transform duration-100 ${
                  isWar ? 'w-3.5 h-3.5 text-[#FF9F0A] drop-shadow-[0_0_6px_#FF9F0A]' : 'w-3.5 h-3.5 text-[#FF9F0A]'
                } ${isGavelStriking ? '-rotate-45 scale-125' : 'rotate-0'}`} />
              </div>
              <div className="flex items-center gap-1 text-[9px] font-mono font-semibold">
                <span className={`px-2 py-0.5 rounded-full transition-all ${countdownSeconds <= 3 && isBiddingOpen ? 'bg-[#FF9F0A] text-black font-bold' : 'bg-white/10 text-white/40'}`}>
                  1st
                </span>
                <span className={`px-2 py-0.5 rounded-full transition-all ${countdownSeconds <= 2 && isBiddingOpen ? 'bg-[#FF9F0A] text-black font-bold' : 'bg-white/10 text-white/40'}`}>
                  2nd
                </span>
                <span className={`px-2 py-0.5 rounded-full transition-all ${countdownSeconds <= 1 && isBiddingOpen ? 'bg-[#FF453A] text-white font-bold animate-pulse' : 'bg-white/10 text-white/40'}`}>
                  Final
                </span>
              </div>
            </div>

            {/* Countdown Clock (Apple Watch Capsule) */}
            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-full border shadow-sm transition-all ${
                isUrgentTimer
                  ? 'bg-[#FF453A]/20 border-[#FF453A]/50 text-[#FF453A] animate-pulse'
                  : isBiddingOpen
                  ? 'bg-black/40 border-white/[0.12] text-white'
                  : 'bg-black/30 border-white/[0.08] text-white/60'
              }`}
            >
              <Clock className={`w-3.5 h-3.5 ${isUrgentTimer ? 'text-[#FF453A]' : 'text-white/70'}`} />
              <div className="flex items-baseline gap-1 leading-none font-timer tabular-nums">
                <span className="text-xs sm:text-sm font-semibold tracking-tight">
                  0:{countdownSeconds < 10 ? `0${countdownSeconds}` : countdownSeconds}
                </span>
              </div>
            </div>
          </div>

          {/* Center Stage: PLAYER ON THE BLOCK & GRAND CURRENT BID */}
          <div className="my-auto py-2 text-center flex flex-col items-center justify-center min-h-0">
            {activePlayer ? (
              <>
                {/* 1. Player On The Block Banner */}
                <div className="mb-1.5 flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/45 font-body">
                    ON THE BLOCK
                  </span>
                  <span className="text-sm sm:text-base font-semibold tracking-tight text-white font-display">
                    {activePlayer.name}
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-xs font-medium text-white/80 font-body">
                    {activePlayer.role.replace('_', ' ')}
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border bg-white/10 border-white/15 text-white/90">
                    Points Sealed
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-xs font-mono font-medium text-white/60 tabular-nums">
                    Base {formatCurrencyCr(activePlayer.basePrice)}
                  </span>
                </div>

                {/* Tactical Role Need Tag for Manager Mode */}
                {experienceMode === 'MANAGER' && (
                  <div className="inline-flex items-center gap-2 mb-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-xs font-body">
                    <Target className="w-3.5 h-3.5 text-[#30D158]" />
                    <span className="text-white/60">Role fit:</span>
                    <strong className="text-[#30D158] font-medium">High Priority Fit</strong>
                    <span className="text-white/20">|</span>
                    <span className="text-white/60">Cap reserve:</span>
                    <strong className="text-white font-mono tabular-nums">₹{(requiredReserveLakhs / 100).toFixed(2)} Cr</strong>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs font-body text-white/45 mb-1.5">
                Awaiting Next Lot...
              </p>
            )}

            {/* 2. GRAND CURRENT BID NUMBER */}
            <div className="my-1">
              <span className="text-[11px] font-semibold uppercase text-white/45 tracking-widest block font-body mb-0.5">
                {currentBid > 0 ? 'CURRENT HIGHEST BID' : 'STARTING BASE PRICE'}
              </span>
              {currentBid > 0 ? (
                <div className="flex items-baseline justify-center gap-1.5">
                  <h3 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-none tracking-tight text-white font-display tabular-nums">
                    ₹{(currentBid / 100).toFixed(2)}
                  </h3>
                  <span className="text-base sm:text-lg text-white/60 font-semibold font-body">
                    Cr
                  </span>
                </div>
              ) : activePlayer ? (
                <div className="flex items-baseline justify-center gap-1.5">
                  <h3 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold leading-none tracking-tight text-[#30D158] font-display tabular-nums">
                    ₹{(activePlayer.basePrice / 100).toFixed(2)}
                  </h3>
                  <span className="text-sm sm:text-base text-[#30D158]/70 font-semibold font-body">
                    Cr (Base)
                  </span>
                </div>
              ) : (
                <h3 className="text-2xl sm:text-3xl font-semibold text-white/30 font-display">₹0.00 Cr</h3>
              )}
            </div>

            {/* 3. HIGHEST BIDDER PILL */}
            <div className="mt-1">
              {highestBidderTeamId ? (
                <div
                  className="inline-flex items-center gap-2.5 bg-white/[0.06] border border-white/[0.12] px-3.5 py-1.5 rounded-full shadow-sm backdrop-blur-xl transition-all"
                  style={{ borderColor: `${leaderColor}60` }}
                >
                  <div
                    className="w-3 h-3 rounded-full shadow-sm"
                    style={{ backgroundColor: leaderColor }}
                  />
                  <div className="flex items-center gap-1.5 text-xs font-body leading-none">
                    <span className="text-white/50 font-normal">
                      Highest Bidder:
                    </span>
                    <span className="font-semibold text-white">
                      {isMyTeamHighest ? 'Your Team' : (highestBidderName || leadingTeam?.name)}
                    </span>
                  </div>
                  {isMyTeamHighest && (
                    <span className="text-[10px] font-semibold bg-[#30D158]/20 text-[#30D158] border border-[#30D158]/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-body">
                      <ShieldCheck className="w-3 h-3 text-[#30D158]" /> Leading
                    </span>
                  )}
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-white/[0.04] border border-white/[0.08] px-3 py-1 rounded-full text-white/45 text-xs font-body">
                  <span>Awaiting opening bid paddle</span>
                </div>
              )}
            </div>

            {/* Action feed telemetry */}
            {lastActionMessage && (
              <p className="text-xs font-body text-white/70 text-center max-w-lg px-3 py-1 bg-white/[0.06] backdrop-blur-md rounded-full border border-white/[0.08] truncate mt-1.5">
                {lastActionMessage}
              </p>
            )}
          </div>

          {/* 3. TACTILE BIDDING ACTION DECK & SHORTLIST BUTTON */}
          <div className="w-full bg-[#141620]/90 border border-white/[0.08] rounded-2xl p-2.5 sm:p-3 shadow-2xl backdrop-blur-2xl shrink-0 flex-shrink-0 mt-auto overflow-visible">
            {/* Paddle Deck Header */}
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-semibold text-white/70 tracking-wide flex items-center gap-1.5 font-body">
                <Gavel className="w-3.5 h-3.5 text-[#30D158]" />
                <span>Bidding Action Deck</span>
              </span>
              <div className="flex items-center gap-2.5">
                {myTeam && canAffordMinNext && !isMyTeamHighest && !isSquadFull && (
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(!isCustomMode)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all border flex items-center gap-1 cursor-pointer apple-press ${
                      isCustomMode
                        ? 'bg-[#FF9F0A] text-black border-[#FF9F0A] shadow-sm font-semibold'
                        : 'bg-white/10 text-white/80 border-white/10 hover:bg-white/15'
                    }`}
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isCustomMode ? 'Quick Paddles' : 'Custom Bid'}</span>
                  </button>
                )}
                {myTeam && (
                  <span className="text-xs text-white/50 font-body">
                    Purse: <strong className="text-[#30D158] font-semibold font-mono tabular-nums">{formatCurrencyCr(myTeam.remainingPurse)}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Controls State Machine */}
            {!myTeam ? (
              <div className="py-2.5 px-3 bg-white/[0.04] border border-white/[0.08] rounded-2xl text-center flex items-center justify-center gap-2">
                <Eye className="w-3.5 h-3.5 text-white/60" />
                <span className="text-xs text-white/70 font-medium font-body">
                  Spectator Mode • Watching Live Auction
                </span>
              </div>
            ) : isSquadFull ? (
              <div className="py-2.5 px-3 bg-[#FF453A]/15 border border-[#FF453A]/30 rounded-2xl text-center">
                <span className="text-xs text-[#FF453A] font-semibold flex items-center justify-center gap-2 font-body">
                  <AlertTriangle className="w-4 h-4 text-[#FF453A]" /> Squad Capacity Reached ({maxSquad} Players)
                </span>
              </div>
            ) : isMyTeamHighest ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2.5 sm:p-3 bg-[#30D158]/10 border border-[#30D158]/30 rounded-2xl shadow-sm overflow-visible flex-shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#30D158]/20 border border-[#30D158]/40 flex items-center justify-center text-[#30D158] shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs sm:text-sm font-semibold text-[#30D158] leading-tight font-body">
                      Your Franchise Holds Leading Bid!
                    </p>
                    <p className="text-[11px] text-white/50 font-body">
                      Waiting for opponent franchises to challenge...
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto overflow-visible flex-shrink-0">
                  {onOpenScouting && (
                    <button
                      type="button"
                      onClick={onOpenScouting}
                      className="px-3.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-medium rounded-full flex items-center justify-center gap-1.5 transition apple-press cursor-pointer flex-shrink-0 font-body"
                    >
                      <Target className="w-3.5 h-3.5 text-[#FF9F0A]" />
                      <span>Scout</span>
                    </button>
                  )}
                  {bidOptions.length > 0 && isBiddingOpen && (
                    <button
                      onClick={() => handleBidClick(bidOptions[0])}
                      className="flex-1 sm:flex-initial px-4 py-1.5 bg-[#0077ED] hover:bg-[#1A86F4] border border-white/20 rounded-full text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-all apple-press flex-shrink-0 font-body shadow-[0_2px_10px_rgba(0,119,237,0.3)]"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Raise to ₹{(bidOptions[0] / 100).toFixed(2)} Cr</span>
                    </button>
                  )}
                </div>
              </div>
            ) : !canAffordMinNext ? (
              <div className="py-2.5 px-3 bg-[#FF453A]/15 border border-[#FF453A]/30 rounded-2xl text-center flex-shrink-0">
                <span className="text-xs text-[#FF453A] font-semibold font-body">
                  Insufficient Purse For Next Bid ({formatCurrencyCr(minNextBid)})
                </span>
              </div>
            ) : (
              /* PRIMARY ACTION BUTTONS AND INPUT FIELDS FLEX CONTAINER */
              <div className="w-full flex flex-col gap-2 overflow-visible flex-shrink-0">
                {/* Row 1: Primary Bidding Paddle & Shortlist Action Buttons as responsive flex-col to sm:flex-row */}
                <div className="w-full flex flex-col sm:flex-row items-stretch gap-2 overflow-visible flex-shrink-0">
                  {/* Primary Rapid Bid Paddle */}
                  {bidOptions.length > 0 && (
                    <button
                      disabled={!isBiddingOpen}
                      onClick={() => handleBidClick(bidOptions[0])}
                      className={`w-full sm:w-auto flex-1 min-w-0 sm:min-w-[190px] min-h-[50px] sm:min-h-[54px] rounded-2xl flex flex-col items-center justify-center relative overflow-visible group cursor-pointer transition-all shadow-xl px-4 py-2 flex-shrink-0 apple-press ${
                        !isBiddingOpen
                          ? 'bg-white/10 border border-white/10 text-white/40 cursor-not-allowed opacity-50'
                          : isPlayerReveal
                          ? 'btn-paddle-primary animate-pulse'
                          : 'btn-paddle-primary'
                      }`}
                    >
                      <span className="absolute top-1.5 right-2 bg-black/40 backdrop-blur-md text-white/90 text-[9px] font-mono font-medium px-1.5 py-0.5 rounded-full flex items-center gap-1 border border-white/10 shadow-sm">
                        <CornerDownLeft className="w-2.5 h-2.5 text-[#FF9F0A]" /> Enter / 1
                      </span>

                      <span className="text-[11px] font-semibold uppercase tracking-wide leading-tight font-body flex items-center gap-1.5 text-white/90">
                        <Flame className="w-3.5 h-3.5 fill-current text-white shrink-0" />
                        <span>
                          {currentBid === 0
                            ? `Open Bid`
                            : `Bid + ₹${((bidOptions[0] - currentBid) / 100).toFixed(2)} Cr`}
                        </span>
                        {isPlayerReveal && (
                          <span className="text-[9px] font-mono font-bold bg-white/20 text-white px-1.5 py-0.2 rounded-full ml-1">
                            Start Lot
                          </span>
                        )}
                      </span>

                      <span className="text-lg sm:text-xl font-bold text-white font-display leading-tight mt-0.5 tabular-nums">
                        ₹{(bidOptions[0] / 100).toFixed(2)} Cr
                      </span>
                    </button>
                  )}

                  {/* Shortlist / Scout Dossier Button */}
                  {onOpenScouting && (
                    <button
                      type="button"
                      onClick={onOpenScouting}
                      className="w-full sm:w-auto sm:min-w-[110px] min-h-[44px] sm:min-h-[54px] rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white flex flex-col items-center justify-center gap-0.5 group cursor-pointer apple-press transition-all shadow-sm px-4 py-2 flex-shrink-0 overflow-visible"
                      title="Open Smart Scouting, Role Fit & Player Comparison"
                    >
                      <Target className="w-4 h-4 text-[#FF9F0A] group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-semibold text-white/90 leading-tight font-body">
                        Shortlist
                      </span>
                      <span className="text-[10px] font-body text-white/45 leading-tight">
                        Scout & Stats
                      </span>
                    </button>
                  )}
                </div>

                {/* Secondary Jump Increments OR Custom Bid Input Field */}
                {isCustomMode ? (
                  <form
                    onSubmit={handleCustomBidSubmit}
                    className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-white/[0.04] border border-white/[0.1] rounded-2xl p-2.5 shadow-md overflow-visible flex-shrink-0"
                  >
                    <div className="flex items-center gap-2 overflow-visible flex-shrink-0">
                      <span className="text-xs font-semibold text-white/70 tracking-wide font-body whitespace-nowrap">
                        Custom Bid:
                      </span>
                      <button
                        type="button"
                        onClick={handleStepDown}
                        disabled={customBidAmount <= minNextBid}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center font-bold transition apple-press cursor-pointer shrink-0"
                        title="Decrease bid"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 bg-black/40 border border-white/15 rounded-xl px-3 py-1 min-w-[120px] justify-center overflow-visible shadow-inner flex-shrink-0">
                      <span className="text-[#30D158] font-bold text-sm font-mono">₹</span>
                      <input
                        type="number"
                        step={(getIncrementStep(customBidAmount) / 100).toFixed(2)}
                        min={(minNextBid / 100).toFixed(2)}
                        max={(remainingPurse / 100).toFixed(2)}
                        value={customBidInputText}
                        onChange={handleCustomInputChange}
                        className="w-20 bg-transparent text-white font-mono font-bold text-sm sm:text-base text-center focus:outline-none focus:ring-1 focus:ring-[#30D158] rounded py-0.5"
                        placeholder="Amount"
                      />
                      <span className="text-white/60 font-medium text-xs font-body">Cr</span>
                    </div>

                    <div className="flex items-center gap-2 overflow-visible ml-auto sm:ml-0 flex-shrink-0">
                      <button
                        type="button"
                        onClick={handleStepUp}
                        disabled={customBidAmount >= remainingPurse}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center font-bold transition apple-press cursor-pointer shrink-0"
                        title="Increase bid"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="submit"
                        disabled={!isBiddingOpen || customBidAmount < minNextBid || customBidAmount > remainingPurse}
                        className="h-8 px-4 bg-[#0077ED] hover:bg-[#1A86F4] disabled:opacity-40 text-white font-semibold text-xs rounded-full tracking-wide flex items-center justify-center gap-1.5 transition apple-press cursor-pointer shadow-md whitespace-nowrap overflow-visible flex-shrink-0 font-body"
                      >
                        <Gavel className="w-3.5 h-3.5 fill-white shrink-0" />
                        <span>Place Bid</span>
                      </button>
                    </div>

                    {customBidError && (
                      <div className="w-full text-xs font-body text-[#FF453A] text-center font-medium px-1">
                        {customBidError}
                      </div>
                    )}
                  </form>
                ) : (
                  /* Standard Quick Increments as responsive flex-col to sm:flex-row */
                  bidOptions.length > 1 && (
                    <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2 overflow-visible flex-shrink-0">
                      <button
                        disabled={!isBiddingOpen}
                        onClick={() => handleBidClick(bidOptions[1])}
                        className={`w-full sm:w-auto flex-1 min-w-0 sm:min-w-[130px] min-h-[38px] sm:min-h-[40px] rounded-xl btn-paddle-secondary flex items-center justify-between px-3.5 py-1.5 cursor-pointer apple-press transition-all shadow-sm group overflow-visible flex-shrink-0 ${
                          !isBiddingOpen ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full bg-white/15 text-[10px] font-mono font-semibold flex items-center justify-center text-white/80 group-hover:bg-white group-hover:text-black transition-colors shrink-0">
                            2
                          </span>
                          <span className="text-xs font-semibold text-white/85 group-hover:text-white truncate font-body">
                            +{formatCurrencyCr(bidOptions[1] - (currentBid || (activePlayer?.basePrice ?? 200)))}
                          </span>
                        </div>
                        <span className="text-xs sm:text-sm font-bold font-mono text-[#30D158] shrink-0 ml-1 tabular-nums">
                          ₹{(bidOptions[1] / 100).toFixed(2)} Cr
                        </span>
                      </button>

                      {bidOptions.length > 2 && (
                        <button
                          disabled={!isBiddingOpen}
                          onClick={() => handleBidClick(bidOptions[2])}
                          className={`w-full sm:w-auto flex-1 min-w-0 sm:min-w-[130px] min-h-[38px] sm:min-h-[40px] rounded-xl btn-paddle-secondary flex items-center justify-between px-3.5 py-1.5 cursor-pointer apple-press transition-all shadow-sm group overflow-visible flex-shrink-0 ${
                            !isBiddingOpen ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-white/15 text-[10px] font-mono font-semibold flex items-center justify-center text-white/80 group-hover:bg-white group-hover:text-black transition-colors shrink-0">
                              3
                            </span>
                            <span className="text-xs font-semibold text-white/85 group-hover:text-white truncate font-body">
                              +{formatCurrencyCr(bidOptions[2] - (currentBid || (activePlayer?.basePrice ?? 200)))}
                            </span>
                          </div>
                          <span className="text-xs sm:text-sm font-bold font-mono text-[#FF9F0A] shrink-0 ml-1 tabular-nums">
                            ₹{(bidOptions[2] / 100).toFixed(2)} Cr
                          </span>
                        </button>
                      )}
                    </div>
                  )
                )}

                {/* Helper & Keyboard Shortcuts Bar */}
                <div className="flex items-center justify-between text-[10px] text-white/45 font-mono px-1">
                  <span className="flex items-center gap-1.5">
                    <span>Keys:</span>
                    <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/15 rounded text-white font-medium">
                      Enter / 1
                    </kbd>
                    {bidOptions.length > 1 && !isCustomMode && (
                      <>
                        <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/15 rounded text-[#30D158] font-medium">
                          2
                        </kbd>
                        {bidOptions.length > 2 && (
                          <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/15 rounded text-[#FF9F0A] font-medium">
                            3
                          </kbd>
                        )}
                      </>
                    )}
                  </span>
                  <span className="hidden sm:inline">
                    <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/15 rounded text-white/80 font-medium">
                      Space
                    </kbd>{' '}
                    Mute
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. BROADCAST RECENT BIDS LOG TICKER (APPLE TRANSLUCENT CAPSULE) */}
      <div className="h-9 sm:h-10 bg-white/[0.04] backdrop-blur-xl rounded-2xl border border-white/[0.07] px-3 py-0.5 flex items-center gap-2 sm:gap-3 overflow-hidden shrink-0 shadow-sm">
        <span className="text-xs font-semibold text-white/50 tracking-wide flex-shrink-0 flex items-center gap-1.5 font-body">
          <Clock className="w-3.5 h-3.5 text-white/60" /> Recent Bids:
        </span>

        <div className="flex gap-2 items-center overflow-x-auto no-scrollbar py-0.5 flex-1">
          {bidHistory.length > 0 ? (
            bidHistory.slice(0, 5).map((entry, idx) => {
              const team = TEAMS[entry.teamId];
              return (
                <div
                  key={entry.id}
                  className={`border px-2.5 py-0.5 rounded-full flex items-center gap-1.5 flex-shrink-0 transition-all text-xs font-body ${
                    idx === 0
                      ? 'border-[#FF9F0A]/40 bg-[#FF9F0A]/15 text-white font-medium'
                      : 'border-white/10 bg-white/[0.05] text-white/60'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full text-[7px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: team?.primaryColor || '#666' }}
                  >
                    {entry.teamAbbr}
                  </span>
                  <span>{entry.bidderName}:</span>
                  <strong className={`font-mono tabular-nums ${idx === 0 ? 'text-[#FF9F0A]' : 'text-white'}`}>
                    ₹{(entry.amount / 100).toFixed(2)} Cr
                  </strong>
                </div>
              );
            })
          ) : (
            <span className="text-xs text-white/40 italic font-body">
              No bids registered on current lot yet.
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
