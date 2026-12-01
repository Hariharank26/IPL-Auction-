import React, { useState } from 'react';
import { Volume2, VolumeX, HelpCircle, Trophy, Sparkles, Users, Share2, Check, Flag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  roomCode?: string;
  onOpenRules: () => void;
  onOpenPlayers?: () => void;
  onOpenProfile?: () => void;
  onGoHome?: () => void;
  onLeave?: () => void;
  isMuted?: boolean;
  isSoundEnabled?: boolean;
  onToggleMute?: () => void;
  onToggleSound?: () => void;
  onConcludeAuction?: () => void;
  onOpenAchievements?: () => void;
  myTeam?: any;
}

export const Navbar: React.FC<NavbarProps> = ({
  roomCode,
  onOpenRules,
  onOpenPlayers,
  onOpenProfile,
  onGoHome,
  onLeave,
  isMuted,
  isSoundEnabled,
  onToggleMute,
  onToggleSound,
  onConcludeAuction,
  onOpenAchievements,
}) => {
  const { user, userProfile, signIn, loading } = useAuth();
  const [copiedInvite, setCopiedInvite] = useState(false);
  const muted = isMuted !== undefined ? isMuted : (isSoundEnabled !== undefined ? !isSoundEnabled : false);
  const handleToggleSound = onToggleMute || onToggleSound || (() => {});
  const handleHomeClick = onGoHome || onLeave || (() => {});

  const handleCopyRoomLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?join=${roomCode}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2200);
  };

  return (
    <nav className="h-14 flex items-center justify-between px-3 sm:px-5 bg-[#0B0E14] border-b border-white/[0.08] select-none sticky top-0 z-40 shrink-0 w-full max-w-full overflow-hidden">
      {/* Broadcast Brand Wordmark */}
      <div
        className="flex items-center gap-2.5 cursor-pointer group min-w-0 shrink"
        onClick={handleHomeClick}
        title="Return to Home"
      >
        <div className="w-8 h-8 rounded-lg bg-[#131822] border border-white/[0.1] flex items-center justify-center text-[#F59E0B] font-display font-extrabold text-sm shrink-0 transition-transform active:scale-95 group-hover:border-[#F59E0B]/40">
          IPL
        </div>
        <div className="min-w-0 flex items-baseline gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold tracking-wide text-white font-display uppercase leading-none truncate">
            AUCTION <span className="text-[#F59E0B]">2026</span>
          </h1>
          <span className="hidden md:inline text-[11px] font-body text-white/40 font-medium tracking-wide">
            · Broadcast War Room
          </span>
        </div>
      </div>

      {/* Right Tactical Action Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {roomCode && roomCode !== 'IPL2026' && (
          <button
            type="button"
            onClick={handleCopyRoomLink}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold font-body flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shrink-0 border ${
              copiedInvite
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                : 'bg-[#131822] hover:bg-white/[0.06] border-white/[0.08] text-white/85'
            }`}
            title="Copy direct multiplayer join link"
          >
            {copiedInvite ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="hidden sm:inline text-white/60">Invite</span>
                <span className="font-mono font-bold tracking-wider text-white">{roomCode}</span>
              </>
            )}
          </button>
        )}

        {onOpenPlayers && (
          <button
            onClick={onOpenPlayers}
            className="bg-[#131822] hover:bg-white/[0.06] active:scale-95 border border-white/[0.08] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer text-white/85 shrink-0"
            title="Open Auction Player Register"
          >
            <Users className="w-3.5 h-3.5 text-white/60 shrink-0" />
            <span className="hidden sm:inline font-body">Players</span>
          </button>
        )}

        {onOpenAchievements && (
          <button
            onClick={onOpenAchievements}
            className="bg-[#131822] hover:bg-white/[0.06] active:scale-95 border border-white/[0.08] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer text-white/85 shrink-0"
            title="Trophies & Milestones"
          >
            <Trophy className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
            <span className="hidden md:inline font-body">Trophies</span>
          </button>
        )}

        {onConcludeAuction && (
          <button
            onClick={onConcludeAuction}
            className="bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 active:scale-95 border border-[#F59E0B]/30 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer text-[#F59E0B] shrink-0"
            title="Conclude Auction and Pick Playing XI"
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline font-body">End &amp; Rank</span>
          </button>
        )}

        {/* Prominent Broadcast SFX Mute Toggle */}
        <button
          id="navbar-sound-toggle"
          type="button"
          onClick={handleToggleSound}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold font-body transition-all cursor-pointer active:scale-95 shrink-0 border flex items-center gap-1.5 ${
            muted
              ? 'bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border-[#EF4444]/35 text-[#EF4444]'
              : 'bg-[#131822] hover:bg-white/[0.06] border-white/[0.08] text-white/90'
          }`}
          title={muted ? 'Unmute Broadcast SFX & Voice (M)' : 'Mute Broadcast SFX & Voice (M)'}
          aria-label={muted ? 'Unmute Broadcast SFX' : 'Mute Broadcast SFX'}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
          )}
          <span className="hidden sm:inline">{muted ? 'Muted' : 'SFX On'}</span>
          <span className="hidden lg:inline text-[10px] font-mono text-white/35 ml-0.5">[M]</span>
        </button>

        <button
          onClick={onOpenRules}
          className="bg-[#131822] hover:bg-white/[0.06] active:scale-95 border border-white/[0.08] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer text-white/75 hover:text-white shrink-0"
          title="Auction Rules & Format"
        >
          <HelpCircle className="w-3.5 h-3.5 text-white/55 shrink-0" />
          <span className="hidden md:inline font-body">Rules</span>
        </button>

        {user ? (
          <button
            onClick={onOpenProfile}
            className="bg-[#131822] hover:bg-white/[0.06] border border-white/[0.08] p-1 sm:px-2.5 sm:py-1 rounded-lg flex items-center gap-2 cursor-pointer transition-all active:scale-95 shrink-0"
            title="Career Stats & Profile"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-md object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="w-6 h-6 rounded-md bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold text-[#F59E0B] shrink-0">
                {user.displayName?.[0] || 'M'}
              </div>
            )}
            <div className="hidden xl:flex flex-col items-start text-left leading-tight">
              <span className="text-xs font-semibold text-white truncate max-w-[90px] font-body">
                {userProfile?.managerUsername || user.displayName?.split(' ')[0] || 'Manager'}
              </span>
              <span className="text-[10px] font-mono text-[#F59E0B] tabular-nums">
                {userProfile?.stats?.auctionsWon || 0} Won
              </span>
            </div>
          </button>
        ) : (
          <button
            onClick={() => signIn()}
            disabled={loading}
            className="bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-[#0B0E14] px-3 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50 shrink-0"
            title="Sign in with Google to save career records"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="font-body">Sign In</span>
          </button>
        )}
      </div>
    </nav>
  );
};
