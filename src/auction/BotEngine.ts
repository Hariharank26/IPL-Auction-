import {
  AuctionPlayer,
  BotPersonality,
  RoomTeam,
  TeamId,
  AuctionSessionFormat
} from '../types/auction';
import { AUCTION_CONFIG, AUCTION_FORMAT_CONFIGS, getFormatConfig, getNextRequiredBidLakhs } from '../data/config';

export interface BotDecision {
  action: 'BID' | 'PASS';
  maxWillingBidLakhs: number;
  delayMs: number;
}

export class BotEngine {
  /**
   * Calculates the maximum valuation (in Lakhs) a bot team is willing to pay for the player,
   * taking into account format (7-player ₹50 Cr vs 18-player ₹120 Cr), personality,
   * remaining purse, squad composition, and risk.
   */
  public static calculateMaxValuation(
    botTeam: RoomTeam,
    player: AuctionPlayer,
    remainingPlayersInPool: number,
    format: AuctionSessionFormat = 'Mega'
  ): number {
    const formatConfig = getFormatConfig(format);
    const isMega = formatConfig.id === 'Mega';
    const maxSquad = formatConfig.maxSquad;
    const personality: BotPersonality = botTeam.botPersonality || 'BALANCED';
    const currentSquadSize = botTeam.squad.length;
    const remainingPurse = botTeam.remainingPurse;

    // If squad is already full, cannot bid
    if (currentSquadSize >= maxSquad) {
      return 0;
    }

    // Squad overseas limit:
    // In 18-player Mega mode: max 6 overseas allowed in total squad
    // In 7-player Blitz mode: max 3 overseas allowed in squad
    const maxOverseasInSquad = formatConfig.lineupRules.maxSquadOverseas;
    const currentOverseasCount = botTeam.squad.filter(p => !p.isIndian).length;
    if (!player.isIndian && currentOverseasCount >= maxOverseasInSquad) {
      return 0;
    }

    // Role composition tracking
    const batsCount = botTeam.squad.filter(p => p.role === 'BATSMAN').length;
    const wkCount = botTeam.squad.filter(p => p.role === 'WICKETKEEPER').length;
    const arCount = botTeam.squad.filter(p => p.role === 'ALL_ROUNDER').length;
    const bowlCount = botTeam.squad.filter(p => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER').length;

    const missingBats = Math.max(0, formatConfig.lineupRules.minBatsmen - batsCount);
    const missingWks = Math.max(0, formatConfig.lineupRules.minWicketKeepers - wkCount);
    const missingArs = Math.max(0, formatConfig.lineupRules.minAllRounders - arCount);
    const missingBowls = Math.max(0, formatConfig.lineupRules.minBowlers - bowlCount);
    const totalMissingRoles = missingBats + missingWks + missingArs + missingBowls;
    const slotsLeft = maxSquad - currentSquadSize;

    const isNeededRole =
      (player.role === 'BATSMAN' && missingBats > 0) ||
      (player.role === 'WICKETKEEPER' && missingWks > 0) ||
      (player.role === 'ALL_ROUNDER' && missingArs > 0) ||
      ((player.role === 'FAST_BOWLER' || player.role === 'SPIN_BOWLER') && missingBowls > 0);

    // Prevent bots from locking themselves out of required role minimums near end of squad
    if (slotsLeft <= totalMissingRoles && !isNeededRole) {
      return 0;
    }

    // Base market valuation scaled:
    // For 18-player Mega (₹90 Cr purse):
    // 95+ -> ~1200-1700 Lakhs (₹12.0 - ₹17.0 Cr)
    // 90-94 -> ~850-1250 Lakhs (₹8.5 - ₹12.5 Cr)
    // 85-89 -> ~500-850 Lakhs (₹5.0 - ₹8.5 Cr)
    // 80-84 -> ~260-480 Lakhs (₹2.6 - ₹4.8 Cr)
    // <80 -> base price to ~250 Lakhs
    let baseValuation = 0;
    if (isMega) {
      if (player.overallRating >= 95) {
        baseValuation = 1200 + (player.overallRating - 95) * 125;
      } else if (player.overallRating >= 90) {
        baseValuation = 850 + (player.overallRating - 90) * 75;
      } else if (player.overallRating >= 85) {
        baseValuation = 500 + (player.overallRating - 85) * 70;
      } else if (player.overallRating >= 80) {
        baseValuation = 260 + (player.overallRating - 80) * 45;
      } else {
        baseValuation = Math.max(player.basePrice, 110 + (player.overallRating - 70) * 16);
      }
    } else {
      if (player.overallRating >= 95) {
        baseValuation = 850 + (player.overallRating - 95) * 60;
      } else if (player.overallRating >= 90) {
        baseValuation = 600 + (player.overallRating - 90) * 50;
      } else if (player.overallRating >= 85) {
        baseValuation = 360 + (player.overallRating - 85) * 40;
      } else if (player.overallRating >= 80) {
        baseValuation = 180 + (player.overallRating - 80) * 35;
      } else {
        baseValuation = Math.max(player.basePrice, 100 + (player.overallRating - 70) * 12);
      }
    }

    let marketValuation = baseValuation + (player.starRating * (isMega ? 35 : 25));
    marketValuation = Math.max(marketValuation, player.basePrice * 1.10);

    // Role scarcity/need bonus
    const exactRoleCount =
      player.role === 'FAST_BOWLER' || player.role === 'SPIN_BOWLER'
        ? bowlCount
        : botTeam.squad.filter(p => p.role === player.role).length;

    let roleMultiplier = 1.0;
    if (isNeededRole) {
      roleMultiplier = 1.18;
    } else if (exactRoleCount === 0) {
      roleMultiplier = 1.12;
    } else if (isMega ? exactRoleCount <= 3 : exactRoleCount === 1) {
      roleMultiplier = 0.95;
    } else if (isMega ? exactRoleCount >= 5 : exactRoleCount >= 2) {
      roleMultiplier = 0.65;
    }

    // Personality specific modifiers
    let personalityMultiplier = 1.0;
    switch (personality) {
      case 'AGGRESSIVE':
        personalityMultiplier = 1.15;
        if (player.starRating >= 4 || player.overallRating >= 90) {
          personalityMultiplier = 1.20;
        }
        break;
      case 'STAR_COLLECTOR':
        if (player.playerType === 'LEGEND' || player.starRating === 5) {
          personalityMultiplier = 1.20;
        } else if (player.starRating >= 4) {
          personalityMultiplier = 1.10;
        } else {
          personalityMultiplier = 0.85;
        }
        break;
      case 'YOUTH_SCOUT':
        if (player.playerType === 'YOUNGSTER') {
          personalityMultiplier = 1.20;
        } else if (player.playerType === 'CURRENT' && player.overallRating >= 88) {
          personalityMultiplier = 1.05;
        } else {
          personalityMultiplier = 0.85;
        }
        break;
      case 'VALUE_HUNTER':
        personalityMultiplier = 0.85;
        break;
      case 'BALANCED':
      default:
        personalityMultiplier = 1.0;
        break;
    }

    let finalValuation = marketValuation * roleMultiplier * personalityMultiplier;

    // Add controlled randomness (+/- 8%)
    const randVariance = 0.92 + Math.random() * 0.16;
    finalValuation = finalValuation * randVariance;

    // Smart budget constraint check:
    const reservePerSlot = isMega ? 75 : 250;
    const slotsRemainingToMax = Math.max(1, maxSquad - currentSquadSize);
    const reservedForOtherSlots = (slotsRemainingToMax - 1) * reservePerSlot;
    const maxSpendAfterReserve = Math.max(player.basePrice, remainingPurse - reservedForOtherSlots);

    // Max purse share per purchase
    let maxPurseSharePct = isMega ? 0.22 : 0.26;
    if (currentSquadSize >= 2) {
      maxPurseSharePct = isMega ? 0.28 : 0.32;
    }
    const maxPurseShareSpend = Math.floor(remainingPurse * maxPurseSharePct);

    // Absolute rating ceiling (scaled for ₹90 Cr Mega purse)
    let ratingCeiling = isMega ? 450 : 300;
    if (player.overallRating >= 95) {
      ratingCeiling = isMega ? 1850 : 1150;
    } else if (player.overallRating >= 90) {
      ratingCeiling = isMega ? 1350 : 850;
    } else if (player.overallRating >= 85) {
      ratingCeiling = isMega ? 900 : 550;
    } else if (player.overallRating >= 80) {
      ratingCeiling = isMega ? 550 : 350;
    } else {
      ratingCeiling = Math.max(player.basePrice * 1.5, isMega ? 350 : 200);
    }

    const absoluteMaxSpend = Math.min(ratingCeiling, maxPurseShareSpend, maxSpendAfterReserve);
    const ceiling = Math.min(finalValuation, Math.max(player.basePrice, absoluteMaxSpend));

    return Math.floor(ceiling);
  }

  /**
   * Decides whether a bot team will bid on the current player at the current bid price.
   */
  public static evaluateBidDecision(
    botTeam: RoomTeam,
    player: AuctionPlayer,
    currentBid: number,
    highestBidderTeamId: TeamId | null,
    remainingPlayersInPool: number,
    format: AuctionSessionFormat = 'Mega'
  ): BotDecision {
    const formatConfig = getFormatConfig(format);
    const maxSquad = formatConfig.maxSquad;
    const minSquad = formatConfig.minSquad;
    const isMega = formatConfig.id === 'Mega';

    // Never bid against ourselves
    if (highestBidderTeamId === botTeam.teamId) {
      return { action: 'PASS', maxWillingBidLakhs: 0, delayMs: 0 };
    }

    // Cannot bid if squad full
    if (botTeam.squad.length >= maxSquad) {
      return { action: 'PASS', maxWillingBidLakhs: 0, delayMs: 0 };
    }

    // Squad overseas limit check:
    const maxOverseasInSquad = formatConfig.lineupRules.maxSquadOverseas;
    const currentOverseas = botTeam.squad.filter(p => !p.isIndian).length;
    if (!player.isIndian && currentOverseas >= maxOverseasInSquad) {
      return { action: 'PASS', maxWillingBidLakhs: 0, delayMs: 0 };
    }

    const nextRequiredBid = getNextRequiredBidLakhs(currentBid, player.basePrice);

    // Ensure bidding leaves enough reserve purse for minimum required squad slots
    const minSlotsRemaining = Math.max(1, minSquad - botTeam.squad.length);
    const reservePerMinSlot = isMega ? 60 : 150;
    const requiredReserveForOtherMinSlots = (minSlotsRemaining - 1) * reservePerMinSlot;
    if (nextRequiredBid > botTeam.remainingPurse - requiredReserveForOtherMinSlots) {
      return { action: 'PASS', maxWillingBidLakhs: 0, delayMs: 0 };
    }

    // Cannot bid if cannot afford
    if (nextRequiredBid > botTeam.remainingPurse) {
      return { action: 'PASS', maxWillingBidLakhs: 0, delayMs: 0 };
    }

    const maxValuation = this.calculateMaxValuation(botTeam, player, remainingPlayersInPool, format);

    if (nextRequiredBid <= maxValuation) {
      // Calculate realistic delay (600ms to 1900ms)
      const baseDelay = 600 + Math.floor(Math.random() * 1300);
      return {
        action: 'BID',
        maxWillingBidLakhs: maxValuation,
        delayMs: baseDelay
      };
    }

    return { action: 'PASS', maxWillingBidLakhs: maxValuation, delayMs: 0 };
  }
}
