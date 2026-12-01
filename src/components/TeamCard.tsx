import React from 'react';
import { TeamConfig } from '../types/auction';
import { Check, User, Cpu } from 'lucide-react';

interface TeamCardProps {
  team: TeamConfig;
  isSelected: boolean;
  onSelect: () => void;
  controllerName?: string;
  controllerType?: 'HUMAN' | 'BOT';
  disabled?: boolean;
  startingPurseCr?: number;
  maxSquad?: number;
  minSquad?: number;
}

export const TeamCard: React.FC<TeamCardProps> = ({
  team,
  isSelected,
  onSelect,
  controllerName,
  controllerType,
  disabled,
  startingPurseCr = 50,
  maxSquad = 7,
  minSquad = 5
}) => {
  return (
    <div
      onClick={() => !disabled && onSelect()}
      className={`relative group rounded-3xl p-5 sm:p-6 border transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between backdrop-blur-2xl apple-press ${
        isSelected
          ? 'bg-white/12 border-white/35 shadow-xl ring-1 ring-white/25 scale-[1.01]'
          : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07]'
      } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
    >
      {/* Soft Ambient Franchise Tint */}
      <div
        className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full blur-3xl opacity-15 pointer-events-none transition-opacity group-hover:opacity-30"
        style={{ backgroundColor: team.primaryColor }}
      />

      <div className="flex items-start justify-between">
        <div
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-bold border border-white/20 shadow-md font-display text-white"
          style={{ backgroundColor: team.primaryColor }}
        >
          {team.abbr}
        </div>

        {isSelected ? (
          <div className="bg-[#30D158] text-white text-xs px-3 py-1 rounded-full font-body font-semibold tracking-tight flex items-center gap-1.5 shadow-sm">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Selected</span>
          </div>
        ) : controllerType ? (
          <div
            className={`text-[11px] px-3 py-1 rounded-full font-body font-medium tracking-tight flex items-center gap-1.5 ${
              controllerType === 'HUMAN'
                ? 'bg-[#0A84FF]/20 text-[#0A84FF] border border-[#0A84FF]/30'
                : 'bg-white/10 text-white/70 border border-white/15'
            }`}
          >
            {controllerType === 'HUMAN' ? <User className="w-3 h-3" /> : <Cpu className="w-3 h-3 text-white/60" />}
            <span>{controllerType === 'BOT' ? `AI ${team.shortName}` : controllerName || 'Manager'}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-5">
        <span className="text-[11px] uppercase font-body font-semibold text-white/40 tracking-wider">
          Franchise
        </span>
        <h3 className="text-lg sm:text-xl font-bold text-white mt-0.5 font-display tracking-tight">
          {team.name}
        </h3>
        <p className="text-xs text-white/60 mt-1 line-clamp-2 font-body leading-relaxed">
          {team.description}
        </p>
      </div>

      <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-body font-semibold text-white/40 tracking-wider">
            Starting Purse
          </span>
          <p className="text-sm font-timer font-semibold text-[#FFD60A]">
            ₹{startingPurseCr.toFixed(2)} Cr
          </p>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase font-body font-semibold text-white/40 tracking-wider">
            Squad Target
          </span>
          <p className="text-sm font-timer font-semibold text-white/90">
            {maxSquad} (Min {minSquad})
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div
          className={`w-full py-2.5 px-4 rounded-full text-xs font-body font-semibold tracking-tight flex items-center justify-center gap-2 transition-all ${
            isSelected
              ? 'btn-paddle-primary text-white shadow-md'
              : 'bg-white/[0.08] group-hover:bg-white/[0.14] text-white/90 border border-white/[0.1]'
          }`}
        >
          {isSelected ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Select {team.shortName} • Enter Arena</span>
            </>
          ) : (
            <span>Select {team.shortName}</span>
          )}
        </div>
      </div>
    </div>
  );
};
