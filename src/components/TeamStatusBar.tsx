import React from 'react';
import { RoomTeam, TeamId, GameMode } from '../types/auction';
import { ALL_TEAM_IDS } from '../data/teams';
import { getFormatConfig } from '../data/config';
import { Cpu, User, AlertTriangle, AlertCircle, ShieldCheck } from 'lucide-react';

interface TeamStatusBarProps {
  teams: Record<TeamId, RoomTeam>;
  highestBidderTeamId: TeamId | null;
  myTeamId?: TeamId;
  gameMode?: GameMode;
}

export const TeamStatusBar: React.FC<TeamStatusBarProps> = ({
  teams,
  highestBidderTeamId,
  myTeamId,
  gameMode = 'Blitz'
}) => {
  const config = getFormatConfig(gameMode);
  const minSquad = config.minSquad;
  const maxSquad = config.maxSquad;

  return (
    <footer className="h-14 sm:h-16 bg-[#0b0c12]/80 backdrop-blur-2xl px-3 sm:px-4 flex items-center gap-2.5 overflow-x-auto no-scrollbar border-t border-white/[0.08] select-none shadow-[0_-8px_30px_rgba(0,0,0,0.5)] shrink-0">
      {ALL_TEAM_IDS.map((tId, index) => {
        const team = teams[tId];
        if (!team) return null;

        const isLeading = highestBidderTeamId === tId;
        const isMyTeam = myTeamId === tId;
        const isBot = team.controllerType === 'BOT';
        const squadSize = team.squad.length;
        const isQualified = squadSize >= minSquad;

        // Purse Health Warning logic
        const neededForMin = Math.max(0, minSquad - squadSize);
        const minRequiredLakhs = neededForMin * 50; // base price 50L
        const avgRemainingPerSlot = neededForMin > 0 ? team.remainingPurse / neededForMin : 1000;

        let purseHealth: 'HEALTHY' | 'TIGHT' | 'CRITICAL' = 'HEALTHY';
        if (neededForMin > 0) {
          if (team.remainingPurse < minRequiredLakhs) {
            purseHealth = 'CRITICAL';
          } else if (avgRemainingPerSlot < 100) {
            purseHealth = 'TIGHT';
          }
        }

        return (
          <div
            key={tId}
            className={`min-w-[150px] sm:min-w-[165px] px-3 py-1.5 rounded-2xl border flex items-center gap-2.5 flex-1 transition-all relative overflow-hidden group shadow-sm apple-press ${
              isLeading
                ? 'bg-[#FF9F0A]/10 border-[#FF9F0A]/40 shadow-[0_0_20px_rgba(255,159,10,0.15)] scale-[1.02] z-10'
                : isMyTeam
                ? 'bg-[#0077ED]/10 border-[#0077ED]/35'
                : 'bg-white/[0.04] border-white/[0.07] hover:bg-white/[0.07]'
            }`}
          >
            {/* Table Number & Raised Paddle Badge */}
            <div className="relative shrink-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white shadow-sm relative border border-white/20 font-display"
                style={{ backgroundColor: team.teamConfig.primaryColor }}
              >
                {team.teamConfig.abbr}
              </div>

              {/* Raised Franchise Bidding Paddle when Leading */}
              {isLeading && (
                <div 
                  className="absolute -top-2.5 -right-2 bg-[#FF9F0A] text-black text-[8px] font-bold font-mono px-1.5 py-0.2 rounded-full shadow border border-white flex items-center gap-0.5 animate-paddle-raise"
                  title="Franchise Paddle Currently Raised!"
                >
                  <span>BID</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              {/* Table Header: Table # + Short Name */}
              <div className="flex justify-between items-center mb-0.5 gap-1">
                <span
                  className={`text-xs font-semibold tracking-tight truncate flex items-center gap-1 font-body ${
                    isLeading ? 'text-[#FF9F0A]' : isMyTeam ? 'text-[#0077ED]' : 'text-white/90'
                  }`}
                >
                  <span className="text-white/40 text-[10px] font-mono">T{index + 1}</span>
                  <span className="truncate">{team.teamConfig.shortName}</span>
                  {isMyTeam && (
                    <span className="text-[8px] bg-[#0077ED]/20 text-[#0077ED] px-1.5 py-0.2 rounded-full font-body font-semibold">YOU</span>
                  )}
                </span>
                
                {/* Squad Slot Visualizer */}
                {maxSquad <= 10 ? (
                  <div className="flex items-center gap-0.5" title={`Squad: ${squadSize}/${maxSquad} filled`}>
                    {Array.from({ length: maxSquad }).map((_, slotIdx) => (
                      <span
                        key={slotIdx}
                        className={`w-1.5 h-1.5 rounded-full transition-all ${
                          slotIdx < squadSize
                            ? 'bg-[#30D158]'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-1" title={`Squad: ${squadSize}/${maxSquad} filled (Min ${minSquad})`}>
                    <div className="w-12 h-1.5 bg-white/15 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${squadSize >= minSquad ? 'bg-[#30D158]' : 'bg-[#0077ED]'}`}
                        style={{ width: `${Math.min(100, (squadSize / maxSquad) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono font-medium text-white/60">{squadSize}/{maxSquad}</span>
                  </div>
                )}
              </div>

              {/* Table Purse & Status Badges */}
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-white truncate font-mono tabular-nums leading-none">
                  ₹{(team.remainingPurse / 100).toFixed(2)} <span className="text-[10px] text-white/50 font-body">Cr</span>
                </div>

                {isQualified && (
                  <span className="text-[8px] bg-[#30D158]/20 border border-[#30D158]/40 text-[#30D158] px-1.5 py-0.2 rounded-full font-semibold uppercase font-body" title={`Qualified (${minSquad}+ Players)`}>
                    ✓ Qual
                  </span>
                )}

                {purseHealth === 'CRITICAL' && (
                  <span className="text-[8px] bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF453A] px-1.5 py-0.2 rounded-full font-bold uppercase animate-pulse flex items-center gap-0.5 font-body" title={`CRITICAL: Needs ${neededForMin} more player(s) with only ₹${(team.remainingPurse/100).toFixed(2)} Cr remaining!`}>
                    <AlertTriangle className="w-2.5 h-2.5 text-[#FF453A]" /> Risk
                  </span>
                )}

                {purseHealth === 'TIGHT' && (
                  <span className="text-[8px] bg-[#FF9F0A]/20 border border-[#FF9F0A]/40 text-[#FF9F0A] px-1.5 py-0.2 rounded-full font-semibold uppercase flex items-center gap-0.5 font-body" title={`Tight Purse: Avg ₹${(avgRemainingPerSlot/100).toFixed(2)} Cr per remaining slot needed`}>
                    <AlertCircle className="w-2.5 h-2.5 text-[#FF9F0A]" /> Tight
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </footer>
  );
};

