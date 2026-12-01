import { AuctionPlayer, PurchasedPlayer, RoomTeam } from '../types/auction';
import { soundManager } from './audio';

export interface Achievement {
  id: string;
  title: string;
  category: 'FINANCIAL' | 'SQUAD' | 'AUCTION' | 'LEGEND';
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: number;
}

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'budget_master',
    title: 'Budget Master',
    category: 'FINANCIAL',
    description: 'Signed a marquee target within 10% of their opening base price.',
    icon: '💰',
    unlocked: false
  },
  {
    id: 'auction_steal',
    title: 'Auction Steal',
    category: 'FINANCIAL',
    description: 'Secured a 4★+ star player for under ₹5.00 Cr.',
    icon: '💎',
    unlocked: false
  },
  {
    id: 'pace_attack',
    title: 'Pace Attack',
    category: 'SQUAD',
    description: 'Constructed a fearsome strike bowling unit with 2+ frontline fast bowlers.',
    icon: '⚡',
    unlocked: false
  },
  {
    id: 'marquee_collector',
    title: 'Marquee Collector',
    category: 'LEGEND',
    description: 'Acquired an iconic Legend-tier player on the auction podium.',
    icon: '👑',
    unlocked: false
  },
  {
    id: 'tactical_balance',
    title: 'Tactical Balance',
    category: 'SQUAD',
    description: 'Successfully filled all 4 core tactical roles (Bat, Bowl, WK, All-Rounder).',
    icon: '🎯',
    unlocked: false
  },
  {
    id: 'bid_war_champion',
    title: 'Bidding War Champion',
    category: 'AUCTION',
    description: 'Emerging victorious in an intense bidding duel lasting 5 or more rounds.',
    icon: '⚔️',
    unlocked: false
  },
  {
    id: 'overseas_power',
    title: 'Overseas Firepower',
    category: 'SQUAD',
    description: 'Recruited 3 or more elite international overseas match-winners.',
    icon: '✈️',
    unlocked: false
  },
  {
    id: 'salary_cap_maestro',
    title: 'Salary Cap Maestro',
    category: 'FINANCIAL',
    description: 'Qualified the full squad while preserving more than ₹15.00 Cr in purse.',
    icon: '🛡️',
    unlocked: false
  }
];

class AchievementManager {
  private achievements: Achievement[] = [...INITIAL_ACHIEVEMENTS];
  private listeners: ((achievement: Achievement) => void)[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = localStorage.getItem('ipl_auction_achievements');
        if (saved) {
          const parsed = JSON.parse(saved);
          this.achievements = this.achievements.map((ach) => {
            const found = parsed.find((p: Achievement) => p.id === ach.id);
            return found ? { ...ach, unlocked: found.unlocked, unlockedAt: found.unlockedAt } : ach;
          });
        }
      }
    } catch (e) {}
  }

  private saveToStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('ipl_auction_achievements', JSON.stringify(this.achievements));
      }
    } catch (e) {}
  }

  public subscribe(listener: (achievement: Achievement) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getAchievements(): Achievement[] {
    return [...this.achievements];
  }

  public unlock(id: string) {
    const ach = this.achievements.find((a) => a.id === id);
    if (ach && !ach.unlocked) {
      ach.unlocked = true;
      ach.unlockedAt = Date.now();
      this.saveToStorage();
      soundManager.playAchievement();
      this.listeners.forEach((l) => l(ach));
    }
  }

  /**
   * Evaluate conditions on auction won event
   */
  public evaluatePurchase(
    player: AuctionPlayer,
    soldPriceLakhs: number,
    myTeam: RoomTeam,
    bidCount: number
  ) {
    // 1. Budget Master: won within 10% of base price
    if (soldPriceLakhs <= player.basePrice * 1.1) {
      this.unlock('budget_master');
    }

    // 2. Auction Steal: 4★+ star player under 5 Cr (500L)
    if (player.starRating >= 4 && soldPriceLakhs < 500) {
      this.unlock('auction_steal');
    }

    // 3. Marquee Collector: Legend player
    if (player.playerType === 'LEGEND') {
      this.unlock('marquee_collector');
    }

    // 4. Bidding War Champion: won with 5+ bids
    if (bidCount >= 5) {
      this.unlock('bid_war_champion');
    }

    const updatedSquad = myTeam.squad;

    // 5. Pace attack: 2+ fast bowlers
    const pacers = updatedSquad.filter((p) => p.role === 'FAST_BOWLER');
    if (pacers.length >= 2) {
      this.unlock('pace_attack');
    }

    // 6. Tactical Balance: all 4 key roles
    const hasBat = updatedSquad.some((p) => p.role === 'BATSMAN');
    const hasBowl = updatedSquad.some((p) => p.role === 'FAST_BOWLER' || p.role === 'SPIN_BOWLER');
    const hasWK = updatedSquad.some((p) => p.role === 'WICKETKEEPER');
    const hasAR = updatedSquad.some((p) => p.role === 'ALL_ROUNDER');
    if (hasBat && hasBowl && hasWK && hasAR) {
      this.unlock('tactical_balance');
    }

    // 7. Overseas Firepower: 3+ overseas
    const overseasCount = updatedSquad.filter((p) => !p.isIndian).length;
    if (overseasCount >= 3) {
      this.unlock('overseas_power');
    }

    // 8. Salary Cap Maestro: squad has at least 5 players with > 15 Cr purse left
    if (updatedSquad.length >= 5 && myTeam.remainingPurse >= 1500) {
      this.unlock('salary_cap_maestro');
    }
  }
}

export const achievementManager = new AchievementManager();
