import React from 'react';
import { X, ShieldAlert, DollarSign, Users, Trophy, Cpu } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xl animate-in fade-in duration-200">
      <div className="bg-[#12141c]/90 border border-white/[0.12] rounded-3xl w-full max-w-2xl overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.85)] flex flex-col max-h-[90vh] backdrop-blur-3xl">
        <div className="flex items-center justify-between p-5 sm:p-6 bg-white/[0.03] border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FF453A]/15 border border-[#FF453A]/30 text-[#FF453A] flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white font-display">
                Official IPL Auction Rules
              </h2>
              <p className="text-xs text-white/50 font-body">
                No Purse Protection • Strict Elimination
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/60 hover:text-white transition flex items-center justify-center apple-press cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm text-white/80 font-body no-scrollbar">
          <div className="bg-white/[0.04] border border-white/[0.08] p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#0077ED] flex items-center gap-2 font-display text-sm">
              <Users className="w-4 h-4" /> 1. 10 IPL Franchises & Purse
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Compete across all <strong className="text-white font-semibold">10 IPL Franchises</strong> (MI, SRH, RCB, CSK, GT, KKR, LSG, DC, RR, PBKS). Each franchise starts with <strong className="text-[#FFD60A] font-mono tabular-nums">₹90.00 Cr</strong> in Mega Mode or <strong className="text-[#FFD60A] font-mono tabular-nums">₹50.00 Cr</strong> in Blitz Mode.
            </p>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.08] p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#0077ED] flex items-center gap-2 font-display text-sm">
              <Trophy className="w-4 h-4" /> 2. Player Pools & Roles (Mega 200 vs Blitz 100)
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              <strong className="text-white font-semibold">Mega Mode (200 Players):</strong> <strong className="text-[#30D158]">118 Indian</strong> + <strong className="text-[#BF5AF2]">82 Overseas</strong> across 53 Batters, 28 Wicketkeepers, 50 All-Rounders, 25 Spinners, and 44 Pacers.
            </p>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              <strong className="text-white font-semibold">Blitz Mode (100 Players):</strong> <strong className="text-[#30D158]">60 Indian</strong> + <strong className="text-[#BF5AF2]">40 Overseas</strong> across 26 Batters, 14 Wicketkeepers, 25 All-Rounders, 13 Spinners, and 22 Pacers.
            </p>
          </div>

          <div className="bg-[#FF453A]/10 border border-[#FF453A]/25 p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#FF453A] flex items-center gap-2 font-display text-sm">
              <ShieldAlert className="w-4 h-4" /> 3. Squad Limits, Role Minimums & Overseas Caps
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Build <strong className="text-white font-semibold">11 to 18 players</strong> in Mega (or <strong className="text-white font-semibold">5 to 7</strong> in Blitz). Finishing below the minimum squad size results in <strong className="text-[#FF453A] font-semibold underline">immediate ELIMINATION</strong>.
            </p>
            <p className="text-xs text-white/75 leading-relaxed">
              <strong className="text-white">Mega (Playing XI):</strong> Min <strong className="text-[#30D158]">3 Batters, 1 WK, 2 All-Rounders, 2 Bowlers</strong> · Max <strong className="text-[#BF5AF2]">6 Squad OS</strong> & Max <strong className="text-white">4 XI OS</strong>.
            </p>
            <p className="text-xs text-white/75 leading-relaxed">
              <strong className="text-white">Blitz (Playing 5):</strong> Min <strong className="text-[#30D158]">1 Batter, 1 WK, 1 All-Rounder, 1 Bowler</strong> · Max <strong className="text-[#BF5AF2]">3 Squad OS</strong> & Max <strong className="text-white">2 Playing 5 OS</strong>.
            </p>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.08] p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#0077ED] flex items-center gap-2 font-display text-sm">
              <Cpu className="w-4 h-4" /> 4. Adaptive AI Bot Managers
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              In Single Player or unfilled Multiplayer rooms, rival teams are controlled by <strong className="text-white font-semibold">AI Bots</strong> with distinct personalities (<strong className="text-[#FF9F0A]">Aggressive, Star Collector, Youth Scout, Value Hunter, Balanced</strong>) that enforce squad role and overseas limits.
            </p>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.08] p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#0077ED] flex items-center gap-2 font-display text-sm">
              <DollarSign className="w-4 h-4" /> 5. Live Bidding, RTM & Timer
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Each lot runs on a live countdown with official IPL bid increments (+₹5L, +₹10L, +₹20L/25L). Late bids inside the final 3 seconds extend the clock, and franchises can trigger Right To Match (RTM) cards where eligible.
            </p>
          </div>

          <div className="bg-[#FF9F0A]/10 border border-[#FF9F0A]/25 p-4 rounded-2xl space-y-1.5 backdrop-blur-xl">
            <h3 className="font-semibold text-[#FF9F0A] flex items-center gap-2 font-display text-sm">
              <Trophy className="w-4 h-4" /> 6. Sealed Overall Points & Winner Calculation
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              During live bidding, every player's <strong className="text-white font-semibold">Overall Points remain sealed 🔒</strong> — scout using their BAT/BOWL/FIELD ratings and T20 stats! At auction end, <strong className="text-[#FF9F0A] font-semibold">all points are revealed</strong> while selecting your <strong className="text-white font-semibold">Playing XI (Mega)</strong> or <strong className="text-white font-semibold">Playing 5 (Blitz)</strong> manually or via Auto-Pick. The qualified team with the <strong className="text-[#30D158] font-semibold">highest combined Playing XI points</strong> wins!
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white/[0.02] border-t border-white/[0.08] flex justify-end">
          <button
            onClick={onClose}
            className="apple-btn-system-blue text-sm px-6 py-2.5 cursor-pointer apple-press"
          >
            Got It, Let's Bid
          </button>
        </div>
      </div>
    </div>
  );
};
