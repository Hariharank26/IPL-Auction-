import React, { useState, useEffect, useRef, useMemo } from 'react';
import { RoomTeam, TeamId, PurchasedPlayer, AuctionSessionFormat } from '../types/auction';
import { TEAMS, ALL_TEAM_IDS } from '../data/teams';
import { formatCurrencyCr, getFormatConfig } from '../data/config';
import { autoSelectPlayingLineup, orderBattingLineup } from '../utils/squadBuilder';
import { useAuth } from '../contexts/AuthContext';
import {
  Trophy,
  ShieldAlert,
  Award,
  RefreshCw,
  User,
  Cpu,
  ChevronDown,
  ChevronUp,
  Star,
  BarChart3,
  CheckCircle2,
  Shield,
  Gavel,
  Medal,
  Users,
  Sparkles,
  Lock,
  Unlock,
  RotateCcw,
  Edit3,
  AlertTriangle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { VictoryCardModal } from './VictoryCardModal';

interface ResultsViewProps {
  teams: Record<TeamId, RoomTeam>;
  format?: AuctionSessionFormat;
  myTeamId?: TeamId;
  completionReason?: 'ALL_PLAYERS_COMPLETED' | 'ALL_TEAMS_FULL' | 'MANUAL_CONCLUDED';
  savedSelectedIds?: string[] | null;
  savedLineupLocked?: boolean;
  onConfirmLineup?: (selectedIds: string[], customLineups: Partial<Record<TeamId, PurchasedPlayer[]>>) => void;
  onEditLineup?: () => void;
  onRestartAuction: () => void;
  onOpenProfile?: () => void;
}

interface TeamEvaluation {
  team: RoomTeam;
  teamId: TeamId;
  squad: PurchasedPlayer[];
  playingPicks: PurchasedPlayer[];
  benchPicks: PurchasedPlayer[];
  playingTotalRating: number;
  playingAvgRating: number;
  playingTotalCost: number;
  fullSquadAvgRating: number;
  isQualified: boolean;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  teams,
  format = 'Mega' as AuctionSessionFormat,
  myTeamId,
  completionReason,
  savedSelectedIds,
  savedLineupLocked,
  onConfirmLineup,
  onEditLineup,
  onRestartAuction,
  onOpenProfile
}) => {
  const { user, signIn, saveAuctionResultToCloud } = useAuth();
  const formatConfig = getFormatConfig(format);
  const isMega = formatConfig.id === 'Mega';
  const targetLineupCount = formatConfig.playingSquadCount; // 11 (Mega) or 5 (Blitz)
  const lineupLabel = isMega ? 'Playing XI' : 'Playing 5';
  const minSquad = formatConfig.minSquad;
  const maxSquad = formatConfig.maxSquad;
  const maxOverseas = formatConfig.lineupRules.maxOverseas;
  const minBatsmen = formatConfig.lineupRules.minBatsmen;
  const minWK = formatConfig.lineupRules.minWicketKeepers;
  const minAllRounders = formatConfig.lineupRules.minAllRounders;
  const minBowlers = formatConfig.lineupRules.minBowlers;

  // Identify human team
  const humanTeam = useMemo(() => {
    if (myTeamId && teams[myTeamId]) return teams[myTeamId];
    return ALL_TEAM_IDS.map((id) => teams[id]).find((t) => t?.controllerType === 'HUMAN') || null;
  }, [teams, myTeamId]);

  const humanSquad = humanTeam?.squad || [];
  const requiredPickCount = Math.min(targetLineupCount, humanSquad.length);

  // Interactive Playing XI / Playing 5 selection state
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (savedSelectedIds && savedSelectedIds.length > 0) {
      return savedSelectedIds;
    }
    if (humanSquad.length > 0 && humanSquad.length <= targetLineupCount) {
      return humanSquad.map((p) => p.playerId);
    }
    return [];
  });

  const [isLineupLocked, setIsLineupLocked] = useState<boolean>(() => {
    if (savedLineupLocked) return true;
    return humanSquad.length === 0;
  });

  const [roleFilter, setRoleFilter] = useState<'ALL' | 'BATSMAN' | 'WICKETKEEPER' | 'ALL_ROUNDER' | 'BOWLER'>('ALL');
  const [expandedTeamId, setExpandedTeamId] = useState<TeamId | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<'STANDINGS' | 'ALL_PLAYERS' | 'LINEUP_COMPARISON'>('STANDINGS');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<'ALL' | TeamId>('ALL');
  const [isSavedToCloud, setIsSavedToCloud] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPlaces, setShowPlaces] = useState(true);
  const [isVictoryCardOpen, setIsVictoryCardOpen] = useState(false);
  const placesSectionRef = useRef<HTMLDivElement>(null);
  const playersSectionRef = useRef<HTMLDivElement>(null);
  const hasAutoSaved = useRef(false);

  // Selected players & live constraint evaluation for Human team
  const selectedPlayers = useMemo(() => {
    const idSet = new Set(selectedIds);
    return orderBattingLineup(humanSquad.filter((p) => idSet.has(p.playerId)));
  }, [humanSquad, selectedIds]);

  const selectedPointsTotal = useMemo(
    () => selectedPlayers.reduce((sum, p) => sum + p.overallRating, 0),
    [selectedPlayers]
  );

  const selectedOverseasCount = useMemo(
    () => selectedPlayers.filter((p) => !p.isIndian).length,
    [selectedPlayers]
  );
  const selectedBatsmenCount = useMemo(
    () => selectedPlayers.filter((p) => p.role === 'BATSMAN').length,
    [selectedPlayers]
  );
  const selectedWKCount = useMemo(
    () => selectedPlayers.filter((p) => p.role === 'WICKETKEEPER').length,
    [selectedPlayers]
  );
  const selectedARCount = useMemo(
    () => selectedPlayers.filter((p) => p.role === 'ALL_ROUNDER').length,
    [selectedPlayers]
  );
  const selectedBowlerCount = useMemo(
    () => selectedPlayers.filter((p) => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER').length,
    [selectedPlayers]
  );

  // Check if human squad is capable of satisfying lineup rules so user is never soft-locked
  const squadBatsmenTotal = humanSquad.filter((p) => p.role === 'BATSMAN').length;
  const squadHasWK = humanSquad.filter((p) => p.role === 'WICKETKEEPER').length >= minWK;
  const squadARTotal = humanSquad.filter((p) => p.role === 'ALL_ROUNDER').length;
  const squadBowlersTotal = humanSquad.filter(
    (p) => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER'
  ).length;
  const squadIndianCount = humanSquad.filter((p) => p.isIndian).length;
  const minIndianNeeded = Math.max(0, requiredPickCount - maxOverseas);
  const squadCanMeetOverseas = squadIndianCount >= minIndianNeeded;
  const squadCanMeetBatsmen = squadBatsmenTotal >= minBatsmen;
  const squadCanMeetAR = squadARTotal >= minAllRounders;
  const squadCanMeetBowlers = squadBowlersTotal >= minBowlers;

  const lineupWarnings: string[] = [];
  if (selectedOverseasCount > maxOverseas) {
    lineupWarnings.push(`Max ${maxOverseas} overseas allowed (${selectedOverseasCount}/${maxOverseas})`);
  }
  if (selectedBatsmenCount < minBatsmen) {
    lineupWarnings.push(`Min ${minBatsmen} Batters required`);
  }
  if (selectedWKCount < minWK) {
    lineupWarnings.push(`Min ${minWK} Wicketkeeper required`);
  }
  if (selectedARCount < minAllRounders) {
    lineupWarnings.push(`Min ${minAllRounders} All-Rounder${minAllRounders > 1 ? 's' : ''} required`);
  }
  if (selectedBowlerCount < minBowlers) {
    lineupWarnings.push(`Min ${minBowlers} Bowler${minBowlers > 1 ? 's' : ''} required`);
  }

  const hasBlockingConstraintError =
    (selectedOverseasCount > maxOverseas && squadCanMeetOverseas) ||
    (selectedBatsmenCount < minBatsmen && squadCanMeetBatsmen) ||
    (selectedWKCount < minWK && squadHasWK) ||
    (selectedARCount < minAllRounders && squadCanMeetAR) ||
    (selectedBowlerCount < minBowlers && squadCanMeetBowlers);

  const canLockLineup =
    selectedPlayers.length === requiredPickCount && !hasBlockingConstraintError;

  const handleTogglePlayer = (playerId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      if (prev.length >= requiredPickCount) {
        return prev;
      }
      return [...prev, playerId];
    });
  };

  const handleAutoPick = () => {
    if (!humanTeam) return;
    const auto = autoSelectPlayingLineup(humanTeam.squad, formatConfig.id);
    setSelectedIds(auto.playingLineup.map((p) => p.playerId));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleLockAndRevealWinner = () => {
    if (!canLockLineup) return;
    setIsLineupLocked(true);

    const customLineups: Partial<Record<TeamId, PurchasedPlayer[]>> = {};
    ALL_TEAM_IDS.forEach((tId) => {
      const t = teams[tId];
      if (!t) return;
      if (humanTeam && tId === humanTeam.teamId) {
        customLineups[tId] = selectedPlayers;
      } else {
        customLineups[tId] = autoSelectPlayingLineup(t.squad, formatConfig.id).playingLineup;
      }
    });

    onConfirmLineup?.(selectedIds, customLineups);

    try {
      confetti({
        particleCount: 120,
        spread: 85,
        origin: { y: 0.45 },
        colors: ['#eab308', '#3b82f6', '#10b981', '#f97316', '#a855f7']
      });
    } catch {
      // Ignore
    }
  };

  const handleReopenEditor = () => {
    setIsLineupLocked(false);
    onEditLineup?.();
  };

  const handleShowPlayersOfEachTeam = (teamId?: TeamId) => {
    setShowPlaces(true);
    setViewMode('ALL_PLAYERS');
    setSelectedTeamFilter(teamId || 'ALL');
    setTimeout(() => {
      playersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const toggleExpandAll = () => {
    setAllExpanded((prev) => !prev);
  };

  // Evaluate each team's squad based on their selected/auto-selected Playing XI or Playing 5
  const evaluations: TeamEvaluation[] = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return ALL_TEAM_IDS.map((tId) => {
      const t = teams[tId];
      if (!t) return null;

      let playingPicks: PurchasedPlayer[];
      if (humanTeam && tId === humanTeam.teamId && selectedIds.length > 0) {
        playingPicks = orderBattingLineup(t.squad.filter((p) => selectedSet.has(p.playerId)));
      } else {
        playingPicks = autoSelectPlayingLineup(t.squad, formatConfig.id).playingLineup;
      }

      const playingIdSet = new Set(playingPicks.map((p) => p.playerId));
      const benchPicks = [...t.squad]
        .filter((p) => !playingIdSet.has(p.playerId))
        .sort((a, b) => b.overallRating - a.overallRating);

      const sortedFullSquad = [...t.squad].sort((a, b) => {
        if (b.overallRating !== a.overallRating) {
          return b.overallRating - a.overallRating;
        }
        return b.price - a.price;
      });

      const playingTotalRating = playingPicks.reduce((sum, p) => sum + p.overallRating, 0);
      const playingAvgRating = playingPicks.length > 0 ? playingTotalRating / playingPicks.length : 0;
      const playingTotalCost = playingPicks.reduce((sum, p) => sum + p.price, 0);
      const fullSquadAvgRating =
        t.squad.length > 0
          ? t.squad.reduce((sum, p) => sum + p.overallRating, 0) / t.squad.length
          : 0;

      const isQualified = t.squad.length >= minSquad;

      return {
        team: t,
        teamId: tId,
        squad: sortedFullSquad,
        playingPicks,
        benchPicks,
        playingTotalRating,
        playingAvgRating,
        playingTotalCost,
        fullSquadAvgRating,
        isQualified
      };
    }).filter((e): e is TeamEvaluation => e !== null);
  }, [teams, format, humanTeam, selectedIds, minSquad]);

  // Sort Qualified teams strictly by combined Playing XI / Playing 5 Points descending
  const qualifiedRanked = useMemo(
    () =>
      evaluations
        .filter((e) => e.isQualified)
        .sort((a, b) => {
          if (b.playingTotalRating !== a.playingTotalRating) {
            return b.playingTotalRating - a.playingTotalRating;
          }
          if (b.team.remainingPurse !== a.team.remainingPurse) {
            return b.team.remainingPurse - a.team.remainingPurse;
          }
          const aBest = Math.max(0, ...a.playingPicks.map((p) => p.overallRating));
          const bBest = Math.max(0, ...b.playingPicks.map((p) => p.overallRating));
          return bBest - aBest;
        }),
    [evaluations]
  );

  const eliminatedTeams = useMemo(
    () => evaluations.filter((e) => !e.isQualified),
    [evaluations]
  );

  const champion = qualifiedRanked[0] || null;
  const allRanked = [...qualifiedRanked, ...eliminatedTeams];

  const toggleExpand = (tId: TeamId) => {
    setExpandedTeamId(expandedTeamId === tId ? null : tId);
  };

  const getPlaceInfo = (idx: number) => {
    switch (idx) {
      case 0:
        return {
          label: '1st Place',
          tag: 'Champion 🏆',
          borderClass: 'border-yellow-500/80 bg-gradient-to-r from-yellow-500/15 via-amber-500/10 to-transparent',
          badgeClass: 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/40 font-black',
          podiumColor: 'text-yellow-400',
          icon: <Trophy className="w-4 h-4 fill-current text-black" />
        };
      case 1:
        return {
          label: '2nd Place',
          tag: 'Runner-Up 🥈',
          borderClass: 'border-slate-400/60 bg-gradient-to-r from-slate-300/10 via-slate-400/5 to-transparent',
          badgeClass: 'bg-slate-300 text-black shadow-md shadow-slate-300/30 font-black',
          podiumColor: 'text-slate-300',
          icon: <Medal className="w-4 h-4 text-black" />
        };
      case 2:
        return {
          label: '3rd Place',
          tag: '2nd Runner-Up 🥉',
          borderClass: 'border-amber-700/60 bg-gradient-to-r from-amber-700/10 via-amber-800/5 to-transparent',
          badgeClass: 'bg-amber-700 text-white shadow-md shadow-amber-700/30 font-black',
          podiumColor: 'text-amber-500',
          icon: <Award className="w-4 h-4 text-white" />
        };
      case 3:
        return {
          label: '4th Place',
          tag: 'Playoffs 🏅',
          borderClass: 'border-white/20 bg-white/5',
          badgeClass: 'bg-white/20 text-white font-bold',
          podiumColor: 'text-white/80',
          icon: null
        };
      case 4:
        return {
          label: '5th Place',
          tag: '5th Place',
          borderClass: 'border-white/15 bg-white/5',
          badgeClass: 'bg-white/15 text-white/70 font-bold',
          podiumColor: 'text-white/60',
          icon: null
        };
      case 5:
        return {
          label: '6th Place',
          tag: '6th Place',
          borderClass: 'border-white/10 bg-white/5',
          badgeClass: 'bg-white/10 text-white/60 font-bold',
          podiumColor: 'text-white/50',
          icon: null
        };
      default:
        return {
          label: `${idx + 1}th Place`,
          tag: `${idx + 1}th Place`,
          borderClass: 'border-white/10 bg-white/5',
          badgeClass: 'bg-white/10 text-white font-bold',
          podiumColor: 'text-white/50',
          icon: null
        };
    }
  };

  // Auto-save tournament results to Firestore once user locks Playing XI / Playing 5
  useEffect(() => {
    if (!user || hasAutoSaved.current || !champion || !isLineupLocked) return;

    const myEvaluation =
      evaluations.find((e) => humanTeam && e.teamId === humanTeam.teamId) ||
      evaluations.find((e) => e.team.controllerType === 'HUMAN') ||
      evaluations[0];

    if (!myEvaluation) return;

    hasAutoSaved.current = true;
    setIsSaving(true);

    const userRank = qualifiedRanked.findIndex((e) => e.teamId === myEvaluation.teamId) + 1;
    const isUserChampion = champion.teamId === myEvaluation.teamId;

    const auctionPayload = {
      auctionId: `auc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      gameMode: (evaluations.filter((e) => e.team.controllerType === 'HUMAN').length > 1
        ? 'MULTIPLAYER'
        : 'SINGLE_PLAYER') as 'SINGLE_PLAYER' | 'MULTIPLAYER',
      userTeamId: myEvaluation.teamId,
      userRank: userRank > 0 ? userRank : allRanked.length,
      isChampion: isUserChampion,
      userTop5Score: myEvaluation.playingTotalRating,
      userPurseRemaining: myEvaluation.team.remainingPurse,
      startingPurseLakhs: formatConfig.startingPurseLakhs,
      championTeamId: champion.teamId,
      championManager: champion.team.participantName,
      championTop5Score: champion.playingTotalRating,
      top5Picks: myEvaluation.playingPicks.map((p) => ({
        name: p.name,
        role: p.role || 'ALL_ROUNDER',
        overallRating: p.overallRating,
        price: p.price,
        isIndian: p.isIndian ?? true
      })),
      allStandings: qualifiedRanked.map((e, idx) => ({
        teamId: e.teamId,
        teamName: TEAMS[e.teamId].name,
        managerName: e.team.participantName,
        rank: idx + 1,
        top5Score: e.playingTotalRating,
        squadCount: e.squad.length,
        remainingPurse: e.team.remainingPurse,
        isChampion: idx === 0
      }))
    };

    saveAuctionResultToCloud(auctionPayload).then((success) => {
      setIsSaving(false);
      if (success) {
        setIsSavedToCloud(true);
      }
    });
  }, [user, champion, isLineupLocked]);

  const handleManualSave = async () => {
    if (!user) {
      await signIn();
    }
  };

  // Filtered squad for Playing XI / Playing 5 picker
  const sortedHumanSquad = useMemo(() => {
    return [...humanSquad]
      .filter((p) => {
        if (roleFilter === 'ALL') return true;
        if (roleFilter === 'BOWLER') return p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER';
        return p.role === roleFilter;
      })
      .sort((a, b) => b.overallRating - a.overallRating);
  }, [humanSquad, roleFilter]);

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-12 py-6 sm:py-8 max-w-6xl mx-auto w-full select-none">
      {/* Top Banner */}
      <div className="text-center mb-6 sm:mb-8 space-y-3 font-body">
        <div className="inline-flex items-center gap-2 bg-white/[0.06] text-white/90 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide border border-white/[0.1] backdrop-blur-xl shadow-sm">
          {isLineupLocked ? (
            <>
              <Gavel className="w-3.5 h-3.5 text-[#FFD60A]" />
              <span>AUCTION CONCLUDED • {lineupLabel.toUpperCase()} STANDINGS FINALIZED</span>
            </>
          ) : (
            <>
              <Unlock className="w-3.5 h-3.5 text-[#30D158]" />
              <span>POINTS REVEALED • SELECT YOUR {lineupLabel.toUpperCase()}</span>
            </>
          )}
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight font-display">
          {isLineupLocked ? (
            <>
              Auction <span className="bg-gradient-to-r from-[#FFD60A] via-[#FFAE00] to-[#FFD60A] bg-clip-text text-transparent">Concluded.</span>
            </>
          ) : (
            <>
              Player Points <span className="bg-gradient-to-r from-[#30D158] via-[#A3FF65] to-[#FFD60A] bg-clip-text text-transparent">Revealed!</span>
            </>
          )}
        </h1>

        <div className="inline-flex items-center gap-2 bg-[#FFD60A]/10 border border-[#FFD60A]/25 px-3.5 py-1 rounded-full text-[#FFD60A] text-xs font-medium backdrop-blur-md">
          <Trophy className="w-3.5 h-3.5 text-[#FFD60A]" />
          <span>
            {formatConfig.name} Mode • Winner Decided by Highest {lineupLabel} Combined Points
          </span>
        </div>

        <p className="text-xs sm:text-sm text-white/65 max-w-2xl mx-auto leading-relaxed">
          {!isLineupLocked
            ? `Every bought player's hidden Overall Points are now unlocked! Pick your ${requiredPickCount}-player ${lineupLabel} manually (or use Auto-Pick) and lock your lineup to crown the tournament champion.`
            : completionReason === 'ALL_TEAMS_FULL'
            ? `All ${allRanked.length} franchises have completed their squads! Combined ${lineupLabel} points of each qualified franchise determine the official championship standings.`
            : `The auction is complete and ${lineupLabel} rosters are locked. The qualified franchise with the most combined points in their ${lineupLabel} wins!`}
        </p>

        {/* STAGE 1: INTERACTIVE PLAYING XI / PLAYING 5 PICKER */}
        {!isLineupLocked && humanTeam && (
          <div className="mt-6 text-left space-y-5 animate-fadeIn">
            {/* Sticky Selection Summary & Action Bar */}
            <div className="bg-[#12141c]/95 border border-[#30D158]/35 rounded-3xl p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-black text-white shadow-lg border border-white/20 shrink-0 font-display"
                    style={{ backgroundColor: TEAMS[humanTeam.teamId].primaryColor }}
                  >
                    {TEAMS[humanTeam.teamId].abbr}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-bold text-white font-display">
                        Build Your {lineupLabel} ({selectedPlayers.length}/{requiredPickCount})
                      </h2>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#30D158]/15 text-[#30D158] border border-[#30D158]/30">
                        {selectedPointsTotal} PTS
                      </span>
                    </div>
                    <p className="text-xs text-white/60 mt-0.5">
                      {TEAMS[humanTeam.teamId].name} • Squad of {humanSquad.length} players bought • Tap players below to add/remove
                    </p>
                  </div>
                </div>

                {/* Constraint Badges + Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      selectedBatsmenCount < minBatsmen
                        ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#FF9F0A]'
                        : 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158]'
                    }`}
                  >
                    BAT: {selectedBatsmenCount}/{minBatsmen}+
                  </span>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      selectedWKCount < minWK
                        ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#FF9F0A]'
                        : 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158]'
                    }`}
                  >
                    WK: {selectedWKCount}/{minWK}+
                  </span>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      selectedARCount < minAllRounders
                        ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#FF9F0A]'
                        : 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158]'
                    }`}
                  >
                    AR: {selectedARCount}/{minAllRounders}+
                  </span>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      selectedBowlerCount < minBowlers
                        ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#FF9F0A]'
                        : 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158]'
                    }`}
                  >
                    BOWL: {selectedBowlerCount}/{minBowlers}+
                  </span>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      selectedOverseasCount > maxOverseas
                        ? 'bg-[#FF453A]/15 border-[#FF453A]/40 text-[#FF453A]'
                        : 'bg-white/5 border-white/15 text-white/75'
                    }`}
                  >
                    OS: {selectedOverseasCount}/{maxOverseas}
                  </span>
                </div>
              </div>

              {/* Warnings if any */}
              {lineupWarnings.length > 0 && selectedPlayers.length > 0 && (
                <div className="mt-3 px-3.5 py-2 rounded-2xl bg-[#FF9F0A]/10 border border-[#FF9F0A]/30 text-xs text-[#FF9F0A] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {lineupWarnings.join(' • ')}
                    {!hasBlockingConstraintError && ' (Squad lacks eligible players — you can still confirm)'}
                  </span>
                </div>
              )}

              {/* Selection Action Buttons */}
              <div className="mt-4 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoPick}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0A84FF]/20 hover:bg-[#0A84FF]/30 border border-[#0A84FF]/40 text-[#0A84FF] hover:text-white text-xs sm:text-sm font-semibold transition cursor-pointer apple-press"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Auto-Pick Best {lineupLabel}</span>
                  </button>

                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white/70 hover:text-white text-xs font-semibold transition cursor-pointer apple-press"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLockAndRevealWinner}
                  disabled={!canLockLineup}
                  className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold transition apple-press ${
                    canLockLineup
                      ? 'btn-paddle-primary text-white shadow-[0_8px_25px_rgba(48,209,88,0.4)] cursor-pointer'
                      : 'bg-white/10 text-white/40 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {selectedPlayers.length < requiredPickCount
                      ? `Select ${requiredPickCount - selectedPlayers.length} More Player${requiredPickCount - selectedPlayers.length > 1 ? 's' : ''}`
                      : hasBlockingConstraintError
                      ? 'Fix Lineup Rule Above'
                      : `Lock ${lineupLabel} & Reveal Winner`}
                  </span>
                </button>
              </div>
            </div>

            {/* Role Filter Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'ALL', label: `All Squad (${humanSquad.length})` },
                    { id: 'BATSMAN', label: 'Batsmen' },
                    { id: 'WICKETKEEPER', label: 'Wicketkeepers' },
                    { id: 'ALL_ROUNDER', label: 'All-Rounders' },
                    { id: 'BOWLER', label: 'Bowlers' }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRoleFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      roleFilter === tab.id
                        ? 'bg-white/20 text-white border border-white/30 shadow-sm'
                        : 'bg-white/[0.04] text-white/60 hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-white/50 font-mono">
                Sorted by Revealed Points (High → Low)
              </span>
            </div>

            {/* Interactive Squad Cards Grid with Revealed Points */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sortedHumanSquad.map((p) => {
                const isSelected = selectedIds.includes(p.playerId);
                const isDisabledToAdd = !isSelected && selectedIds.length >= requiredPickCount;

                return (
                  <button
                    key={p.playerId}
                    type="button"
                    disabled={isDisabledToAdd}
                    onClick={() => handleTogglePlayer(p.playerId)}
                    className={`text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 relative overflow-hidden ${
                      isSelected
                        ? 'bg-[#30D158]/12 border-[#30D158] ring-1 ring-[#30D158]/40 shadow-[0_6px_25px_rgba(48,209,88,0.2)] cursor-pointer'
                        : isDisabledToAdd
                        ? 'bg-white/[0.02] border-white/[0.06] opacity-50 cursor-not-allowed'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.1] hover:border-white/25 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative shrink-0">
                        <img
                          src={getPlayerPhotoUrl(p, { revealOverall: true })}
                          alt={p.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                          }}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-white/20"
                        />
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#30D158] text-black flex items-center justify-center shadow">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-white truncate font-display">
                            {p.name}
                          </h4>
                          {!p.isIndian && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-semibold shrink-0">
                              OS
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-white/55 truncate">
                          {p.role.replace('_', ' ')} • {formatCurrencyCr(p.price)}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-white/50 mt-0.5">
                          <span>BAT <strong className="text-white/80">{p.battingRating}</strong></span>
                          <span>BOWL <strong className="text-white/80">{p.bowlingRating}</strong></span>
                          <span>FLD <strong className="text-white/80">{p.fieldingRating}</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Revealed Overall Points Pill */}
                    <div className="text-right shrink-0">
                      <div
                        className={`px-2.5 py-1.5 rounded-xl border font-mono text-center ${
                          isSelected
                            ? 'bg-[#30D158]/20 border-[#30D158]/40 text-[#30D158]'
                            : 'bg-[#FFD60A]/15 border-[#FFD60A]/35 text-[#FFD60A]'
                        }`}
                      >
                        <span className="text-base font-black leading-none block tabular-nums">
                          {p.overallRating}
                        </span>
                        <span className="text-[8px] uppercase font-bold tracking-wider opacity-80 block mt-0.5">
                          PTS
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 2 HEADER CONTROLS (Shown when Lineup is Locked) */}
        {isLineupLocked && (
          <>
            {/* Cloud Sync Status Strip */}
            <div className="max-w-md mx-auto pt-1">
              {user ? (
                <div className="bg-[#30D158]/10 border border-[#30D158]/20 rounded-2xl px-3.5 py-1.5 flex items-center justify-between text-xs backdrop-blur-xl">
                  <span className="text-[#30D158] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isSavedToCloud
                      ? 'Auction Result Saved to Cloud'
                      : isSaving
                      ? 'Saving to Cloud Profile...'
                      : 'Cloud Synced'}
                  </span>
                  {onOpenProfile && (
                    <button
                      onClick={onOpenProfile}
                      className="text-[11px] font-semibold text-white/70 hover:text-white underline cursor-pointer apple-press"
                    >
                      View Career →
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-[#0A84FF]/10 border border-[#0A84FF]/20 rounded-2xl px-3.5 py-2 flex items-center justify-between text-xs backdrop-blur-xl">
                  <span className="text-white/80 font-medium">
                    Sync tournament records to your cloud profile:
                  </span>
                  <button
                    onClick={handleManualSave}
                    className="apple-btn-blue text-white font-semibold px-3 py-1 rounded-full text-xs ml-2 cursor-pointer apple-press shadow-sm"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>

            {/* Primary Action Buttons */}
            <div className="pt-3 pb-1 flex flex-col sm:flex-row items-center justify-center gap-3 px-2 flex-wrap">

              {humanTeam && humanSquad.length > targetLineupCount && (
                <button
                  type="button"
                  onClick={handleReopenEditor}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 font-body font-semibold text-xs sm:text-sm px-5 py-3 rounded-full transition-all cursor-pointer apple-press bg-white/10 hover:bg-white/15 text-white border border-white/15"
                >
                  <Edit3 className="w-4 h-4 text-[#30D158]" />
                  <span>Edit My {lineupLabel}</span>
                </button>
              )}

              <button
                id="show-places-button"
                onClick={() => {
                  if (!showPlaces) setShowPlaces(true);
                  setViewMode('STANDINGS');
                  setTimeout(() => {
                    placesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 100);
                }}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 font-body font-semibold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full transition-all cursor-pointer apple-press ${
                  showPlaces && viewMode === 'STANDINGS'
                    ? 'bg-[#FFD60A] text-black shadow-md'
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                }`}
              >
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Show Team Places</span>
              </button>

              <button
                id="show-players-button"
                onClick={() => handleShowPlayersOfEachTeam()}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 font-body font-semibold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full transition-all cursor-pointer apple-press ${
                  showPlaces && viewMode === 'ALL_PLAYERS'
                    ? 'apple-btn-blue text-white shadow-md'
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Show Squad Players</span>
              </button>

              {champion && (
                <button
                  id="export-victory-card-button"
                  onClick={() => setIsVictoryCardOpen(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 font-body font-semibold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full transition-all cursor-pointer apple-press bg-[#FFD60A]/15 hover:bg-[#FFD60A]/25 text-[#FFD60A] border border-[#FFD60A]/35 shadow-sm"
                  title="Download & Share Championship Poster Graphic"
                >
                  <Trophy className="w-4 h-4 fill-current text-[#FFD60A] shrink-0" />
                  <span>Export Victory Poster</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* STAGE 2: STANDINGS & RESULTS */}
      {isLineupLocked && showPlaces && (
        <div ref={placesSectionRef} className="space-y-8 animate-fadeIn">
          {/* Quick Places Podium Cards for All Teams */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-yellow-400 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-400" />
                Official Places of Each Team (1st to {allRanked.length}th)
              </h3>
              <span className="text-xs text-white/50 font-mono">
                Ranked by {lineupLabel} Combined Points
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
              {allRanked.map((evalItem, idx) => {
                const placeInfo = getPlaceInfo(idx);
                const teamConf = TEAMS[evalItem.teamId];
                return (
                  <div
                    key={evalItem.teamId}
                    onClick={() => handleShowPlayersOfEachTeam(evalItem.teamId)}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer hover:scale-105 hover:border-yellow-400/60 ${placeInfo.borderClass} group`}
                    title="Click to view full squad of players"
                  >
                    <div className={`text-[10px] uppercase px-2 py-0.5 rounded-full inline-block mb-1.5 ${placeInfo.badgeClass}`}>
                      {placeInfo.label}
                    </div>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white mx-auto mb-1.5 shadow"
                      style={{ backgroundColor: teamConf.primaryColor }}
                    >
                      {teamConf.abbr}
                    </div>
                    <h5 className="text-xs font-black uppercase italic text-white truncate">
                      {teamConf.name}
                    </h5>
                    <div className="text-xs font-black text-yellow-400 font-mono mt-1">
                      {evalItem.playingTotalRating} <span className="text-[9px] text-white/40 font-normal">pts</span>
                    </div>
                    <div className="text-[10px] text-white/40 mt-0.5">
                      Avg {evalItem.playingAvgRating.toFixed(1)} PTS
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-white/10">
                      <span className="text-[10px] text-blue-300 font-bold uppercase tracking-wider group-hover:underline flex items-center justify-center gap-1">
                        <Users className="w-3 h-3 text-blue-400" />
                        <span>View Players ({evalItem.team.squad.length})</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex justify-center w-full px-2">
            <div className="inline-flex bg-black/60 border border-white/15 p-1.5 rounded-2xl gap-1.5 max-w-full overflow-x-auto shadow-xl">
              <button
                onClick={() => setViewMode('STANDINGS')}
                className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 ${
                  viewMode === 'STANDINGS'
                    ? 'bg-gradient-to-r from-yellow-500 to-amber-500 text-black shadow-lg shadow-yellow-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>Places & Standings</span>
              </button>
              <button
                id="tab-players-of-each-team"
                onClick={() => setViewMode('ALL_PLAYERS')}
                className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 ${
                  viewMode === 'ALL_PLAYERS'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Players of Each Team</span>
              </button>
              <button
                onClick={() => setViewMode('LINEUP_COMPARISON')}
                className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 ${
                  viewMode === 'LINEUP_COMPARISON'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>{lineupLabel} Face-Off</span>
              </button>
            </div>
          </div>

          {/* Champion Highlight Announcement Box */}
          {champion && (
            <div className="bg-gradient-to-r from-yellow-600/25 via-amber-900/30 to-black border-2 border-yellow-500/60 rounded-3xl p-5 sm:p-8 mb-8 shadow-2xl relative overflow-hidden animate-fadeIn">
              <div
                className="absolute -right-16 -top-16 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none"
                style={{ backgroundColor: TEAMS[champion.teamId].primaryColor }}
              />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                <div className="flex items-center gap-4 sm:gap-6">
                  <div
                    className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center text-2xl sm:text-4xl font-black text-white shadow-2xl border-2 border-yellow-400/60 shrink-0"
                    style={{ backgroundColor: TEAMS[champion.teamId].primaryColor }}
                  >
                    {TEAMS[champion.teamId].abbr}
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 bg-yellow-500 text-black text-[10px] sm:text-xs px-2.5 py-1 rounded font-black uppercase tracking-widest mb-1.5">
                      <Trophy className="w-3.5 h-3.5 fill-current" />
                      <span>IPL 2026 Auction Champion</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase italic text-white tracking-tight">
                      {TEAMS[champion.teamId].name}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/70 mt-1 flex items-center gap-2">
                      <span>Manager:</span>
                      <strong className="text-white bg-white/10 px-2 py-0.5 rounded font-mono">
                        {champion.team.participantName}
                      </strong>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 font-bold uppercase">
                        {champion.team.controllerType === 'HUMAN' ? 'Human Player' : 'AI Bot'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Champion Metrics Card */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-black/60 border border-white/15 rounded-2xl p-3 sm:p-4 text-center">
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-yellow-400 tracking-wider block">
                      {lineupLabel} Points
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-yellow-400 font-mono">
                      {champion.playingTotalRating}
                    </span>
                    <span className="text-[9px] text-white/50 block font-semibold">
                      Avg {champion.playingAvgRating.toFixed(1)} PTS
                    </span>
                  </div>
                  <div className="border-l border-white/10 pl-2 sm:pl-4">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-white/40 tracking-wider block">
                      Squad Size
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-white">
                      {champion.team.squad.length}/{maxSquad}
                    </span>
                    <span className="text-[9px] text-emerald-400 block font-semibold">
                      Qualified
                    </span>
                  </div>
                  <div className="border-l border-white/10 pl-2 sm:pl-4">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-white/40 tracking-wider block">
                      Purse Left
                    </span>
                    <span className="text-lg sm:text-xl font-mono font-black text-emerald-400">
                      {formatCurrencyCr(champion.team.remainingPurse)}
                    </span>
                    <span className="text-[9px] text-white/50 block font-semibold">
                      of ₹{formatConfig.startingPurseCr}.00 Cr
                    </span>
                  </div>
                </div>
              </div>

              {/* Champion's Winning Playing Lineup Showcase */}
              <div className="mt-6 pt-5 border-t border-white/15">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] uppercase font-black tracking-widest text-yellow-400 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    Champion's Winning {lineupLabel}
                  </span>
                  <span className="text-[11px] text-white/50 font-mono">
                    Combined Cost: {formatCurrencyCr(champion.playingTotalCost)}
                  </span>
                </div>
                <div className={`grid grid-cols-2 sm:grid-cols-3 ${isMega ? 'md:grid-cols-4 lg:grid-cols-6' : 'md:grid-cols-5'} gap-2.5`}>
                  {champion.playingPicks.map((p, idx) => (
                    <div
                      key={p.playerId}
                      className="bg-black/50 border border-yellow-500/30 rounded-xl p-2.5 flex items-center gap-2.5 hover:border-yellow-500/60 transition-colors"
                    >
                      <div className="relative shrink-0">
                        <img
                          src={getPlayerPhotoUrl(p, { revealOverall: true })}
                          alt={p.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                          }}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-white/20"
                        />
                        <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-yellow-500 text-black text-[9px] font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                      </div>
                      <div className="truncate min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate leading-tight">
                          {p.name}
                        </p>
                        <div className="flex items-center justify-between gap-1 mt-0.5">
                          <span className="text-[9px] text-yellow-400 font-black">
                            {p.overallRating} PTS
                          </span>
                          <span className="text-[9px] text-white/50 font-mono">
                            {formatCurrencyCr(p.price)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW MODE 1: Standings List */}
          {viewMode === 'STANDINGS' && (
            <div className="space-y-4 mb-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest text-yellow-400 flex items-center gap-2">
                    <Award className="w-4 h-4 text-yellow-400" /> Official Standings by {lineupLabel} ({allRanked.length} Teams)
                  </h3>
                  <span className="text-xs text-white/40 italic">
                    Ranked 1st to {allRanked.length}th by {lineupLabel} Combined Points
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleExpandAll}
                    className="bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer active:scale-95 shadow"
                  >
                    <Users className="w-3.5 h-3.5 text-yellow-400" />
                    <span>{allExpanded ? 'Collapse All Teams' : 'Show All Players (Expand All)'}</span>
                  </button>

                  <button
                    onClick={() => handleShowPlayersOfEachTeam()}
                    className="bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/40 px-3 py-1.5 rounded-xl text-xs font-bold text-blue-300 flex items-center gap-1.5 transition cursor-pointer active:scale-95 shadow"
                  >
                    <span>Full Squad View →</span>
                  </button>
                </div>
              </div>

              {allRanked.map((evalItem, idx) => {
                const teamConfig = TEAMS[evalItem.teamId];
                const isExpanded = allExpanded || expandedTeamId === evalItem.teamId;
                const isWinner = idx === 0;
                const placeInfo = getPlaceInfo(idx);

                return (
                  <div
                    key={evalItem.teamId}
                    className={`border rounded-2xl overflow-hidden transition-all ${
                      isWinner
                        ? 'bg-gradient-to-r from-yellow-500/10 via-white/5 to-white/5 border-yellow-500/50 shadow-lg'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div
                      onClick={() => toggleExpand(evalItem.teamId)}
                      className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="flex flex-col items-center justify-center shrink-0 min-w-[76px]">
                          <span
                            className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 flex items-center gap-1 uppercase tracking-wider ${placeInfo.badgeClass}`}
                          >
                            {placeInfo.icon}
                            <span>{placeInfo.label}</span>
                          </span>
                          <span className="text-[10px] text-white/50 font-bold uppercase mt-0.5">
                            {placeInfo.tag}
                          </span>
                        </div>

                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-base font-black text-white shadow border border-white/20 shrink-0"
                          style={{ backgroundColor: teamConfig.primaryColor }}
                        >
                          {teamConfig.abbr}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base sm:text-lg font-black uppercase italic text-white">
                              {teamConfig.name}
                            </h4>
                            {isWinner && (
                              <span className="bg-yellow-500 text-black text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider flex items-center gap-1">
                                <Trophy className="w-3 h-3 fill-current" /> Winner
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-white/50 flex items-center gap-1.5 mt-0.5">
                            {evalItem.team.controllerType === 'HUMAN' ? (
                              <User className="w-3 h-3 text-green-400" />
                            ) : (
                              <Cpu className="w-3 h-3 text-white/40" />
                            )}
                            <span>{evalItem.team.participantName}</span>
                            <span className="text-white/30">•</span>
                            <span>{evalItem.team.squad.length} Players</span>
                          </p>
                        </div>
                      </div>

                      {/* Stats Metrics */}
                      <div className="flex items-center gap-4 sm:gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-white/10">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-yellow-400 tracking-widest block">
                            {lineupLabel} Points
                          </span>
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-base sm:text-lg font-black text-yellow-400 font-mono">
                              {evalItem.playingTotalRating}
                            </span>
                            <span className="text-[10px] text-white/40 font-mono">pts</span>
                          </div>
                          <span className="text-[9px] text-white/40 block">
                            Avg {evalItem.playingAvgRating.toFixed(1)} PTS
                          </span>
                        </div>

                        <div className="text-right hidden sm:block">
                          <span className="text-[10px] uppercase font-bold text-white/40 tracking-widest block">
                            Squad Avg
                          </span>
                          <span className="text-base font-black text-white/80">
                            {Math.round(evalItem.fullSquadAvgRating)}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-white/40 tracking-widest block">
                            Purse Left
                          </span>
                          <span className="text-sm sm:text-base font-mono font-bold text-emerald-400">
                            {formatCurrencyCr(evalItem.team.remainingPurse)}
                          </span>
                        </div>

                        <div className="text-white/40 pl-1">
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </div>
                      </div>
                    </div>

                    {/* Lineup Mini Preview Bar */}
                    <div className="px-4 sm:px-5 pb-4 pt-1 flex flex-wrap items-center gap-2 bg-black/20">
                      <span className="text-[10px] uppercase font-bold text-white/40 tracking-wider mr-1 shrink-0">
                        {lineupLabel}:
                      </span>
                      {evalItem.playingPicks.map((p, pIdx) => (
                        <span
                          key={p.playerId}
                          className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 px-2 py-1 rounded-lg text-xs font-semibold text-white/90"
                        >
                          <span className="text-[9px] font-mono text-yellow-400 font-bold">
                            #{pIdx + 1}
                          </span>
                          <span className="truncate max-w-[90px]">{p.name}</span>
                          <span className="text-[10px] font-black bg-blue-500/20 text-blue-400 px-1 rounded">
                            {p.overallRating}
                          </span>
                        </span>
                      ))}
                    </div>

                    {/* Expanded Full Roster Drawer */}
                    {isExpanded && (
                      <div className="p-4 sm:p-5 bg-black/50 border-t border-white/10 space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs uppercase font-black tracking-wider text-yellow-400 flex items-center gap-1.5">
                              <Star className="w-3.5 h-3.5 fill-current" />
                              {lineupLabel} Starters (Score: {evalItem.playingTotalRating} pts)
                            </span>
                            <span className="text-xs text-white/50 font-mono">
                              Total Spent: {formatCurrencyCr(evalItem.playingTotalCost)}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {evalItem.playingPicks.map((p, pIdx) => (
                              <div
                                key={p.playerId}
                                className="bg-yellow-500/5 border border-yellow-500/30 p-3 rounded-xl flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 truncate min-w-0">
                                  <div className="relative shrink-0">
                                    <img
                                      src={getPlayerPhotoUrl(p, { revealOverall: true })}
                                      alt={p.name}
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                                      }}
                                      referrerPolicy="no-referrer"
                                      className="w-10 h-10 rounded-lg object-cover border border-white/20"
                                    />
                                    <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-yellow-500 text-black text-[9px] font-black flex items-center justify-center">
                                      {pIdx + 1}
                                    </span>
                                  </div>
                                  <div className="truncate min-w-0">
                                    <p className="text-sm font-bold uppercase text-white truncate">
                                      {p.name}
                                    </p>
                                    <p className="text-[10px] text-white/50 uppercase">
                                      {p.role.replace('_', ' ')} • <strong className="text-yellow-400">{p.overallRating} PTS</strong>
                                    </p>
                                  </div>
                                </div>
                                <span className="text-xs font-mono font-black text-emerald-400 italic shrink-0">
                                  {formatCurrencyCr(p.price)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {evalItem.benchPicks.length > 0 && (
                          <div className="pt-3 border-t border-white/10">
                            <span className="text-xs uppercase font-bold tracking-wider text-white/50 block mb-2">
                              Bench Reserves ({evalItem.benchPicks.length})
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {evalItem.benchPicks.map((p) => (
                                <div
                                  key={p.playerId}
                                  className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center justify-between gap-3 opacity-75"
                                >
                                  <div className="flex items-center gap-2.5 truncate min-w-0">
                                    <img
                                      src={getPlayerPhotoUrl(p, { revealOverall: true })}
                                      alt={p.name}
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                                      }}
                                      referrerPolicy="no-referrer"
                                      className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
                                    />
                                    <div className="truncate min-w-0">
                                      <p className="text-xs font-bold uppercase text-white truncate">
                                        {p.name}
                                      </p>
                                      <p className="text-[9px] text-white/40 uppercase">
                                        {p.role.replace('_', ' ')} • {p.overallRating} PTS
                                      </p>
                                    </div>
                                  </div>
                                  <span className="text-xs font-mono font-bold text-white/70 shrink-0">
                                    {formatCurrencyCr(p.price)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* VIEW MODE 2: PLAYERS OF EACH TEAM */}
          {viewMode === 'ALL_PLAYERS' && (
            <div ref={playersSectionRef} className="space-y-6 mb-10 animate-fadeIn">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5">
                <div>
                  <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-yellow-400 flex items-center gap-2 font-display">
                    <Users className="w-5 h-5 text-yellow-400" />
                    Players of Each Franchise Squad
                  </h3>
                  <p className="text-xs text-white/60 mt-0.5">
                    Full squads of all franchises. <strong className="text-yellow-400 font-bold">{lineupLabel} Starters</strong> are highlighted with golden badges.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold bg-white/10 px-3 py-1.5 rounded-xl text-white/80 border border-white/15 whitespace-nowrap">
                    {maxSquad} Players / Team Max
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 select-none">
                <button
                  onClick={() => setSelectedTeamFilter('ALL')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 border ${
                    selectedTeamFilter === 'ALL'
                      ? 'bg-yellow-500 text-black border-yellow-400 shadow-lg shadow-yellow-500/30'
                      : 'bg-black/50 text-white/70 hover:text-white border-white/10'
                  }`}
                >
                  <span>All {allRanked.length} Franchises</span>
                </button>
                {allRanked.map((evalItem) => {
                  const teamConf = TEAMS[evalItem.teamId];
                  const isSelected = selectedTeamFilter === evalItem.teamId;
                  return (
                    <button
                      key={evalItem.teamId}
                      onClick={() => setSelectedTeamFilter(evalItem.teamId)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 border ${
                        isSelected
                          ? 'border-yellow-400 bg-yellow-500/20 text-yellow-300 shadow-md'
                          : 'border-white/10 bg-black/40 text-white/70 hover:text-white'
                      }`}
                    >
                      <div
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black text-white shadow shrink-0"
                        style={{ backgroundColor: teamConf.primaryColor }}
                      >
                        {teamConf.abbr}
                      </div>
                      <span>{teamConf.abbr}</span>
                      <span className="text-[10px] font-mono opacity-60">({evalItem.team.squad.length})</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-6">
                {allRanked
                  .filter((e) => selectedTeamFilter === 'ALL' || e.teamId === selectedTeamFilter)
                  .map((evalItem, idx) => {
                    const teamConf = TEAMS[evalItem.teamId];
                    const placeInfo = getPlaceInfo(idx);
                    const isWinner = idx === 0;

                    return (
                      <div
                        key={evalItem.teamId}
                        className="bg-black/50 border border-white/15 rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden"
                        style={{ borderTop: `4px solid ${teamConf.primaryColor}` }}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10 mb-5">
                          <div className="flex items-center gap-3.5">
                            <div
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-xl font-black text-white shadow-xl border-2 border-white/20 shrink-0 font-teko"
                              style={{ backgroundColor: teamConf.primaryColor }}
                            >
                              {teamConf.abbr}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-xl sm:text-2xl font-black uppercase italic tracking-wide text-white font-teko">
                                  {teamConf.name}
                                </h4>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${placeInfo.badgeClass}`}>
                                  {placeInfo.label}
                                </span>
                                {isWinner && (
                                  <span className="bg-yellow-500 text-black text-[10px] px-2 py-0.5 rounded-full font-black uppercase flex items-center gap-1">
                                    <Trophy className="w-3 h-3 fill-current" /> Champion
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-white/50 flex items-center gap-2 mt-0.5 font-mono">
                                <span>Manager: <strong className="text-white/80">{evalItem.team.participantName}</strong></span>
                                <span>•</span>
                                <span>{evalItem.team.controllerType === 'HUMAN' ? '🎮 Human User' : '🤖 AI Franchise'}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                            <div className="text-left md:text-right">
                              <span className="text-[9px] uppercase font-bold text-yellow-400 tracking-widest block">
                                {lineupLabel} Points
                              </span>
                              <span className="text-lg font-black text-yellow-400 font-mono">
                                {evalItem.playingTotalRating} <span className="text-xs font-normal text-white/40">pts</span>
                              </span>
                              <span className="text-[10px] text-white/50 block font-mono">
                                Avg {evalItem.playingAvgRating.toFixed(1)} PTS
                              </span>
                            </div>

                            <div className="text-left md:text-right">
                              <span className="text-[9px] uppercase font-bold text-white/40 tracking-widest block">
                                Squad Size
                              </span>
                              <span className="text-lg font-black text-white font-mono">
                                {evalItem.team.squad.length} <span className="text-xs font-normal text-white/40">/ {maxSquad}</span>
                              </span>
                              <span className="text-[10px] text-white/50 block">
                                {evalItem.team.squad.length >= maxSquad ? 'Full Squad' : `${maxSquad - evalItem.team.squad.length} slots free`}
                              </span>
                            </div>

                            <div className="text-left md:text-right">
                              <span className="text-[9px] uppercase font-bold text-emerald-400 tracking-widest block">
                                Remaining Purse
                              </span>
                              <span className="text-lg font-black text-emerald-400 font-mono">
                                {formatCurrencyCr(evalItem.team.remainingPurse)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {evalItem.team.squad.length === 0 ? (
                          <div className="py-8 text-center text-white/40 text-xs italic bg-white/5 rounded-2xl border border-white/10">
                            No players acquired during auction.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <span className="text-xs uppercase font-black tracking-wider text-yellow-400 flex items-center gap-1.5 font-condensed">
                                  <Star className="w-4 h-4 fill-current text-yellow-400" />
                                  {lineupLabel.toUpperCase()} (DETERMINES TOURNAMENT WINNER)
                                </span>
                                <span className="text-xs text-white/50 font-mono">
                                  Combined Points: {evalItem.playingTotalRating} pts
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                                {evalItem.playingPicks.map((p, pIdx) => (
                                  <div
                                    key={p.playerId}
                                    className="bg-gradient-to-b from-yellow-500/10 via-black/40 to-black/60 border-2 border-yellow-500/40 rounded-2xl p-3.5 flex flex-col justify-between hover:border-yellow-400 transition-all shadow-md group relative"
                                  >
                                    <div className="flex items-start justify-between gap-2 mb-2.5">
                                      <div className="relative">
                                        <img
                                          src={getPlayerPhotoUrl(p, { revealOverall: true })}
                                          alt={p.name}
                                          onError={(e) => {
                                            (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                                          }}
                                          referrerPolicy="no-referrer"
                                          className="w-12 h-12 rounded-xl object-cover border border-white/20 shadow"
                                        />
                                        <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-yellow-500 text-black text-[10px] font-black flex items-center justify-center shadow">
                                          #{pIdx + 1}
                                        </span>
                                      </div>
                                      <div className="text-right">
                                        <span className="text-xs font-black bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 px-1.5 py-0.5 rounded-lg font-mono">
                                          {p.overallRating} PTS
                                        </span>
                                        <span className="block text-[9px] uppercase font-bold text-white/50 mt-1">
                                          {p.role.replace('_', ' ')}
                                        </span>
                                      </div>
                                    </div>

                                    <div>
                                      <h5 className="text-sm font-black uppercase text-white truncate leading-tight">
                                        {p.name}
                                      </h5>
                                      <div className="flex items-center justify-between text-[10px] text-white/60 font-mono mt-1 pt-1.5 border-t border-white/10">
                                        <span>{p.isIndian ? '🇮🇳 Indian' : '✈️ Overseas'}</span>
                                        <span className="font-black text-emerald-400">
                                          {formatCurrencyCr(p.price)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {evalItem.benchPicks.length > 0 && (
                              <div className="pt-3 border-t border-white/10">
                                <span className="text-xs uppercase font-bold tracking-wider text-white/50 flex items-center gap-1.5 mb-3 font-condensed">
                                  <span>BENCH SQUAD RESERVES</span>
                                  <span className="text-[10px] text-white/40">({evalItem.benchPicks.length} Players)</span>
                                </span>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                                  {evalItem.benchPicks.map((p, bIdx) => (
                                    <div
                                      key={p.playerId}
                                      className="bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col justify-between opacity-80 hover:opacity-100 hover:border-white/30 transition-all"
                                    >
                                      <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="relative">
                                          <img
                                            src={getPlayerPhotoUrl(p, { revealOverall: true })}
                                            alt={p.name}
                                            onError={(e) => {
                                              (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                                            }}
                                            referrerPolicy="no-referrer"
                                            className="w-10 h-10 rounded-lg object-cover border border-white/15"
                                          />
                                          <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-slate-700 text-white text-[9px] font-bold flex items-center justify-center">
                                            #{bIdx + evalItem.playingPicks.length + 1}
                                          </span>
                                        </div>
                                        <div className="text-right">
                                          <span className="text-xs font-bold text-white/80 font-mono">
                                            {p.overallRating} PTS
                                          </span>
                                          <span className="block text-[9px] uppercase text-white/40">
                                            {p.role.replace('_', ' ')}
                                          </span>
                                        </div>
                                      </div>

                                      <div>
                                        <h5 className="text-xs font-bold uppercase text-white/90 truncate">
                                          {p.name}
                                        </h5>
                                        <div className="flex items-center justify-between text-[10px] text-white/50 font-mono mt-1 pt-1 border-t border-white/10">
                                          <span>Bench</span>
                                          <span className="text-emerald-400 font-bold">
                                            {formatCurrencyCr(p.price)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* VIEW MODE 3: LINEUP FACE-OFF MATRIX */}
          {viewMode === 'LINEUP_COMPARISON' && (
            <div className="space-y-4 mb-10 animate-fadeIn">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-widest text-yellow-400 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" /> {lineupLabel} Face-Off Matrix
                </h3>
                <span className="text-xs text-white/50">
                  Side-by-side breakdown of each franchise's {lineupLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {evaluations.map((evalItem) => {
                  const teamConfig = TEAMS[evalItem.teamId];
                  const isWinner = champion?.teamId === evalItem.teamId;

                  return (
                    <div
                      key={evalItem.teamId}
                      className={`bg-white/5 border rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
                        isWinner
                          ? 'border-yellow-500/70 bg-yellow-500/5 ring-2 ring-yellow-500/20'
                          : evalItem.isQualified
                          ? 'border-white/15'
                          : 'border-red-500/30 bg-red-950/10 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black text-white shadow"
                              style={{ backgroundColor: teamConfig.primaryColor }}
                            >
                              {teamConfig.abbr}
                            </div>
                            <div>
                              <h4 className="text-sm font-black uppercase italic text-white leading-tight">
                                {teamConfig.name}
                              </h4>
                              <span className="text-[10px] text-white/50">
                                {evalItem.team.participantName}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[9px] uppercase font-bold text-white/40 block">
                              {lineupLabel}
                            </span>
                            <span className={`text-base font-black font-mono ${isWinner ? 'text-yellow-400' : 'text-white'}`}>
                              {evalItem.playingTotalRating} pts
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 mb-4">
                          {evalItem.playingPicks.map((p, idx) => (
                            <div
                              key={p.playerId}
                              className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 text-xs"
                            >
                              <div className="flex items-center gap-2 truncate min-w-0">
                                <span className="w-4 h-4 rounded-full bg-white/10 text-white/70 text-[9px] font-bold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <img
                                  src={getPlayerPhotoUrl(p, { revealOverall: true })}
                                  alt={p.name}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(p, { revealOverall: true });
                                  }}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-6 rounded object-cover shrink-0"
                                />
                                <span className="font-bold text-white truncate max-w-[120px]">
                                  {p.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] font-black bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                                  {p.overallRating} PTS
                                </span>
                                <span className="text-[10px] font-mono text-white/50">
                                  {formatCurrencyCr(p.price)}
                                </span>
                              </div>
                            </div>
                          ))}

                          {Array.from({ length: Math.max(0, targetLineupCount - evalItem.playingPicks.length) }).map((_, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-lg border border-dashed border-red-500/30 bg-red-500/5 text-[11px] text-red-400 text-center font-medium"
                            >
                              Missing Pick #{evalItem.playingPicks.length + idx + 1} (Incomplete)
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                        <span className="text-white/50">
                          Purse Left: <strong className="text-emerald-400 font-mono">{formatCurrencyCr(evalItem.team.remainingPurse)}</strong>
                        </span>
                        {isWinner ? (
                          <span className="text-yellow-400 font-bold flex items-center gap-1">
                            <Trophy className="w-3.5 h-3.5 fill-current" /> Champion
                          </span>
                        ) : evalItem.isQualified ? (
                          <span className="text-white/60">
                            {evalItem.playingTotalRating - (champion?.playingTotalRating || 0)} pts vs Leader
                          </span>
                        ) : (
                          <span className="text-red-400 font-bold">Disqualified</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Eliminated Franchises Section */}
          {eliminatedTeams.length > 0 && (
            <div className="space-y-3 mb-10">
              <h3 className="text-sm font-bold uppercase tracking-widest text-red-400 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> Disqualified Franchises (Fewer Than {minSquad} Players)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {eliminatedTeams.map((evalItem) => {
                  const teamConfig = TEAMS[evalItem.teamId];
                  return (
                    <div
                      key={evalItem.teamId}
                      className="bg-red-950/15 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white shadow opacity-60 shrink-0"
                          style={{ backgroundColor: teamConfig.primaryColor }}
                        >
                          {teamConfig.abbr}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black uppercase italic text-white">
                              {teamConfig.name}
                            </h4>
                            <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.5 rounded font-black uppercase">
                              Eliminated
                            </span>
                          </div>
                          <p className="text-xs text-white/50 mt-0.5">
                            Manager: {evalItem.team.participantName} • Completed only {evalItem.team.squad.length}/{minSquad} required picks
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[9px] uppercase font-bold text-white/40 block">
                          Purse Left
                        </span>
                        <span className="text-xs font-mono font-bold text-white/70">
                          {formatCurrencyCr(evalItem.team.remainingPurse)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Section: Start New Game Button */}
      <div className="text-center mt-10 sm:mt-14 pb-12 pt-6 border-t border-white/10">
        <p className="text-xs uppercase font-bold tracking-widest text-white/50 mb-3 font-mono">
          Auction Concluded • Ready for Next Season
        </p>
        <button
          id="start-new-game-button"
          onClick={onRestartAuction}
          className="w-full sm:w-auto max-w-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm sm:text-xl px-6 sm:px-14 py-3.5 sm:py-5 rounded-2xl uppercase italic tracking-wider transition-all shadow-2xl shadow-blue-600/40 inline-flex items-center justify-center gap-2.5 sm:gap-3 cursor-pointer hover:scale-105 active:scale-95 border border-blue-400/40"
        >
          <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6" />
          <span>Start New Game</span>
        </button>
      </div>

      {/* Championship Victory Poster Export Modal */}
      {isVictoryCardOpen && champion && (
        <VictoryCardModal
          championTeam={champion.team}
          championTeamId={champion.teamId}
          managerName={champion.team.participantName}
          squad={champion.squad}
          top5Picks={champion.playingPicks}
          top5TotalRating={champion.playingTotalRating}
          remainingPurseCr={champion.team.remainingPurse / 100}
          isUserChampion={humanTeam ? champion.teamId === humanTeam.teamId : champion.team.controllerType === 'HUMAN'}
          format={formatConfig.id}
          onClose={() => setIsVictoryCardOpen(false)}
        />
      )}
    </div>
  );
};
