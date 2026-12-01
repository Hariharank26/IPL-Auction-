import React from 'react';
import { Achievement } from '../utils/achievements';
import { X, Award, CheckCircle2, Lock, Trophy } from 'lucide-react';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievements: Achievement[];
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  achievements
}) => {
  if (!isOpen) return null;

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const progressPercent = Math.round((unlockedCount / achievements.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-5 select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#12141c]/90 border border-white/[0.12] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden backdrop-blur-3xl font-body"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white/[0.03] border-b border-white/[0.08] px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFD60A]/15 border border-[#FFD60A]/30 flex items-center justify-center text-[#FFD60A] text-xl shadow-sm">
              🏆
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FFD60A] font-body">
                  Career Trophy Cabinet
                </span>
                <span className="text-white/20">•</span>
                <span className="text-[10px] font-mono text-white/50">Season 2026</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight font-display leading-tight">
                Auction Milestones & Achievements
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/60 hover:text-white transition cursor-pointer flex items-center justify-center apple-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Strip */}
        <div className="bg-white/[0.02] border-b border-white/[0.06] px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-white/80 font-body">
              Unlocked: <strong className="text-[#30D158] font-mono tabular-nums font-bold">{unlockedCount} / {achievements.length}</strong>
            </span>
          </div>
          <div className="w-48 bg-white/10 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#30D158] rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-[#30D158] tabular-nums">{progressPercent}%</span>
        </div>

        {/* List of Achievements */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 no-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 relative overflow-hidden backdrop-blur-xl ${
                  ach.unlocked
                    ? 'bg-white/[0.05] border-[#30D158]/35 shadow-sm'
                    : 'bg-white/[0.02] border-white/[0.06] opacity-60'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border ${
                    ach.unlocked
                      ? 'bg-[#30D158]/15 border-[#30D158]/30 text-white shadow-sm'
                      : 'bg-white/5 border-white/10 text-white/30'
                  }`}
                >
                  {ach.unlocked ? ach.icon : <Lock className="w-4 h-4 text-white/30" />}
                </div>

                <div className="flex-1 min-w-0 font-body">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-sm font-bold text-white font-display tracking-tight truncate">
                      {ach.title}
                    </h4>
                    {ach.unlocked ? (
                      <span className="text-[9px] font-semibold bg-[#30D158]/20 text-[#30D158] border border-[#30D158]/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[9px] font-medium text-white/40">Locked</span>
                    )}
                  </div>
                  <p className="text-xs text-white/65 leading-snug">
                    {ach.description}
                  </p>
                  {ach.unlockedAt && (
                    <span className="text-[10px] font-mono text-white/35 block mt-1 tabular-nums">
                      Achieved {new Date(ach.unlockedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white/[0.02] border-t border-white/[0.08] px-5 py-3 flex items-center justify-between shrink-0">
          <span className="text-xs font-body text-white/50">
            Earn badges during live auctions by executing smart financial and squad strategies.
          </span>
          <button
            onClick={onClose}
            className="apple-btn-system-blue text-xs px-5 py-2 cursor-pointer apple-press"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
