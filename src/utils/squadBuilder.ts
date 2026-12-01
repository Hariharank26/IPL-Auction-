import { PurchasedPlayer, AuctionSessionFormat, SquadValidationResult } from '../types/auction';
import { AUCTION_FORMAT_CONFIGS, normalizeGameMode, getFormatConfig } from '../data/config';

export interface PlayingSquadSelection {
  playingLineup: PurchasedPlayer[];
  bench: PurchasedPlayer[];
  overseasCount: number;
  wicketKeeperCount: number;
  bowlerCount: number;
  allRounderCount: number;
  batsmanCount: number;
  isValid: boolean;
  validationErrors: string[];
}

/**
 * Automatically selects the strongest tactical Playing Lineup according to format rules:
 * - Mega (18 players): 11 playing XI, Max 4 Overseas, Min 3 Batters, Min 1 WK, Min 2 All-Rounders, Min 2 Bowlers
 * - Blitz (7 players): 5 playing squad, Max 2 Overseas (3 in squad), Min 1 Batter, Min 1 WK, Min 1 All-Rounder, Min 1 Bowler
 */
export function autoSelectPlayingLineup(
  squad: PurchasedPlayer[],
  format: AuctionSessionFormat = 'Mega'
): PlayingSquadSelection {
  const config = getFormatConfig(format);
  const targetCount = config.playingSquadCount;
  const maxOverseas = config.lineupRules.maxOverseas;
  const minBatsmenReq = config.lineupRules.minBatsmen;
  const minWkReq = config.lineupRules.minWicketKeepers;
  const minArReq = config.lineupRules.minAllRounders;
  const minBowlersReq = config.lineupRules.minBowlers;

  if (squad.length <= targetCount) {
    const overseasCount = squad.filter(p => !p.isIndian).length;
    const wicketKeeperCount = squad.filter(p => p.role === 'WICKETKEEPER').length;
    const bowlerCount = squad.filter(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER').length;
    const allRounderCount = squad.filter(p => p.role === 'ALL_ROUNDER').length;
    const batsmanCount = squad.filter(p => p.role === 'BATSMAN').length;

    const validationErrors: string[] = [];
    if (overseasCount > maxOverseas) validationErrors.push(`Too many overseas players (${overseasCount}/${maxOverseas})`);
    if (batsmanCount < minBatsmenReq) validationErrors.push(`Requires at least ${minBatsmenReq} Batter${minBatsmenReq > 1 ? 's' : ''}`);
    if (wicketKeeperCount < minWkReq) validationErrors.push(`Requires at least ${minWkReq} Wicketkeeper`);
    if (allRounderCount < minArReq) validationErrors.push(`Requires at least ${minArReq} All-Rounder${minArReq > 1 ? 's' : ''}`);
    if (bowlerCount < minBowlersReq) validationErrors.push(`Requires at least ${minBowlersReq} Bowler${minBowlersReq > 1 ? 's' : ''}`);

    return {
      playingLineup: orderBattingLineup(squad),
      bench: [],
      overseasCount,
      wicketKeeperCount,
      bowlerCount,
      allRounderCount,
      batsmanCount,
      isValid: validationErrors.length === 0,
      validationErrors
    };
  }

  const sorted = [...squad].sort((a, b) => b.overallRating - a.overallRating);
  const selected: PurchasedPlayer[] = [];
  const selectedIds = new Set<string>();

  const canAdd = (player: PurchasedPlayer): boolean => {
    if (selectedIds.has(player.playerId)) return false;
    if (selected.length >= targetCount) return false;
    if (!player.isIndian) {
      const currentOverseas = selected.filter(p => !p.isIndian).length;
      if (currentOverseas >= maxOverseas) return false;
    }
    return true;
  };

  const addPlayer = (player: PurchasedPlayer) => {
    selected.push(player);
    selectedIds.add(player.playerId);
  };

  const pickRoleMinimum = (predicate: (p: PurchasedPlayer) => boolean, minCount: number) => {
    const candidates = sorted.filter(predicate);
    // Prefer Indian options first if overseas cap is tight
    const orderedCandidates = [
      ...candidates.filter(c => c.isIndian),
      ...candidates.filter(c => !c.isIndian)
    ].sort((a, b) => {
      const osDiff = Number(b.isIndian) - Number(a.isIndian);
      if (squad.filter(p => !p.isIndian).length > maxOverseas && osDiff !== 0) {
        return b.overallRating - a.overallRating + osDiff * 4;
      }
      return b.overallRating - a.overallRating;
    });

    for (const c of orderedCandidates) {
      const currentRoleCount = selected.filter(predicate).length;
      if (currentRoleCount >= minCount) break;
      if (canAdd(c)) {
        addPlayer(c);
      }
    }
  };

  // Fill mandatory minimums first
  pickRoleMinimum(p => p.role === 'WICKETKEEPER', minWkReq);
  pickRoleMinimum(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER', minBowlersReq);
  pickRoleMinimum(p => p.role === 'ALL_ROUNDER', minArReq);
  pickRoleMinimum(p => p.role === 'BATSMAN', minBatsmenReq);

  // Pick best remaining players while respecting overseas cap
  for (const p of sorted) {
    if (selected.length >= targetCount) break;
    if (canAdd(p)) {
      addPlayer(p);
    }
  }

  // Fallback if overseas cap blocked reaching targetCount
  if (selected.length < targetCount) {
    for (const p of sorted) {
      if (selected.length >= targetCount) break;
      if (!selectedIds.has(playerUniqueKey(p))) {
        selected.push(p);
        selectedIds.add(playerUniqueKey(p));
      }
    }
  }

  const orderedLineup = orderBattingLineup(selected);
  const bench = squad.filter(p => !selected.some(sel => sel.playerId === p.playerId));

  const overseasCount = orderedLineup.filter(p => !p.isIndian).length;
  const wicketKeeperCount = orderedLineup.filter(p => p.role === 'WICKETKEEPER').length;
  const bowlerCount = orderedLineup.filter(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER').length;
  const allRounderCount = orderedLineup.filter(p => p.role === 'ALL_ROUNDER').length;
  const batsmanCount = orderedLineup.filter(p => p.role === 'BATSMAN').length;

  const validationErrors: string[] = [];
  if (overseasCount > maxOverseas) validationErrors.push(`Too many overseas players (${overseasCount}/${maxOverseas})`);
  if (batsmanCount < minBatsmenReq) validationErrors.push(`Requires at least ${minBatsmenReq} Batter${minBatsmenReq > 1 ? 's' : ''}`);
  if (wicketKeeperCount < minWkReq) validationErrors.push(`Requires at least ${minWkReq} Wicketkeeper`);
  if (allRounderCount < minArReq) validationErrors.push(`Requires at least ${minArReq} All-Rounder${minArReq > 1 ? 's' : ''}`);
  if (bowlerCount < minBowlersReq) validationErrors.push(`Requires at least ${minBowlersReq} Bowler${minBowlersReq > 1 ? 's' : ''}`);

  return {
    playingLineup: orderedLineup,
    bench,
    overseasCount,
    wicketKeeperCount,
    bowlerCount,
    allRounderCount,
    batsmanCount,
    isValid: validationErrors.length === 0,
    validationErrors
  };
}

function playerUniqueKey(p: PurchasedPlayer): string {
  return p.playerId;
}

/**
 * Organizes players in standard batting order (1 to 11 / 1 to 5)
 */
export function orderBattingLineup(players: PurchasedPlayer[]): PurchasedPlayer[] {
  const batsAndWk = players
    .filter(p => p.role === 'BATSMAN' || p.role === 'WICKETKEEPER')
    .sort((a, b) => b.battingRating - a.battingRating);

  const allRounders = players
    .filter(p => p.role === 'ALL_ROUNDER')
    .sort((a, b) => (b.battingRating + b.bowlingRating) - (a.battingRating + a.bowlingRating));

  const bowlers = players
    .filter(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER')
    .sort((a, b) => b.bowlingRating - a.bowlingRating);

  return [...batsAndWk, ...allRounders, ...bowlers];
}

/**
 * Validates a squad against the chosen game mode constraints:
 * - Blitz: 7 max, 5 min, 5 playing squad, min 1 Batter, 1 WK, 1 All-Rounder, 1 Bowler, max 3 Squad Overseas / 2 Playing 5 Overseas
 * - Mega: 18 max, 11 min, 11 playing XI, min 3 Batters, 1 WK, 2 All-Rounders, 2 Bowlers, max 6 Squad Overseas / 4 XI Overseas
 */
export function validateSquad(
  squad: PurchasedPlayer[],
  format: AuctionSessionFormat = 'Mega'
): SquadValidationResult {
  const config = getFormatConfig(format);
  const isMega = config.id === 'Mega';
  const squadCount = squad.length;
  const minSquad = config.minSquad;
  const maxSquad = config.maxSquad;
  const playingSquadCount = config.playingSquadCount;
  const maxOverseas = config.lineupRules.maxOverseas;
  const maxSquadOverseas = config.lineupRules.maxSquadOverseas;
  const minBatsmen = config.lineupRules.minBatsmen;
  const minWicketKeepers = config.lineupRules.minWicketKeepers;
  const minAllRounders = config.lineupRules.minAllRounders;
  const minBowlers = config.lineupRules.minBowlers;

  const overseasCount = squad.filter(p => !p.isIndian).length;
  const wicketKeepersCount = squad.filter(p => p.role === 'WICKETKEEPER').length;
  const bowlersCount = squad.filter(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER').length;
  const batsmenCount = squad.filter(p => p.role === 'BATSMAN').length;
  const allRoundersCount = squad.filter(p => p.role === 'ALL_ROUNDER').length;

  const selection = autoSelectPlayingLineup(squad, format);
  const warnings: string[] = [];

  if (squadCount < minSquad) {
    warnings.push(`Need ${minSquad - squadCount} more player${minSquad - squadCount > 1 ? 's' : ''} to avoid elimination (min ${minSquad})`);
  }
  if (overseasCount > maxSquadOverseas) {
    warnings.push(`Exceeds squad overseas limit (${overseasCount}/${maxSquadOverseas})`);
  }
  if (batsmenCount < minBatsmen) {
    warnings.push(`Need at least ${minBatsmen} Batter${minBatsmen > 1 ? 's' : ''} (${batsmenCount}/${minBatsmen})`);
  }
  if (wicketKeepersCount < minWicketKeepers) {
    warnings.push(`Need at least ${minWicketKeepers} Wicketkeeper (${wicketKeepersCount}/${minWicketKeepers})`);
  }
  if (allRoundersCount < minAllRounders) {
    warnings.push(`Need at least ${minAllRounders} All-Rounder${minAllRounders > 1 ? 's' : ''} (${allRoundersCount}/${minAllRounders})`);
  }
  if (bowlersCount < minBowlers) {
    warnings.push(`Need at least ${minBowlers} Bowler${minBowlers > 1 ? 's' : ''} (${bowlersCount}/${minBowlers})`);
  }
  if (selection.overseasCount > maxOverseas) {
    warnings.push(`Exceeds overseas limit in ${isMega ? 'Playing XI' : 'Playing 5'} (${selection.overseasCount}/${maxOverseas})`);
  }

  const isQualified = squadCount >= minSquad;
  const canFieldValidLineup =
    squadCount >= playingSquadCount &&
    overseasCount <= maxSquadOverseas &&
    batsmenCount >= minBatsmen &&
    wicketKeepersCount >= minWicketKeepers &&
    allRoundersCount >= minAllRounders &&
    bowlersCount >= minBowlers;

  return {
    isQualified,
    canFieldValidLineup,
    squadCount,
    minSquad,
    maxSquad,
    playingSquadCount,
    overseasCount,
    maxOverseas,
    maxSquadOverseas,
    wicketKeepersCount,
    minWicketKeepers,
    bowlersCount,
    minBowlers,
    batsmenCount,
    minBatsmen,
    allRoundersCount,
    minAllRounders,
    warnings,
    playingLineup: selection.playingLineup,
    bench: selection.bench
  };
}
