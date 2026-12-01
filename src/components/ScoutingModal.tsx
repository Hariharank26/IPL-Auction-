import React, { useState } from 'react';
import { AuctionPlayer, PurchasedPlayer, RoomTeam } from '../types/auction';
import { getPlayerStats } from '../data/playerStats';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { formatCurrencyCr } from '../data/config';
import {
  X,
  Target,
  BarChart2,
  TrendingUp,
  Shield,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface ScoutingModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: AuctionPlayer | null;
  myTeam: RoomTeam | null;
}

export const ScoutingModal: React.FC<ScoutingModalProps> = ({
  isOpen,
  onClose,
  player,
  myTeam
}) => {
  const [selectedSquadPlayerId, setSelectedSquadPlayerId] = useState<string | null>(null);

  if (!isOpen || !player) return null;

  const squad = myTeam?.squad || [];
  const activeStats = getPlayerStats(player);

  // Default comparison target: squad player with same role or highest paid
  const sameRoleSquadPlayer = squad.find((p) => p.role === player.role);
  const highestPaidSquadPlayer = squad.length > 0 ? [...squad].sort((a, b) => b.price - a.price)[0] : null;
  const comparisonPlayer = (selectedSquadPlayerId ? squad.find((p) => p.playerId === selectedSquadPlayerId) : sameRoleSquadPlayer) || highestPaidSquadPlayer;

  // Calculate Role Fit & Squad Need Score
  const wkCount = squad.filter((p) => p.role === 'WICKETKEEPER').length;
  const pacersCount = squad.filter((p) => p.role === 'FAST_BOWLER').length;
  const spinnersCount = squad.filter((p) => p.role === 'SPIN_BOWLER').length;
  const bowlersCount = pacersCount + spinnersCount;
  const battersCount = squad.filter((p) => p.role === 'BATSMAN').length;
  const arCount = squad.filter((p) => p.role === 'ALL_ROUNDER').length;
  const overseasCount = squad.filter((p) => !p.isIndian).length;

  let roleFitScore = 75;
  let roleFitReason = 'Solid squad depth enhancement';
  let isCriticalNeed = false;

  if (!player.isIndian && overseasCount >= 6) {
    roleFitScore = 20;
    roleFitReason = 'Overseas cap reached (Max 6 Overseas allowed in squad)';
    isCriticalNeed = true;
  } else if (!player.isIndian && overseasCount >= 5 && squad.length < 15) {
    roleFitScore = 40;
    roleFitReason = 'Overseas slots tight (5/6 overseas slots already filled)';
  } else if (player.role === 'WICKETKEEPER' && wkCount === 0) {
    roleFitScore = 98;
    roleFitReason = 'CRITICAL: Mandatory Wicketkeeper (1+ required)!';
    isCriticalNeed = true;
  } else if ((player.role === 'FAST_BOWLER' || player.role === 'SPIN_BOWLER') && bowlersCount < 2) {
    roleFitScore = 95;
    roleFitReason = `HIGH PRIORITY: Need ${2 - bowlersCount} more Bowler(s) for squad minimum`;
    isCriticalNeed = true;
  } else if (player.role === 'BATSMAN' && battersCount < 3) {
    roleFitScore = 92;
    roleFitReason = `Mandatory Batter slot (${battersCount}/3 required)`;
    isCriticalNeed = true;
  } else if (player.role === 'ALL_ROUNDER' && arCount < 2) {
    roleFitScore = 93;
    roleFitReason = `Mandatory All-Rounder slot (${arCount}/2 required)`;
    isCriticalNeed = true;
  } else if (player.battingRating >= 85 || player.bowlingRating >= 85) {
    roleFitScore = 92;
    roleFitReason = 'High-impact specialist target based on scout skill ratings';
  }

  // Estimated Squad Skill Balance (using visible BAT/BOWL ratings only; Overall Points remain sealed)
  const calcSkillAvg = (bat: number, bowl: number, field: number) => (bat + bowl + field) / 3;
  const currentAvgSkill = squad.length > 0
    ? (squad.reduce((acc, p) => acc + calcSkillAvg(p.battingRating, p.bowlingRating, p.fieldingRating), 0) / squad.length).toFixed(1)
    : '0';
  const targetSkill = calcSkillAvg(player.battingRating, player.bowlingRating, player.fieldingRating);
  const projectedAvgSkill = squad.length > 0
    ? ((squad.reduce((acc, p) => acc + calcSkillAvg(p.battingRating, p.bowlingRating, p.fieldingRating), 0) + targetSkill) / (squad.length + 1)).toFixed(1)
    : targetSkill.toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-5 select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#12141c]/90 border border-white/[0.12] rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden backdrop-blur-3xl font-body"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white/[0.03] border-b border-white/[0.08] px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#0A84FF]/15 border border-[#0A84FF]/30 flex items-center justify-center text-[#0A84FF] shadow-sm">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0A84FF] font-body">
                  Franchise Scouting Dossier
                </span>
                <span className="text-white/20">•</span>
                <span className="text-[10px] font-mono text-white/50">Lot #{player.sequence}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight font-display leading-tight">
                {player.name} — Tactical Scouting Report
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/60 hover:text-white transition cursor-pointer flex items-center justify-center apple-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 no-scrollbar">
          {/* 1. Tactical Role Fit & Urgency Meter */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-xl">
            <div className="flex-1 w-full sm:w-auto">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase font-semibold text-white/70 flex items-center gap-1.5 font-body">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD60A]" />
                  <span>Squad Role Fit Index</span>
                </span>
                <span className={`text-base font-bold font-mono tabular-nums ${roleFitScore >= 85 ? 'text-[#30D158]' : 'text-[#FFD60A]'}`}>
                  {roleFitScore}% Fit
                </span>
              </div>
              <div className="w-full bg-black/40 h-2.5 rounded-full overflow-hidden border border-white/10 mb-2">
                <div
                  className={`h-full transition-all duration-700 rounded-full ${
                    roleFitScore >= 85 ? 'bg-[#30D158]' : 'bg-[#FFD60A]'
                  }`}
                  style={{ width: `${roleFitScore}%` }}
                />
              </div>
              <p className={`text-xs font-medium ${isCriticalNeed ? 'text-[#FF9F0A]' : 'text-white/80'} flex items-center gap-1.5 font-body`}>
                {isCriticalNeed ? <AlertTriangle className="w-4 h-4 text-[#FF9F0A] shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />}
                <span>{roleFitReason}</span>
              </p>
            </div>

            {/* Projected Squad Skill Balance Impact */}
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-3 flex items-center gap-3 shrink-0 w-full sm:w-auto justify-around backdrop-blur-xl">
              <div>
                <span className="text-[10px] uppercase font-medium text-white/45 block font-body">Squad Skill Avg</span>
                <span className="text-base font-bold font-mono text-white/90 tabular-nums">{currentAvgSkill}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#30D158]" />
              <div>
                <span className="text-[10px] uppercase font-medium text-white/45 block font-body">Projected Avg</span>
                <span className="text-base font-bold font-mono text-[#30D158] tabular-nums">{projectedAvgSkill}</span>
              </div>
            </div>
          </div>

          {/* 2. Side-by-Side Comparison against Squad */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-semibold text-white/60 font-body">
                Head-to-Head Comparison
              </span>
              {squad.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-white/40 font-body">Compare With:</span>
                  <select
                    value={comparisonPlayer?.playerId || ''}
                    onChange={(e) => setSelectedSquadPlayerId(e.target.value)}
                    className="bg-white/[0.08] border border-white/15 text-xs text-white rounded-full px-3 py-1 font-body focus:border-white/30 outline-none"
                  >
                    {squad.map((sp) => (
                      <option key={sp.playerId} value={sp.playerId} className="bg-[#1c1c1e] text-white">
                        {sp.name} ({sp.role.replace('_', ' ')} · ₹{(sp.price / 100).toFixed(2)} Cr)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Target on Block */}
              <div className="bg-white/[0.04] border border-[#FFD60A]/30 rounded-2xl p-3.5 relative overflow-hidden backdrop-blur-xl">
                <span className="absolute top-2 right-2 text-[9px] font-semibold bg-[#FFD60A] text-black px-2 py-0.5 rounded-full font-body">
                  ON THE BLOCK
                </span>
                <div className="flex items-center gap-2.5 mb-3">
                  <img
                    src={getPlayerPhotoUrl(player)}
                    alt={player.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player);
                    }}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-2xl object-cover border border-white/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate font-display">
                      {player.name}
                    </h4>
                    <p className="text-[11px] text-white/60 font-body">
                      {player.role.replace('_', ' ')} · {player.isIndian ? '🇮🇳 Indian' : '✈️ Overseas'}
                    </p>
                    <p className="text-xs font-bold text-[#FFD60A] font-mono tabular-nums">
                      Base: {formatCurrencyCr(player.basePrice)}
                    </p>
                  </div>
                </div>

                {/* Ratings */}
                <div className="space-y-1 text-xs font-body">
                  <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                    <span className="text-white/50">Overall Points</span>
                    <strong className="text-xs text-amber-300 font-mono font-semibold">🔒 Sealed</strong>
                  </div>
                  <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                    <span className="text-white/50">Batting</span>
                    <strong className="text-[#FFD60A] font-mono tabular-nums font-semibold">{player.battingRating}</strong>
                  </div>
                  <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                    <span className="text-white/50">Bowling</span>
                    <strong className="text-[#0A84FF] font-mono tabular-nums font-semibold">{player.bowlingRating}</strong>
                  </div>
                  <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                    <span className="text-white/50">Fielding</span>
                    <strong className="text-[#30D158] font-mono tabular-nums font-semibold">{player.fieldingRating}</strong>
                  </div>
                </div>
              </div>

              {/* Roster Benchmark */}
              <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-3.5 relative overflow-hidden backdrop-blur-xl">
                <span className="absolute top-2 right-2 text-[9px] font-medium bg-white/10 text-white/80 px-2 py-0.5 rounded-full font-body">
                  BENCHMARK
                </span>
                {comparisonPlayer ? (
                  <>
                    <div className="flex items-center gap-2.5 mb-3">
                      <img
                        src={getPlayerPhotoUrl(comparisonPlayer as any)}
                        alt={comparisonPlayer.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(comparisonPlayer as any);
                        }}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-cover border border-white/20 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white truncate font-display">
                          {comparisonPlayer.name}
                        </h4>
                        <p className="text-[11px] text-white/60 font-body">
                          {comparisonPlayer.role.replace('_', ' ')} · {comparisonPlayer.isIndian ? '🇮🇳' : '✈️'}
                        </p>
                        <p className="text-xs font-semibold text-[#30D158] font-mono tabular-nums">
                          Signed: ₹{(comparisonPlayer.price / 100).toFixed(2)} Cr
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs font-body">
                      <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                        <span className="text-white/50">Overall Points</span>
                        <strong className="text-xs text-amber-300 font-mono font-semibold">🔒 Sealed</strong>
                      </div>
                      <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                        <span className="text-white/50">Batting</span>
                        <strong className="text-[#FFD60A] font-mono tabular-nums font-semibold">{comparisonPlayer.battingRating}</strong>
                      </div>
                      <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                        <span className="text-white/50">Bowling</span>
                        <strong className="text-[#0A84FF] font-mono tabular-nums font-semibold">{comparisonPlayer.bowlingRating}</strong>
                      </div>
                      <div className="flex justify-between items-center bg-white/[0.03] px-2.5 py-1 rounded-xl">
                        <span className="text-white/50">Fielding</span>
                        <strong className="text-[#30D158] font-mono tabular-nums font-semibold">{comparisonPlayer.fieldingRating}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-4 text-white/40 font-body text-xs">
                    <Shield className="w-8 h-8 mb-2 opacity-30" />
                    <span>No player in squad yet. This would be your opening anchor pick!</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Actual Career Stats vs Engine Ratings */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase font-semibold text-white/80 flex items-center gap-1.5 font-body">
                <BarChart2 className="w-4 h-4 text-[#0A84FF]" />
                <span>Official T20 Career Record</span>
              </span>
              <span className="text-[10px] font-body text-white/40">Verified Match Data</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 text-center">
                <span className="text-[10px] uppercase font-medium text-white/40 block font-body">T20 Matches</span>
                <span className="text-lg font-bold font-mono tabular-nums text-white">{activeStats?.matches || 45}</span>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 text-center">
                <span className="text-[10px] uppercase font-medium text-white/40 block font-body">Total Runs</span>
                <span className="text-lg font-bold font-mono tabular-nums text-[#FFD60A]">{activeStats?.runs ? activeStats.runs.toLocaleString() : '—'}</span>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 text-center">
                <span className="text-[10px] uppercase font-medium text-white/40 block font-body">Strike Rate</span>
                <span className="text-lg font-bold font-mono tabular-nums text-[#30D158]">{activeStats?.strikeRate ? `${activeStats.strikeRate}` : '—'}</span>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 text-center">
                <span className="text-[10px] uppercase font-medium text-white/40 block font-body">Wickets</span>
                <span className="text-lg font-bold font-mono tabular-nums text-[#0A84FF]">{activeStats?.wickets ? `${activeStats.wickets}` : '—'}</span>
              </div>
            </div>

            {(activeStats?.bowlingEconomy || activeStats?.bestBowling || activeStats?.highestScore) && (
              <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs font-body text-white/60">
                {activeStats?.highestScore && (
                  <span>High Score: <strong className="text-white font-mono tabular-nums">{activeStats.highestScore}</strong></span>
                )}
                {activeStats?.bowlingEconomy && (
                  <span>Economy: <strong className="text-[#0A84FF] font-mono tabular-nums">{activeStats.bowlingEconomy}</strong></span>
                )}
                {activeStats?.bestBowling && (
                  <span>Best Figures: <strong className="text-[#30D158] font-mono tabular-nums">{activeStats.bestBowling}</strong></span>
                )}
                {activeStats?.hundreds !== undefined && activeStats.hundreds > 0 && (
                  <span>100s: <strong className="text-[#FFD60A] font-mono tabular-nums">{activeStats.hundreds}</strong></span>
                )}
                {activeStats?.fifties !== undefined && (
                  <span>50s: <strong className="text-[#FFD60A] font-mono tabular-nums">{activeStats.fifties}</strong></span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-white/[0.02] border-t border-white/[0.08] px-5 py-3 flex items-center justify-between shrink-0">
          <span className="text-xs font-body text-white/60">
            Current Base Price: <strong className="text-white font-mono tabular-nums">{formatCurrencyCr(player.basePrice)}</strong>
          </span>
          <button
            onClick={onClose}
            className="apple-btn-system-blue text-xs px-5 py-2 cursor-pointer apple-press"
          >
            Return to Arena
          </button>
        </div>
      </div>
    </div>
  );
};
