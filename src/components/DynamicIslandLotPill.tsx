import React from 'react';
import { AuctionPlayer, AuctionState, TeamId, BiddingWarState } from '../types/auction';
import { TEAMS } from '../data/teams';
import { Flame, Gavel, Swords, Clock, ShieldCheck, Zap } from 'lucide-react';

interface DynamicIslandLotPillProps {
  auctionState: AuctionState;
  currentPlayer: AuctionPlayer | null;
  currentBid: number; // in lakhs
  highestBidderTeamId: TeamId | null;
  highestBidderName: string | null;
  countdownSeconds: number;
  biddingWar?: BiddingWarState;
  isMyTeamHighest?: boolean;
}

export const DynamicIslandLotPill: React.FC<DynamicIslandLotPillProps> = ({
  auctionState,
  currentPlayer,
  currentBid,
  highestBidderTeamId,
  highestBidderName,
  countdownSeconds,
  biddingWar,
  isMyTeamHighest
}) => {
  if (!currentPlayer && auctionState === 'WAITING') return null;

  const isBidding = auctionState === 'BIDDING';
  const isReveal = auctionState === 'PLAYER_REVEAL';
  const isSold = auctionState === 'SOLD';
  const isUnsold = auctionState === 'UNSOLD';
  const isTension = isBidding && countdownSeconds <= 5;
  const isWar = isBidding && !!biddingWar?.active;

  const leaderTeam = highestBidderTeamId ? TEAMS[highestBidderTeamId] : null;

  return (
    <aside
      aria-label="Live Auction Dynamic Island Lot Status"
      className="w-full flex justify-center py-1 select-none pointer-events-auto"
    >
      <div
        className={`relative inline-flex flex-col items-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full border shadow-2xl backdrop-blur-3xl overflow-hidden ${
          isWar
            ? 'bg-black/90 border-[#FF9F0A]/80 shadow-[0_0_30px_rgba(255,159,10,0.35)] ring-1 ring-[#FF9F0A]/50 px-4 py-2'
            : isTension
            ? 'bg-black/85 border-[#FF453A]/60 shadow-[0_0_25px_rgba(255,69,58,0.25)] ring-1 ring-[#FF453A]/40 px-4 py-1.5'
            : isSold
            ? 'bg-black/85 border-[#30D158]/50 shadow-[0_0_20px_rgba(48,209,88,0.25)] px-4 py-1.5'
            : isUnsold
            ? 'bg-black/85 border-white/20 px-4 py-1.5'
            : 'bg-[#12141c]/80 border-white/[0.12] hover:border-white/20 px-3.5 py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
        }`}
      >
        {/* Main Content Line */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs font-body">
          {/* Left Lot # Pill */}
          {currentPlayer && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-mono font-bold bg-white/10 text-white/90 px-2 py-0.5 rounded-full border border-white/10">
                Lot #{currentPlayer.sequence}
              </span>
              <span className="text-white/80 font-semibold text-xs sm:text-sm font-display truncate max-w-[120px] sm:max-w-[160px]">
                {currentPlayer.name}
              </span>
            </div>
          )}

          <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />

          {/* Dynamic State Center */}
          {isReveal ? (
            <div className="flex items-center gap-1.5 text-xs text-[#0A84FF] font-medium shrink-0">
              <Zap className="w-3.5 h-3.5 fill-[#0A84FF]" />
              <span>Base: ₹{((currentPlayer?.basePrice || 200) / 100).toFixed(2)} Cr</span>
            </div>
          ) : isWar && biddingWar ? (
            <div className="flex items-center gap-2 shrink-0 animate-pulse">
              <div className="flex items-center gap-1 text-[#FF9F0A] font-bold text-xs uppercase tracking-wide">
                <Flame className="w-3.5 h-3.5 fill-[#FF9F0A] text-[#FF9F0A]" />
                <span>
                  {TEAMS[biddingWar.teamAId]?.shortName} ⚔️ {TEAMS[biddingWar.teamBId]?.shortName}
                </span>
              </div>
              <span className="bg-[#FF9F0A]/20 text-[#FF9F0A] border border-[#FF9F0A]/40 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full">
                {biddingWar.streak} Bids!
              </span>
            </div>
          ) : currentBid > 0 && leaderTeam ? (
            <div className="flex items-center gap-2 shrink-0">
              <div
                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-sm font-display shrink-0"
                style={{ backgroundColor: leaderTeam.primaryColor }}
              >
                {leaderTeam.abbr}
              </div>
              <span className="text-white font-semibold font-body text-xs truncate max-w-[100px] sm:max-w-[140px]">
                {isMyTeamHighest ? 'You lead' : leaderTeam.shortName}
              </span>
              <span className="text-sm sm:text-base font-bold font-timer text-[#30D158] tabular-nums">
                ₹{(currentBid / 100).toFixed(2)} Cr
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-white/50 shrink-0">
              <span>Awaiting opening bid</span>
            </div>
          )}

          {/* Right Status / Countdown Ring */}
          {isBidding && (
            <div className="flex items-center gap-1.5 pl-1 border-l border-white/10 shrink-0">
              <Clock
                className={`w-3.5 h-3.5 ${
                  countdownSeconds <= 3
                    ? 'text-[#FF453A] animate-ping'
                    : isTension
                    ? 'text-[#FF9F0A]'
                    : 'text-white/50'
                }`}
              />
              <span
                className={`font-timer text-xs font-bold tabular-nums ${
                  countdownSeconds <= 3
                    ? 'text-[#FF453A]'
                    : isTension
                    ? 'text-[#FF9F0A]'
                    : 'text-white/80'
                }`}
              >
                0{countdownSeconds}s
              </span>
            </div>
          )}

          {isSold && leaderTeam && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#30D158] shrink-0 font-body">
              <Gavel className="w-3.5 h-3.5 fill-[#30D158]" />
              <span>SOLD to {leaderTeam.shortName}</span>
            </div>
          )}

          {isUnsold && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white/50 shrink-0 font-body">
              <Gavel className="w-3.5 h-3.5" />
              <span>UNSOLD</span>
            </div>
          )}
        </div>

        {/* Tension Bottom Bar (Active during last 5 seconds) */}
        {isTension && (
          <div className="w-full h-1 bg-white/10 rounded-full mt-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ease-linear rounded-full ${
                countdownSeconds <= 2 ? 'bg-[#FF453A]' : 'bg-[#FF9F0A]'
              }`}
              style={{ width: `${(countdownSeconds / 5) * 100}%` }}
            />
          </div>
        )}
      </div>
    </aside>
  );
};
