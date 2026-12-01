import React, { useState, useMemo } from 'react';
import { RoomTeam, PlayerData, AuctionSessionFormat, GameMode, TeamId, PlayerRole } from '../types/auction';
import { getFormatConfig } from '../data/config';
import { TEAMS } from '../data/teams';
import {
  AlertCircle,
  CheckCircle2,
  Users,
  Wallet,
  Shield,
  Award,
  Zap,
  BarChart2,
  AlertTriangle,
  Sparkles,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Trophy,
  Filter
} from 'lucide-react';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { PlayerStatsModal } from './PlayerStatsModal';
import { validateSquad } from '../utils/squadBuilder';

interface TeamPanelProps {
  myTeam: RoomTeam | null;
  countdownSeconds: number;
  isBiddingOpen: boolean;
  format?: AuctionSessionFormat;
  gameMode?: GameMode;
  teams?: Record<TeamId, RoomTeam> | RoomTeam[];
}

type RoleFilter = 'ALL' | 'BATSMAN' | 'BOWLER' | 'WICKETKEEPER' | 'ALL_ROUNDER';

export const TeamPanel: React.FC<TeamPanelProps> = ({
  myTeam,
  countdownSeconds,
  isBiddingOpen,
  format,
  gameMode = 'Blitz',
  teams
}) => {
  const activeMode = gameMode || format || 'Blitz';
  const formatConfig = useMemo(() => getFormatConfig(activeMode), [activeMode]);
  const [inspectedPlayer, setInspectedPlayer] = useState<PlayerData | null>(null);
  const [showEfficiencyLeaderboard, setShowEfficiencyLeaderboard] = useState(false);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');

  // Normalize all room teams list
  const teamList = useMemo<RoomTeam[]>(() => {
    if (!teams) return myTeam ? [myTeam] : [];
    if (Array.isArray(teams)) return teams;
    return Object.values(teams);
  }, [teams, myTeam]);

  // Compute live efficiency telemetry: Lowest average price per player = Most Efficient
  const efficiencyData = useMemo(() => {
    const allFranchises = teamList.map((t) => {
      const config = t.teamConfig || TEAMS[t.teamId];
      const count = t.squad?.length || 0;
      const totalSpentLakhs = t.squad ? t.squad.reduce((sum, p) => sum + (p.price || 0), 0) : 0;
      const avgPriceLakhs = count > 0 ? totalSpentLakhs / count : 0;
      const avgPriceCr = avgPriceLakhs / 100;
      return {
        teamId: t.teamId,
        name: config?.name || t.teamId,
        shortName: config?.shortName || config?.abbr || t.teamId,
        abbr: config?.abbr || t.teamId,
        primaryColor: config?.primaryColor || '#3B82F6',
        secondaryColor: config?.secondaryColor || '#A3FF65',
        squadCount: count,
        totalSpentLakhs,
        totalSpentCr: totalSpentLakhs / 100,
        avgPriceLakhs,
        avgPriceCr,
        isMyTeam: myTeam?.teamId === t.teamId,
      };
    });

    const rankedWithBuys = allFranchises
      .filter((t) => t.squadCount > 0)
      .sort((a, b) => {
        if (a.avgPriceLakhs !== b.avgPriceLakhs) {
          return a.avgPriceLakhs - b.avgPriceLakhs;
        }
        return b.squadCount - a.squadCount;
      })
      .map((item, index) => ({
        ...item,
        rank: index + 1,
        isMostEfficient: index === 0,
      }));

    const mostEfficientTeam = rankedWithBuys.length > 0 ? rankedWithBuys[0] : null;
    const myTeamEfficiency = rankedWithBuys.find((t) => t.isMyTeam) || null;
    const isMyTeamMostEfficient = !!myTeamEfficiency && myTeamEfficiency.rank === 1;

    return {
      allFranchises,
      rankedWithBuys,
      mostEfficientTeam,
      myTeamEfficiency,
      isMyTeamMostEfficient,
    };
  }, [teamList, myTeam?.teamId]);

  if (!myTeam) {
    return (
      <section className="w-full h-full flex flex-col gap-3 font-sans">
        <div className="bg-[#0B1015] border-2 border-[#17232D] rounded-3xl p-6 text-center flex-1 flex flex-col items-center justify-center shadow-xl">
          <Shield className="w-10 h-10 text-white/20 mb-2" />
          <p className="text-xs uppercase text-white/50 font-black tracking-widest font-sports">No Franchise Assigned</p>
        </div>
      </section>
    );
  }

  const { teamConfig, remainingPurse, squad } = myTeam;
  const squadSize = squad.length;
  const maxSquad = formatConfig.maxSquad;
  const minSquad = formatConfig.minSquad;
  const isMega = formatConfig.id === 'Mega';
  const emptySlotsCount = Math.max(0, maxSquad - squadSize);
  const startingPurse = formatConfig.startingPurseLakhs;
  const purseSpentPercent = Math.min(100, Math.max(0, ((startingPurse - remainingPurse) / startingPurse) * 100));

  const myTotalSpentLakhs = squad.reduce((sum, p) => sum + (p.price || 0), 0);
  const myAvgPriceCr = squadSize > 0 ? myTotalSpentLakhs / squadSize / 100 : 0;

  // Validate squad composition
  const validation = validateSquad(squad, formatConfig.id);
  const {
    isQualified,
    overseasCount,
    maxSquadOverseas,
    wicketKeepersCount,
    minWicketKeepers,
    bowlersCount,
    minBowlers,
    batsmenCount,
    minBatsmen,
    allRoundersCount,
    minAllRounders,
    warnings
  } = validation;

  // Budget & Salary Cap Planning Logic
  const neededPlayersToQualify = Math.max(0, minSquad - squadSize);
  const minBasePriceLakhs = isMega ? 30 : 20;
  const minReserveRequiredLakhs = Math.max(0, neededPlayersToQualify - 1) * minBasePriceLakhs;
  const maxSafeBidLakhs = Math.max(0, remainingPurse - minReserveRequiredLakhs);
  const isBudgetAtRisk = remainingPurse <= minReserveRequiredLakhs + 100 && neededPlayersToQualify > 1;

  // Filter squad by selected role
  const filteredSquad = squad.filter((p) => {
    if (roleFilter === 'ALL') return true;
    if (roleFilter === 'BATSMAN') return p.role === 'BATSMAN';
    if (roleFilter === 'BOWLER') return p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER';
    if (roleFilter === 'WICKETKEEPER') return p.role === 'WICKETKEEPER';
    if (roleFilter === 'ALL_ROUNDER') return p.role === 'ALL_ROUNDER';
    return true;
  });

  return (
    <section className="w-full h-full flex flex-col gap-2.5 select-none font-sans">
      <div className="bg-[#12141c]/75 backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-3.5 sm:p-4 flex-1 flex flex-col justify-between overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
        {/* Franchise Header Banner */}
        <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08] shrink-0">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-bold border border-white/20 text-white shadow-md shrink-0 font-display relative"
            style={{ backgroundColor: teamConfig.primaryColor }}
          >
            {teamConfig.abbr}
            {efficiencyData.isMyTeamMostEfficient && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#30D158] text-black flex items-center justify-center shadow-md border border-black"
                title="Currently Most Efficient Franchise in Auction!"
              >
                <Sparkles className="w-2.5 h-2.5 fill-black" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <span className="text-[10px] font-body font-semibold uppercase text-white/50 tracking-wider flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#30D158]" /> Franchise Dugout
              </span>
              <span className="text-[10px] font-body font-medium uppercase px-2 py-0.5 rounded-full border bg-white/[0.06] border-white/10 text-white/80">
                {formatConfig.name} ({maxSquad} max)
              </span>
            </div>
            <h4 className="text-base font-semibold leading-tight text-white truncate font-display tracking-tight">
              {teamConfig.name}
            </h4>
          </div>
        </div>

        {/* Financial & Squad Gauges */}
        <div className="py-2.5 space-y-2 shrink-0">
          <div className="flex justify-between items-end">
            <div>
              <span className="text-[10px] uppercase text-white/45 font-semibold tracking-wider flex items-center gap-1 font-body">
                <Wallet className="w-3 h-3 text-[#30D158]" /> REMAINING PURSE
              </span>
              <p className="text-2xl font-bold text-white leading-none mt-1 font-display tabular-nums">
                ₹{(remainingPurse / 100).toFixed(2)}{' '}
                <span className="text-xs text-white/50 font-medium font-body">Cr</span>
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase text-white/45 font-semibold tracking-wider font-body">
                SQUAD ROSTER
              </span>
              <p className="text-2xl font-bold text-white leading-none mt-1 font-display tabular-nums">
                {squadSize} <span className="text-xs text-white/45 font-normal font-body">/ {maxSquad}</span>
              </p>
            </div>
          </div>

          {/* Purse Progress Bar */}
          <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden border border-white/10">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                remainingPurse < 500
                  ? 'bg-gradient-to-r from-red-600 to-[#FF453A]'
                  : 'bg-gradient-to-r from-emerald-500 to-[#30D158]'
              }`}
              style={{ width: `${purseSpentPercent}%` }}
            />
          </div>

          {/* Budget Cap & Reserve Warning Alert */}
          {isBudgetAtRisk && (
            <div className="bg-[#FF453A]/15 border border-[#FF453A]/30 rounded-2xl p-2.5 flex items-center gap-2 text-[#FF453A] text-xs font-body">
              <AlertTriangle className="w-4 h-4 text-[#FF453A] shrink-0" />
              <span>
                <strong>Budget Warning:</strong> Must reserve ₹{(minReserveRequiredLakhs / 100).toFixed(2)} Cr for remaining {neededPlayersToQualify} slot(s).
              </span>
            </div>
          )}

          {/* Tactical Role Slots Distribution & Missing Role Indicators */}
          <div className="grid grid-cols-5 gap-1.5 text-center text-xs font-body">
            <div className={`border rounded-xl py-1.5 ${batsmenCount < minBatsmen ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40' : 'bg-white/[0.04] border-white/[0.08]'}`}>
              <span className="text-white/40 font-semibold block text-[9px]">BAT</span>
              <span className={`font-bold font-mono tabular-nums ${batsmenCount >= minBatsmen ? 'text-[#30D158]' : 'text-[#FF9F0A]'}`}>
                {batsmenCount}/{minBatsmen}
              </span>
            </div>
            <div className={`border rounded-xl py-1.5 ${wicketKeepersCount < minWicketKeepers ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40' : 'bg-white/[0.04] border-white/[0.08]'}`}>
              <span className="text-white/40 font-semibold block text-[9px]">WK</span>
              <span className={`font-bold font-mono tabular-nums ${wicketKeepersCount >= minWicketKeepers ? 'text-[#30D158]' : 'text-[#FF9F0A]'}`}>
                {wicketKeepersCount}/{minWicketKeepers}
              </span>
            </div>
            <div className={`border rounded-xl py-1.5 ${allRoundersCount < minAllRounders ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40' : 'bg-white/[0.04] border-white/[0.08]'}`}>
              <span className="text-white/40 font-semibold block text-[9px]">AR</span>
              <span className={`font-bold font-mono tabular-nums ${allRoundersCount >= minAllRounders ? 'text-[#30D158]' : 'text-[#FF9F0A]'}`}>
                {allRoundersCount}/{minAllRounders}
              </span>
            </div>
            <div className={`border rounded-xl py-1.5 ${bowlersCount < minBowlers ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40' : 'bg-white/[0.04] border-white/[0.08]'}`}>
              <span className="text-white/40 font-semibold block text-[9px]">BOWL</span>
              <span className={`font-bold font-mono tabular-nums ${bowlersCount >= minBowlers ? 'text-[#30D158]' : 'text-[#FF9F0A]'}`}>
                {bowlersCount}/{minBowlers}
              </span>
            </div>
            <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl py-1.5">
              <span className="text-white/40 font-semibold block text-[9px]">OVERSEAS</span>
              <span className={`font-bold font-mono tabular-nums ${overseasCount <= maxSquadOverseas ? 'text-cyan-300' : 'text-[#FF453A]'}`}>
                {overseasCount}/{maxSquadOverseas}
              </span>
            </div>
          </div>
        </div>

        {/* Squad Builder Role Filter Tabs (Apple Segmented Style) */}
        <div className="apple-segmented-container w-full mb-2 shrink-0 justify-between">
          {(['ALL', 'BATSMAN', 'BOWLER', 'WICKETKEEPER', 'ALL_ROUNDER'] as RoleFilter[]).map((tab) => {
            const count = tab === 'ALL'
              ? squad.length
              : tab === 'BATSMAN'
              ? batsmenCount
              : tab === 'BOWLER'
              ? bowlersCount
              : tab === 'WICKETKEEPER'
              ? wicketKeepersCount
              : allRoundersCount;

            const label = tab === 'ALL' ? 'All' : tab === 'BATSMAN' ? 'Bat' : tab === 'BOWLER' ? 'Bowl' : tab === 'WICKETKEEPER' ? 'WK' : 'AR';

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`apple-segmented-item flex-1 justify-center ${
                  roleFilter === tab ? 'active' : ''
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* Squad Player List */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 min-h-0 pr-0.5">
          {filteredSquad.map((player, idx) => {
            const playerData: PlayerData = {
              id: player.playerId,
              name: player.name,
              displayName: player.displayName,
              role: player.role as any,
              playerType: player.playerType as any,
              basePrice: player.price,
              overallRating: player.overallRating,
              battingRating: player.battingRating,
              bowlingRating: player.bowlingRating,
              fieldingRating: player.fieldingRating,
              starRating: player.starRating,
              isIndian: player.isIndian,
              isOverseas: !player.isIndian,
              nationality: player.isIndian ? 'India' : 'Overseas',
              imageUrl: player.imageUrl
            };

            return (
              <div
                key={player.playerId}
                onClick={() => setInspectedPlayer(playerData)}
                className="bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.98] p-2.5 rounded-2xl flex justify-between items-center text-white gap-2 transition-all border border-white/[0.06] hover:border-white/20 cursor-pointer group apple-press shadow-sm"
                title="Click to view detailed player statistics"
              >
                <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                  <span className="text-[10px] text-white/40 font-mono w-4 shrink-0 font-bold">
                    {idx + 1}
                  </span>
                  <img
                    src={getPlayerPhotoUrl(player)}
                    alt={player.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(player);
                    }}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-white/20 shrink-0"
                  />
                  <div className="truncate">
                    <span className="text-xs font-semibold block truncate leading-tight font-display tracking-tight group-hover:text-white transition-colors">
                      {player.displayName || player.name}
                      {!player.isIndian && (
                        <span className="ml-1 text-[8px] bg-cyan-900/60 text-cyan-300 px-1.5 py-0.2 rounded-full border border-cyan-500/30">
                          OS
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-white/45 uppercase block leading-tight font-body">
                      {player.role.replace('_', ' ')} • <span className="text-amber-300/80 font-mono">Points Sealed</span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-semibold text-[#FF9F0A] tabular-nums">
                    ₹{(player.price / 100).toFixed(2)} Cr
                  </span>
                  <BarChart2 className="w-3.5 h-3.5 text-white/30 group-hover:text-white transition-colors" />
                </div>
              </div>
            );
          })}

          {filteredSquad.length === 0 && (
            <div className="p-3 text-center text-white/45 font-body text-xs bg-white/[0.03] rounded-2xl border border-white/[0.06]">
              No players matching {roleFilter} in squad yet.
            </div>
          )}

          {emptySlotsCount > 0 && roleFilter === 'ALL' && (
            <div className="h-9 border border-dashed border-white/15 rounded-2xl flex items-center justify-between px-3 bg-white/[0.02]">
              <span className="text-[10px] uppercase font-semibold text-white/35 font-body tracking-wider">
                + Empty Roster Slot #{squadSize + 1}
              </span>
              {squadSize < minSquad && (
                <span className="text-[9px] font-body text-[#FF9F0A] font-semibold">
                  Needed for min squad
                </span>
              )}
            </div>
          )}
        </div>

        {/* Qualification & Squad Warnings Strip */}
        <div className="pt-2 shrink-0">
          {!isQualified ? (
            <div className="bg-[#FF453A]/15 border border-[#FF453A]/30 rounded-2xl p-2.5 text-center">
              <p className="text-xs text-[#FF453A] font-medium flex items-center justify-center gap-1.5 font-body">
                <AlertCircle className="w-3.5 h-3.5 text-[#FF453A] shrink-0" />
                Acquire {minSquad - squadSize} more player(s) to qualify ({squadSize}/{minSquad})
              </p>
            </div>
          ) : warnings.length > 0 ? (
            <div className="bg-[#FF9F0A]/15 border border-[#FF9F0A]/30 rounded-2xl p-2.5 text-center">
              <p className="text-xs text-[#FF9F0A] font-medium flex items-center justify-center gap-1.5 font-body">
                <AlertTriangle className="w-3.5 h-3.5 text-[#FF9F0A] shrink-0" />
                Qualified • {warnings[0]}
              </p>
            </div>
          ) : (
            <div className="bg-[#30D158]/15 border border-[#30D158]/30 rounded-2xl p-2.5 text-center">
              <p className="text-xs text-[#30D158] font-medium flex items-center justify-center gap-1.5 font-body">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#30D158] shrink-0" />
                Squad & playing squad fully qualified
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Pop-up stats modal for squad player */}
      <PlayerStatsModal
        isOpen={!!inspectedPlayer}
        player={inspectedPlayer}
        onClose={() => setInspectedPlayer(null)}
        hideOverallPoints={true}
      />
    </section>
  );
};
