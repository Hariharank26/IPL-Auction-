import { AuctionSessionFormat, GameMode } from '../types/auction';

export interface AuctionFormatConfig {
  id: GameMode;
  name: string;
  badge: string;
  description: string;
  startingPurseLakhs: number; // 5000 (₹50 Cr) vs 9000 (₹90 Cr)
  startingPurseCr: number; // 50 vs 90
  minSquad: number; // 5 vs 11
  maxSquad: number; // 7 vs 18
  totalPlayers: number; // 100 vs 200
  playingSquadCount: number; // 5 vs 11
  overseasRuleDesc: string;
  lineupRules: {
    maxOverseas: number;
    maxSquadOverseas: number;
    minBatsmen: number;
    minWicketKeepers: number;
    minAllRounders: number;
    minBowlers: number;
  };
}

export const BLITZ_FORMAT_CONFIG: AuctionFormatConfig = {
  id: 'Blitz',
  name: 'Blitz',
  badge: '7 PLAYERS • ₹50 CR • 5-PLAYER PLAYING 5',
  description: 'Fast-paced 7-player squad (min 5) with ₹50 Cr purse from 100 curated players (60 IND / 40 OS). Playing 5 requires Min 1 Batter, 1 WK, 1 All-Rounder, 1 Bowler (Max 3 Squad OS / Max 2 Playing 5 OS)!',
  startingPurseLakhs: 5000,
  startingPurseCr: 50,
  minSquad: 5,
  maxSquad: 7,
  totalPlayers: 100,
  playingSquadCount: 5,
  overseasRuleDesc: 'Max 3 Overseas in Squad · Max 2 in Playing 5',
  lineupRules: {
    maxOverseas: 2,
    maxSquadOverseas: 3,
    minBatsmen: 1,
    minWicketKeepers: 1,
    minAllRounders: 1,
    minBowlers: 1,
  }
};

export const MEGA_FORMAT_CONFIG: AuctionFormatConfig = {
  id: 'Mega',
  name: 'Mega',
  badge: '18 PLAYERS • ₹90 CR • 11-PLAYER PLAYING XI',
  description: 'Full 18-player squad (min 11 or Eliminated) with ₹90 Cr budget from 200 players. Squad & Playing XI require Min 3 Batters, 1 WK, 2 All-Rounders, 2 Bowlers (Max 6 Squad OS / Max 4 XI OS)!',
  startingPurseLakhs: 9000,
  startingPurseCr: 90,
  minSquad: 11,
  maxSquad: 18,
  totalPlayers: 200,
  playingSquadCount: 11,
  overseasRuleDesc: 'Max 6 Overseas in Squad · Max 4 in Playing XI',
  lineupRules: {
    maxOverseas: 4,
    maxSquadOverseas: 6,
    minBatsmen: 3,
    minWicketKeepers: 1,
    minAllRounders: 2,
    minBowlers: 2,
  }
};

export const AUCTION_FORMAT_CONFIGS: Record<string, AuctionFormatConfig> = {
  Blitz: BLITZ_FORMAT_CONFIG,
  Mega: MEGA_FORMAT_CONFIG,
  MINI_7: BLITZ_FORMAT_CONFIG,
  MEGA_18: MEGA_FORMAT_CONFIG,
};

export function normalizeGameMode(format?: string | null): GameMode {
  if (!format) return 'Mega';
  if (format === 'Blitz' || format === 'MINI_7') return 'Blitz';
  return 'Mega';
}

export function getFormatConfig(format?: string | null): AuctionFormatConfig {
  const mode = normalizeGameMode(format);
  return AUCTION_FORMAT_CONFIGS[mode];
}

export const AUCTION_CONFIG = {
  STARTING_PURSE_LAKHS: 9000, // ₹90.00 Cr default (Mega Auction)
  MIN_SQUAD: 11,
  MAX_SQUAD: 18,
  TOTAL_PLAYERS: 200,
  INDIAN_COUNT: 118,
  OVERSEAS_COUNT: 82,
  TIMERS: {
    REVEAL_SECONDS: 3,
    BIDDING_SECONDS: 12,
    LATE_BID_EXTENSION_SECONDS: 4,
    SOLD_TRANSITION_SECONDS: 4,
    UNSOLD_TRANSITION_SECONDS: 3,
  },
  RESULT_WEIGHTS: {
    OVERALL_QUALITY: 0.50,
    SQUAD_BALANCE: 0.20,
    VALUE_EFFICIENCY: 0.15,
    STAR_IMPACT: 0.10,
    REMAINING_PURSE: 0.05,
  },
};

/**
 * Converts lakhs integer (e.g. 750) to formatted crore text: "₹7.50 Cr"
 */
export function formatCurrencyCr(lakhs: number): string {
  const crores = lakhs / 100;
  return `₹${crores.toFixed(2)} Cr`;
}

/**
 * Converts crores (number) to lakhs integer
 */
export function croresToLakhs(crores: number): number {
  return Math.round(crores * 100);
}

/**
 * Given the current bid in lakhs, returns the required next minimum bid in lakhs
 * using official IPL auction increments:
 * Under ₹1 Cr (<100L): +₹5L (5 lakhs)
 * ₹1 Cr – ₹2 Cr (100L–199L): +₹10L (10 lakhs)
 * Above ₹2 Cr (>=200L): +₹25L (25 lakhs)
 */
export function getNextRequiredBidLakhs(currentBidLakhs: number, basePriceLakhs: number): number {
  if (currentBidLakhs === 0) {
    return basePriceLakhs;
  }
  let increment = 5;
  if (currentBidLakhs >= 200) {
    increment = 25;
  } else if (currentBidLakhs >= 100) {
    increment = 10;
  }
  return currentBidLakhs + increment;
}

/**
 * Returns available bid options for a team given their remaining purse and current bid:
 * [0]: Primary automatic IPL increment
 * [1]: +₹50L Power Raise (when affordable and strictly above minNext)
 * [2]: +₹1 Cr Power Raise (when affordable and strictly above minNext)
 */
export function getAvailableBidOptions(currentBidLakhs: number, basePriceLakhs: number, remainingPurseLakhs: number): number[] {
  const minNext = getNextRequiredBidLakhs(currentBidLakhs, basePriceLakhs);
  if (minNext > remainingPurseLakhs) {
    return [];
  }
  const options: number[] = [minNext];
  const anchor = currentBidLakhs > 0 ? currentBidLakhs : basePriceLakhs;

  const jump50 = anchor + 50;
  const jump100 = anchor + 100;

  if (jump50 > minNext && jump50 <= remainingPurseLakhs && !options.includes(jump50)) {
    options.push(jump50);
  }
  if (jump100 > minNext && jump100 <= remainingPurseLakhs && !options.includes(jump100)) {
    options.push(jump100);
  }
  return options;
}
