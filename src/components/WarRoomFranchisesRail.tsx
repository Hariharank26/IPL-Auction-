import React from 'react';
import { motion } from 'motion/react';
import { RoomTeam, TeamId, GameMode } from '../types/auction';
import { getFormatConfig } from '../data/config';
import { getTeamSpotlightColor } from '../data/rtm';

interface WarRoomFranchisesRailProps {
  teams: Record<TeamId, RoomTeam>;
  highestBidderTeamId: TeamId | null;
  myTeamId?: TeamId;
  passedTeamIds?: TeamId[];
  gameMode: GameMode;
}

export const WarRoomFranchisesRail: React.FC<WarRoomFranchisesRailProps> = ({
  teams,
  highestBidderTeamId,
  myTeamId,
  passedTeamIds = [],
  gameMode,
}) => {
  const formatConfig = getFormatConfig(gameMode);
  const maxSquad = formatConfig.maxSquad;
  const maxOverseas = formatConfig.lineupRules.maxSquadOverseas;
  const passedSet = new Set(passedTeamIds);

  // Keep user's team or original order consistent
  const teamList = Object.values(teams) as RoomTeam[];

  return (
    <aside className="war-room-card rounded-xl flex flex-col min-h-0 h-full overflow-hidden">
      <div className="war-room-grain absolute inset-0 z-0" aria-hidden="true" />

      {/* Header */}
      <div className="relative z-10 px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <span className="font-display text-sm font-bold uppercase tracking-wider text-white/90">
          Franchises ({teamList.length})
        </span>
        <span className="text-[11px] font-body text-white/45 tabular-nums">
          Cap ₹{formatConfig.startingPurseCr} Cr
        </span>
      </div>

      {/* Vertical List of Franchises */}
      <div className="relative z-10 flex-1 overflow-y-auto p-2 space-y-1.5 no-scrollbar">
        {teamList.map((team) => {
          const isLeading = highestBidderTeamId === team.teamId;
          const isMyTeam = myTeamId === team.teamId;
          const hasSteppedOut = passedSet.has(team.teamId) && !isLeading;
          const isFull = team.squad.length >= maxSquad;
          const overseasCount = team.squad.filter((p) => !p.isIndian).length;
          const tintColor = getTeamSpotlightColor(team.teamId);

          return (
            <div
              key={team.teamId}
              className={`relative rounded-lg p-2 border transition-colors ${
                hasSteppedOut ? 'opacity-50' : 'opacity-100'
              } ${
                isMyTeam
                  ? 'bg-white/[0.04] border-white/[0.16]'
                  : 'bg-[#0B0E14]/65 border-white/[0.06]'
              }`}
            >
              {/* Gliding Framer Motion Highlight for Active Highest Bidder */}
              {isLeading && (
                <motion.div
                  layoutId="active-bidder-ring"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg pointer-events-none"
                  style={{
                    border: `1.5px solid ${tintColor}`,
                    boxShadow: `0 0 18px ${tintColor}33, inset 0 0 12px ${tintColor}1A`,
                  }}
                />
              )}

              <div className="relative z-10 flex items-center gap-2.5">
                {/* Franchise Crest Badge */}
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-extrabold text-sm text-white shrink-0 border border-white/15"
                  style={{ backgroundColor: team.teamConfig.primaryColor }}
                >
                  {team.teamConfig.abbr}
                </div>

                {/* Main Franchise Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display font-bold text-sm uppercase tracking-wide text-white truncate">
                        {team.teamConfig.shortName}
                      </span>
                      {isMyTeam && (
                        <span className="text-[10px] font-body font-bold text-[#F59E0B] uppercase tracking-wider shrink-0">
                          · YOU
                        </span>
                      )}
                    </div>

                    {/* Purse in Turf Green */}
                    <span className="font-display font-bold text-base text-[#10B981] tabular-nums shrink-0 leading-none">
                      ₹{(team.remainingPurse / 100).toFixed(2)} Cr
                    </span>
                  </div>

                  {/* Secondary Data Row with Typographic Separators (Zero-Pill Discipline) */}
                  <div className="flex items-center justify-between mt-1 text-[11px] font-body text-white/55 tabular-nums">
                    <div className="flex items-center gap-1.5 truncate">
                      <span>
                        Squad <strong className="text-white/85 font-semibold">{team.squad.length}/{maxSquad}</strong>
                      </span>
                      <span className="text-white/25">·</span>
                      <span>
                        OS <strong className="text-white/85 font-semibold">{overseasCount}/{maxOverseas}</strong>
                      </span>
                      <span className="text-white/25">·</span>
                      <span>
                        RTM <strong className="text-white/85 font-semibold">{team.rtmRemaining ?? 0}</strong>
                      </span>
                    </div>

                    {isLeading ? (
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider shrink-0"
                        style={{ color: tintColor }}
                      >
                        HELD
                      </span>
                    ) : hasSteppedOut ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40 shrink-0">
                        OUT
                      </span>
                    ) : isFull ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#10B981]/80 shrink-0">
                        FULL
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
