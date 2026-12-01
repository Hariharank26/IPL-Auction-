import React, { useState } from 'react';
import { PlayerData, AuctionPlayer } from '../types/auction';
import { getPlayerStats } from '../data/playerStats';
import { Target, Zap, Activity, TrendingUp } from 'lucide-react';

interface PlayerStatsTerminalCardProps {
  player: PlayerData | AuctionPlayer;
  defaultExpanded?: boolean;
  className?: string;
}

export const PlayerStatsTerminalCard: React.FC<PlayerStatsTerminalCardProps> = ({
  player,
  defaultExpanded = false,
  className = ''
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const stats = getPlayerStats(player);

  const isBatter = player.role === 'BATSMAN' || player.role === 'WICKETKEEPER';
  const isBowler = player.role === 'FAST_BOWLER' || player.role === 'SPIN_BOWLER';

  return (
    <div
      className={`uiverse-stats-card ${isExpanded ? 'expanded' : ''} ${className}`}
      onClick={() => setIsExpanded((prev) => !prev)}
      title="Hover or tap to toggle full T20 career telemetry"
    >
      {/* 1. Terminal Window Header: Traffic light dots & match count */}
      <div className="flex items-center justify-between">
        <div className="align">
          <span className="red" />
          <span className="yellow" />
          <span className="green" />
        </div>
        <div className="flex items-center gap-1.5 font-body">
          <span className="text-[10px] font-medium text-white/80 bg-white/10 px-2 py-0.5 rounded-full border border-white/10 font-mono tabular-nums">
            {stats.matches} Matches
          </span>
          <span className="text-[10px] font-semibold text-[#0A84FF] uppercase tracking-wider hidden sm:inline">
            T20 Career
          </span>
        </div>
      </div>

      {/* 2. Apple Style Widget Heading */}
      <h1>
        {isExpanded ? 'Career Telemetry' : 'Tap for Career Stats'}
      </h1>

      {/* 3. Teaser Preview (Visible before hover / expand) */}
      <p className="uiverse-stats-teaser text-center font-body text-xs text-white/60 truncate">
        {isBatter && (
          <span>Avg: <strong className="text-white font-mono tabular-nums">{stats.battingAvg ?? 'N/A'}</strong> • SR: <strong className="text-[#30D158] font-mono tabular-nums">{stats.strikeRate ?? 'N/A'}</strong></span>
        )}
        {isBowler && (
          <span>Econ: <strong className="text-[#0A84FF] font-mono tabular-nums">{stats.bowlingEconomy ?? 'N/A'}</strong> • Wkts: <strong className="text-[#FF453A] font-mono tabular-nums">{stats.wickets ?? 'N/A'}</strong></span>
        )}
        {!isBatter && !isBowler && (
          <span>Avg: <strong className="text-white font-mono tabular-nums">{stats.battingAvg ?? 'N/A'}</strong> • Econ: <strong className="text-[#0A84FF] font-mono tabular-nums">{stats.bowlingEconomy ?? 'N/A'}</strong></span>
        )}
      </p>

      {/* 4. Expanded Full Career Telemetry Metrics */}
      <div className="uiverse-stats-content-expanded pt-1.5 space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          {isBatter && (
            <>
              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold flex items-center gap-1">
                  <Target className="w-2.5 h-2.5 text-[#FF9F0A]" /> Batting Avg
                </p>
                <p className="text-sm font-bold text-white font-mono tabular-nums">
                  {stats.battingAvg ? `${stats.battingAvg}` : 'N/A'}
                </p>
              </div>

              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5 text-[#30D158]" /> Strike Rate
                </p>
                <p className="text-sm font-bold text-[#30D158] font-mono tabular-nums">
                  {stats.strikeRate ? `${stats.strikeRate}` : 'N/A'}
                </p>
              </div>

              {stats.runs && (
                <div className="col-span-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-2.5 py-1 flex items-center justify-between text-xs">
                  <span className="text-white/45 font-body font-semibold uppercase text-[9px]">Career Runs</span>
                  <span className="font-semibold text-white font-mono tabular-nums">
                    {stats.runs} {stats.highestScore ? `(High: ${stats.highestScore})` : ''}
                  </span>
                </div>
              )}

              {(stats.fifties !== undefined || stats.hundreds !== undefined) && (
                <div className="col-span-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-2.5 py-1 flex items-center justify-between text-xs">
                  <span className="text-white/45 font-body font-semibold uppercase text-[9px]">50s / 100s</span>
                  <span className="font-semibold text-[#FFD60A] font-mono tabular-nums">
                    {stats.fifties ?? 0} fifties • {stats.hundreds ?? 0} centuries
                  </span>
                </div>
              )}
            </>
          )}

          {isBowler && (
            <>
              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold flex items-center gap-1">
                  <Activity className="w-2.5 h-2.5 text-[#0A84FF]" /> Economy
                </p>
                <p className="text-sm font-bold text-[#0A84FF] font-mono tabular-nums">
                  {stats.bowlingEconomy ? `${stats.bowlingEconomy}` : 'N/A'}
                </p>
              </div>

              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold flex items-center gap-1">
                  <Target className="w-2.5 h-2.5 text-[#FF453A]" /> Wickets
                </p>
                <p className="text-sm font-bold text-[#FF453A] font-mono tabular-nums">
                  {stats.wickets ? `${stats.wickets}` : 'N/A'}
                </p>
              </div>

              {stats.bestBowling && (
                <div className="col-span-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-2.5 py-1 flex items-center justify-between text-xs">
                  <span className="text-white/45 font-body font-semibold uppercase text-[9px]">Best Bowling</span>
                  <span className="font-semibold text-white font-mono tabular-nums">{stats.bestBowling}</span>
                </div>
              )}

              {stats.bowlingAvg && (
                <div className="col-span-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-2.5 py-1 flex items-center justify-between text-xs">
                  <span className="text-white/45 font-body font-semibold uppercase text-[9px]">Bowling Avg</span>
                  <span className="font-semibold text-[#0A84FF] font-mono tabular-nums">{stats.bowlingAvg}</span>
                </div>
              )}
            </>
          )}

          {!isBatter && !isBowler && (
            /* All-Rounder Stats */
            <>
              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold">Avg / SR</p>
                <p className="text-xs font-bold text-white font-mono tabular-nums">
                  {stats.battingAvg ?? '-'} / <span className="text-[#30D158]">{stats.strikeRate ?? '-'}</span>
                </p>
              </div>

              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-1.5">
                <p className="text-[9px] uppercase text-white/45 font-body font-semibold">Econ / Wkts</p>
                <p className="text-xs font-bold text-[#0A84FF] font-mono tabular-nums">
                  {stats.bowlingEconomy ?? '-'} / <span className="text-[#FF453A]">{stats.wickets ?? '-'}</span>
                </p>
              </div>

              {stats.runs && (
                <div className="col-span-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-2.5 py-1 flex items-center justify-between text-xs">
                  <span className="text-white/45 font-body font-semibold uppercase text-[9px]">Runs / Best</span>
                  <span className="font-semibold text-white font-mono tabular-nums">
                    {stats.runs} R • {stats.bestBowling || 'N/A'}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {stats.careerSummary && (
          <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-white/75 leading-snug">
            {stats.careerSummary}
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] font-body text-white/50 pt-1 border-t border-white/[0.06]">
          <span className="flex items-center gap-1 text-[#0A84FF] font-medium">
            <TrendingUp className="w-2.5 h-2.5" /> Official T20 Stats
          </span>
          <span className="text-white/40">
            {isExpanded ? 'Tap to collapse' : 'Tap to expand'}
          </span>
        </div>
      </div>
    </div>
  );
};
