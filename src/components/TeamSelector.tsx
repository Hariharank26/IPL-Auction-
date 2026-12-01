import React, { useState, useEffect } from 'react';
import { TEAMS, ALL_TEAM_IDS } from '../data/teams';
import { TeamCard } from './TeamCard';
import { TeamId, AuctionSessionFormat } from '../types/auction';
import { AUCTION_FORMAT_CONFIGS, getFormatConfig, normalizeGameMode } from '../data/config';
import { useAuth } from '../contexts/AuthContext';
import {
  Play,
  User,
  Users,
  ShieldAlert,
  Cpu,
  Globe,
  PlusCircle,
  LogIn,
  Key,
  ArrowRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Lock,
  Trophy,
  Shield,
  Zap,
  BarChart2
} from 'lucide-react';

interface TeamSelectorProps {
  onStartSinglePlayer: (username: string, teamId: TeamId, format?: AuctionSessionFormat) => void;
  onCreateMultiplayerRoom?: (username: string, teamId: TeamId, format?: AuctionSessionFormat) => void;
  onJoinMultiplayerRoom?: (roomCode: string, username: string) => void;
  onGoToMultiplayer?: () => void;
  onOpenPlayers?: () => void;
  onOpenRules?: () => void;
}

export const TeamSelector: React.FC<TeamSelectorProps> = ({
  onStartSinglePlayer,
  onCreateMultiplayerRoom,
  onJoinMultiplayerRoom,
  onGoToMultiplayer,
  onOpenPlayers,
  onOpenRules
}) => {
  const { user, userProfile, signIn } = useAuth();
  const [selectedFormat, setSelectedFormat] = useState<AuctionSessionFormat>('Mega');
  const [activeMode, setActiveMode] = useState<'SINGLE_PLAYER' | 'MULTIPLAYER'>('SINGLE_PLAYER');
  const [username, setUsername] = useState(userProfile?.managerUsername || '');
  const [selectedTeamId, setSelectedTeamId] = useState<TeamId>('MI');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [multiplayerAction, setMultiplayerAction] = useState<'CREATE' | 'JOIN'>('CREATE');
  const [showValidationError, setShowValidationError] = useState(false);

  // Sync username when logged in
  useEffect(() => {
    if (userProfile?.managerUsername) {
      setUsername(userProfile.managerUsername);
    } else if (user?.displayName && !username) {
      const raw = user.displayName.split(' ')[0];
      setUsername(raw.length >= 5 ? raw : `${raw}_2026`);
    }
  }, [userProfile?.managerUsername, user?.displayName]);

  // Auto-detect direct invite link: ?join=ROOMCODE or ?room=ROOMCODE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const codeFromUrl = params.get('join') || params.get('room');
      if (codeFromUrl) {
        setJoinRoomCode(codeFromUrl.toUpperCase());
        setActiveMode('MULTIPLAYER');
        setMultiplayerAction('JOIN');
      }
    }
  }, []);

  const trimmedUsername = username.trim();
  const isUsernameValid = trimmedUsername.length >= 5;

  const handleSelectAndStartTeam = (tId: TeamId) => {
    setSelectedTeamId(tId);
    if (!isUsernameValid) {
      setShowValidationError(true);
      const inputEl = document.querySelector('input[type="text"]') as HTMLInputElement | null;
      if (inputEl) {
        inputEl.focus();
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    onStartSinglePlayer(trimmedUsername, tId, selectedFormat);
  };

  const handleStartAuctionClick = () => {
    if (!isUsernameValid) {
      setShowValidationError(true);
      const inputEl = document.querySelector('input[type="text"]') as HTMLInputElement | null;
      if (inputEl) {
        inputEl.focus();
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    onStartSinglePlayer(trimmedUsername, selectedTeamId, selectedFormat);
  };

  const handleCreateRoom = () => {
    if (!isUsernameValid) {
      setShowValidationError(true);
      return;
    }
    if (onCreateMultiplayerRoom) {
      onCreateMultiplayerRoom(trimmedUsername, selectedTeamId, selectedFormat);
    } else if (onGoToMultiplayer) {
      onGoToMultiplayer();
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUsernameValid) {
      setShowValidationError(true);
      return;
    }
    if (!joinRoomCode.trim()) return;
    if (onJoinMultiplayerRoom) {
      onJoinMultiplayerRoom(joinRoomCode.trim().toUpperCase(), trimmedUsername);
    } else if (onGoToMultiplayer) {
      onGoToMultiplayer();
    }
  };

  const formatConfig = getFormatConfig(selectedFormat);
  const isMega = formatConfig.id === 'Mega';

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-12 py-4 sm:py-8 max-w-7xl mx-auto w-full">
      {/* Cinematic Hero Section - Apple Keynote Style */}
      <div className="relative text-center mb-6 sm:mb-8 space-y-3 sm:space-y-4 pt-2">
        {/* Soft Ambient Light */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-48 bg-[#0077ED]/10 blur-[90px] pointer-events-none rounded-full" />

        <div className="inline-flex items-center gap-2 bg-white/[0.06] border border-white/[0.1] px-4 py-1 rounded-full text-white/90 text-xs font-body font-medium shadow-sm backdrop-blur-md">
          <Trophy className="w-3.5 h-3.5 text-[#FF9F0A]" />
          <span>IPL Mega Auction • Season 2026</span>
        </div>

        <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight font-display">
          Build Your <span className="bg-gradient-to-r from-[#30D158] via-[#A3FF65] to-[#30D158] bg-clip-text text-transparent">Championship Squad.</span>
        </h2>

        <p className="text-xs sm:text-sm md:text-base text-white/65 max-w-2xl mx-auto font-body leading-relaxed">
          Command 1 of 10 official IPL franchises. Outbid rivals with tactile live paddle bidding and engineer a balanced championship roster.
        </p>

        {/* Primary and Secondary CTA Buttons */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleStartAuctionClick}
            className="btn-paddle-primary text-white font-body font-semibold text-sm sm:text-base px-6 sm:px-8 py-2.5 sm:py-3 rounded-full transition-all duration-200 shadow-[0_8px_25px_rgba(48,209,88,0.35)] cursor-pointer flex items-center gap-2 apple-press"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Auction</span>
          </button>

          {onOpenRules && (
            <button
              type="button"
              onClick={onOpenRules}
              className="bg-white/[0.06] hover:bg-white/[0.12] text-white/90 border border-white/[0.1] font-body font-medium text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 rounded-full transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-sm apple-press"
            >
              <Shield className="w-4 h-4 text-[#0077ED]" />
              <span>How to Play</span>
            </button>
          )}

          {onOpenPlayers && (
            <button
              type="button"
              onClick={onOpenPlayers}
              className="bg-white/[0.04] hover:bg-white/[0.08] text-white/80 border border-white/[0.08] font-body font-medium text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 rounded-full transition-all duration-200 cursor-pointer hidden sm:flex items-center gap-1.5 shadow-sm apple-press"
            >
              <Users className="w-4 h-4 text-[#FF9F0A]" />
              <span>Scouting Pool</span>
            </button>
          )}
        </div>

        {/* Horizontal Strip of Franchise Logos and Team Colors */}
        <div className="pt-3 pb-1">
          <div className="flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
            {ALL_TEAM_IDS.map((tId) => {
              const team = TEAMS[tId];
              const isSelected = selectedTeamId === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => setSelectedTeamId(tId)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all cursor-pointer apple-press ${
                    isSelected
                      ? 'bg-white/15 border-white/30 shadow-md ring-1 ring-white/20'
                      : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.08]'
                  }`}
                  title={`${team.name} — Click to pre-select`}
                >
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 font-display shadow-sm"
                    style={{ backgroundColor: team.primaryColor }}
                  >
                    {team.abbr}
                  </div>
                  <span className="text-xs font-medium text-white/90 font-body">
                    {team.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* 2-Format Toggle Selector: Quick Blitz (7P) vs Mega Auction (18P) */}
      <div className="max-w-3xl mx-auto mb-5">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs uppercase font-body font-semibold text-white/50 tracking-wider flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#0077ED]" />
            Auction Format & Squad Rules
          </span>
          <span className="text-xs font-body text-[#30D158] font-semibold">
            {isMega ? '18-Player Mega (11 Playing XI)' : '7-Player Blitz (5 Playing Squad)'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setSelectedFormat('Blitz')}
            className={`p-4 sm:p-5 rounded-3xl border text-left transition-all duration-200 cursor-pointer apple-press backdrop-blur-2xl ${
              !isMega
                ? 'bg-white/[0.09] border-white/30 shadow-lg ring-1 ring-white/20 text-white'
                : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07] text-white/70'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  !isMega ? 'bg-[#30D158] text-white shadow-md' : 'bg-white/10 text-white/60'
                }`}>
                  <Zap className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <span className="text-sm sm:text-base font-semibold text-white block font-display tracking-tight">
                    Blitz Mode (7 Players)
                  </span>
                  <span className="text-xs font-body text-[#30D158] font-medium">
                    5-Player Playing Lineup • Min 5 Squad
                  </span>
                </div>
              </div>
              {!isMega && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#30D158] shadow-[0_0_8px_#30D158]" />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/[0.08] text-xs font-mono">
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Purse</span>
                <span className="text-white font-semibold">₹50 Cr</span>
              </div>
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Pool</span>
                <span className="text-white font-semibold">100 Stars</span>
              </div>
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Squad</span>
                <span className="text-white font-semibold">7 (Min 5)</span>
              </div>
            </div>
            <p className="text-[11px] text-white/50 mt-2 font-body">
              Official Blitz rules: Max 7 (Min 5), ₹50 Cr purse, max 3 OS in squad & 2 OS in Playing 5.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFormat('Mega')}
            className={`p-4 sm:p-5 rounded-3xl border text-left transition-all duration-200 cursor-pointer apple-press backdrop-blur-2xl ${
              isMega
                ? 'bg-white/[0.09] border-white/30 shadow-lg ring-1 ring-white/20 text-white'
                : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07] text-white/70'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  isMega ? 'bg-[#0077ED] text-white shadow-md' : 'bg-white/10 text-white/60'
                }`}>
                  <Trophy className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <span className="text-sm sm:text-base font-semibold text-white block font-display tracking-tight">
                    Mega Mode (18 Players)
                  </span>
                  <span className="text-xs font-body text-[#0077ED] font-medium">
                    11-Player Playing XI • Min 11 Squad
                  </span>
                </div>
              </div>
              {isMega && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#0077ED] shadow-[0_0_8px_#0077ED]" />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/[0.08] text-xs font-mono">
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Purse</span>
                <span className="text-white font-semibold">₹90 Cr</span>
              </div>
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Pool</span>
                <span className="text-white font-semibold">200 Stars</span>
              </div>
              <div className="bg-black/30 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                <span className="text-white/45 block text-[10px] uppercase font-body">Squad</span>
                <span className="text-white font-semibold">18 (Min 11)</span>
              </div>
            </div>
            <p className="text-[11px] text-white/50 mt-2 font-body">
              Official Mega rules: Max 18 (Min 11), ₹90 Cr purse, max 6 OS in squad & 4 OS in Playing XI.
            </p>
          </button>
        </div>
      </div>

      {/* 2-Mode Toggle Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-w-3xl mx-auto mb-6 sm:mb-8">
        <button
          onClick={() => setActiveMode('SINGLE_PLAYER')}
          className={`relative p-4 sm:p-5 rounded-3xl border text-left transition-all duration-200 flex items-start gap-3 sm:gap-4 cursor-pointer apple-press backdrop-blur-2xl ${
            activeMode === 'SINGLE_PLAYER'
              ? 'bg-white/[0.09] border-white/30 shadow-lg ring-1 ring-white/20 text-white'
              : 'bg-white/[0.04] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07] text-white/70'
          }`}
        >
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors shadow-sm ${
              activeMode === 'SINGLE_PLAYER'
                ? 'bg-[#30D158] text-white shadow-md'
                : 'bg-white/10 text-white/60'
            }`}
          >
            <Cpu className="w-5 h-5 sm:w-5 sm:h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-base font-semibold tracking-tight text-white font-display">
                Single Player
              </span>
              <span className={`text-[10px] uppercase font-body font-semibold px-2 py-0.5 rounded-full border ${
                activeMode === 'SINGLE_PLAYER'
                  ? 'bg-[#30D158]/20 text-[#30D158] border-[#30D158]/35'
                  : 'bg-white/5 text-white/40 border-white/10'
              }`}>
                Vs 9 AI Bots
              </span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed font-body">
              Compete instantly against 9 AI franchise managers with distinct bidding personalities and purse strategies.
            </p>
          </div>
        </button>

        <button
          onClick={() => setActiveMode('MULTIPLAYER')}
          className={`relative p-4 sm:p-5 rounded-3xl border text-left transition-all duration-200 flex items-start gap-3 sm:gap-4 cursor-pointer apple-press backdrop-blur-2xl ${
            activeMode === 'MULTIPLAYER'
              ? 'bg-white/[0.09] border-white/30 shadow-lg ring-1 ring-white/20 text-white'
              : 'bg-white/[0.04] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07] text-white/70'
          }`}
        >
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors shadow-sm ${
              activeMode === 'MULTIPLAYER'
                ? 'bg-[#0077ED] text-white shadow-md'
                : 'bg-white/10 text-white/60'
            }`}
          >
            <Globe className="w-5 h-5 sm:w-5 sm:h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-base font-semibold tracking-tight text-white font-display">
                Multiplayer Room
              </span>
              <span className={`text-[10px] uppercase font-body font-semibold px-2 py-0.5 rounded-full border ${
                activeMode === 'MULTIPLAYER'
                  ? 'bg-[#0077ED]/20 text-[#0077ED] border-[#0077ED]/35'
                  : 'bg-white/5 text-white/40 border-white/10'
              }`}>
                Live with Friends
              </span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed font-body">
              Create a custom room code or join an existing live room to challenge up to 10 total managers in real-time.
            </p>
          </div>
        </button>
      </div>

      {/* Google Auth Status & Cloud Save Sync Bar */}
      <div className="max-w-xl mx-auto mb-4">
        {user ? (
          <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.1] rounded-2xl p-3 sm:p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-[#0A84FF]/40 shadow-sm"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center font-semibold text-xs text-[#0A84FF]">
                  {user.displayName?.[0] || 'M'}
                </div>
              )}
              <div>
                <span className="text-xs font-semibold text-white flex items-center gap-1.5 font-body">
                  <span>{user.displayName || 'Manager'}</span>
                  <span className="text-[10px] font-medium text-[#30D158] bg-[#30D158]/15 border border-[#30D158]/30 px-2 py-0.5 rounded-full">
                    Cloud Synced
                  </span>
                </span>
                <p className="text-[11px] text-white/50 font-body">{user.email}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-medium text-[#FFD60A] flex items-center gap-1 font-body">
                <Trophy className="w-3.5 h-3.5 fill-current" /> {userProfile?.stats?.auctionsWon || 0} Wins
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.1] rounded-2xl p-3 sm:p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0A84FF] shrink-0" />
              <p className="text-xs text-white/70 font-body">
                Sign in with Google to sync tournament records, squads & trophies.
              </p>
            </div>
            <button
              onClick={() => signIn()}
              className="apple-btn-blue text-white font-body font-semibold text-xs px-3.5 py-1.5 rounded-full shrink-0 ml-3 cursor-pointer apple-press shadow-sm"
            >
              Sign In
            </button>
          </div>
        )}
      </div>

      {/* Mandatory Username Input Bar */}
      <div
        className={`bg-white/[0.04] backdrop-blur-2xl border rounded-3xl p-4 sm:p-5 max-w-xl mx-auto mb-6 sm:mb-10 transition-all shadow-sm ${
          showValidationError && !isUsernameValid
            ? 'border-[#FF9F0A]/70 bg-[#FF9F0A]/5 ring-2 ring-[#FF9F0A]/30'
            : isUsernameValid
            ? 'border-white/20 shadow-[0_8px_30px_rgba(0,0,0,0.4)]'
            : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] font-semibold text-white/70 tracking-wide uppercase font-body flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#0A84FF]" />
            Manager Callsign <span className="text-[#FF9F0A] font-normal normal-case">(Min 5 characters)</span>
          </label>
          <span
            className={`text-xs font-medium font-body ${
              isUsernameValid
                ? 'text-[#30D158]'
                : trimmedUsername.length > 0
                ? 'text-[#FF9F0A]'
                : 'text-white/40'
            }`}
          >
            {trimmedUsername.length}/20
          </span>
        </div>

        <div className="relative">
          <input
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (showValidationError && e.target.value.trim().length >= 5) {
                setShowValidationError(false);
              }
            }}
            placeholder="Enter your franchise manager name..."
            className={`w-full bg-black/40 backdrop-blur-md border rounded-2xl py-2.5 sm:py-3 px-4 pr-10 text-sm sm:text-base font-body text-white placeholder-white/30 focus:outline-none transition-all ${
              showValidationError && !isUsernameValid
                ? 'border-[#FF9F0A] focus:border-[#FF9F0A]'
                : isUsernameValid
                ? 'border-white/30 focus:border-[#0A84FF] focus:ring-2 focus:ring-[#0A84FF]/25'
                : 'border-white/[0.1] focus:border-[#0A84FF] focus:ring-2 focus:ring-[#0A84FF]/25'
            }`}
            maxLength={20}
            autoFocus
          />
          {isUsernameValid ? (
            <CheckCircle2 className="w-4 h-4 text-[#30D158] absolute right-3.5 top-1/2 -translate-y-1/2" />
          ) : trimmedUsername.length > 0 ? (
            <AlertCircle className="w-4 h-4 text-[#FF9F0A] absolute right-3.5 top-1/2 -translate-y-1/2" />
          ) : null}
        </div>

        {/* Validation Feedback Message */}
        <div className="mt-2 text-xs flex items-center gap-1.5 font-body">
          {trimmedUsername.length === 0 ? (
            <span className="text-white/40 text-[11px]">
              Set your franchise manager callsign to enter the live auction arena.
            </span>
          ) : !isUsernameValid ? (
            <span className="text-[#FF9F0A] flex items-center gap-1 text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Name too short — need {5 - trimmedUsername.length} more character
              {5 - trimmedUsername.length > 1 ? 's' : ''}.
            </span>
          ) : (
            <span className="text-[#30D158] flex items-center gap-1 text-[11px] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Manager verified: <strong className="text-white">{trimmedUsername}</strong>
            </span>
          )}
        </div>
      </div>

      {/* SINGLE PLAYER CONTENT */}
      {activeMode === 'SINGLE_PLAYER' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-center">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-display">
              Select Your Franchise (10 Teams)
            </h3>
            <p className="text-xs text-white/60 mt-1 font-body">
              Take command of 1 team. The remaining 9 franchises are operated by adaptive AI bot managers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {ALL_TEAM_IDS.map((tId) => {
              const team = TEAMS[tId];
              const isSelected = selectedTeamId === tId;
              return (
                <TeamCard
                  key={tId}
                  team={team}
                  isSelected={isSelected}
                  onSelect={() => handleSelectAndStartTeam(tId)}
                  controllerName={isSelected ? trimmedUsername || 'Your Team' : `AI ${team.shortName}`}
                  controllerType={isSelected ? 'HUMAN' : 'BOT'}
                  startingPurseCr={formatConfig.startingPurseCr}
                  maxSquad={formatConfig.maxSquad}
                  minSquad={formatConfig.minSquad}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* MULTIPLAYER CONTENT */}
      {activeMode === 'MULTIPLAYER' && (
        <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
          {/* Create or Join Switcher */}
          <div className="flex rounded-full bg-black/40 backdrop-blur-xl border border-white/[0.1] p-1 shadow-sm max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setMultiplayerAction('CREATE')}
              className={`flex-1 py-2.5 rounded-full text-xs font-semibold font-body tracking-tight transition-all flex items-center justify-center gap-2 cursor-pointer apple-press ${
                multiplayerAction === 'CREATE'
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Room</span>
            </button>
            <button
              type="button"
              onClick={() => setMultiplayerAction('JOIN')}
              className={`flex-1 py-2.5 rounded-full text-xs font-semibold font-body tracking-tight transition-all flex items-center justify-center gap-2 cursor-pointer apple-press ${
                multiplayerAction === 'JOIN'
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Join Room</span>
            </button>
          </div>

          {multiplayerAction === 'CREATE' ? (
            <div className="bg-white/[0.04] backdrop-blur-2xl border border-white/[0.1] rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <h4 className="text-lg font-semibold tracking-tight text-white mb-1 font-display">
                  Step 1: Choose Your Starting Franchise
                </h4>
                <p className="text-xs text-white/60 font-body">
                  Select your preferred team. Other managers can join your room and claim any of the 10 franchises in the lobby!
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {ALL_TEAM_IDS.map((tId) => {
                  const team = TEAMS[tId];
                  const isSelected = selectedTeamId === tId;
                  return (
                    <button
                      key={tId}
                      type="button"
                      onClick={() => setSelectedTeamId(tId)}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer apple-press ${
                        isSelected
                          ? 'bg-white/15 border-white/30 text-white shadow-md ring-1 ring-white/25'
                          : 'bg-white/[0.03] border-white/[0.08] text-white/70 hover:border-white/20 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 font-display shadow-sm"
                        style={{
                          backgroundColor: team.primaryColor,
                          color: team.secondaryColor
                        }}
                      >
                        {team.shortName}
                      </div>
                      <div className="truncate">
                        <div className="font-semibold text-xs text-white truncate font-body">
                          {team.shortName}
                        </div>
                        <div className="text-[11px] text-white/50 font-body">
                          ₹{formatConfig.startingPurseCr} Cr Purse
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  disabled={!isUsernameValid}
                  className="w-full apple-btn-blue disabled:opacity-40 disabled:cursor-not-allowed text-white font-body font-semibold py-3.5 px-4 rounded-full tracking-tight transition-all flex items-center justify-center gap-2.5 text-sm sm:text-base cursor-pointer apple-press"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>
                    {isUsernameValid
                      ? 'Create Room & Generate Code'
                      : 'Enter 5+ Char Name to Create Room'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleJoinRoom} className="bg-white/[0.04] backdrop-blur-2xl border border-white/[0.1] rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <h4 className="text-lg font-semibold tracking-tight text-white mb-1 font-display">
                  Join a Live Multiplayer Room
                </h4>
                <p className="text-xs text-white/60 font-body">
                  Enter the 6-character Room Code shared by your host manager (e.g. IPL2026).
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-white/50 font-body block mb-1.5">
                  6-Character Room Code
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-[#0A84FF] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={joinRoomCode}
                    onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                    placeholder="e.g. IPL2026"
                    maxLength={10}
                    className="w-full bg-black/40 backdrop-blur-md border border-white/15 rounded-2xl py-3 pl-11 pr-4 text-base font-timer font-semibold tracking-widest text-[#0A84FF] placeholder-white/25 focus:outline-none focus:border-[#0A84FF] focus:ring-2 focus:ring-[#0A84FF]/25 transition-all uppercase"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!isUsernameValid || !joinRoomCode.trim()}
                  className="w-full apple-btn-blue disabled:opacity-40 disabled:cursor-not-allowed text-white font-body font-semibold py-3.5 px-4 rounded-full tracking-tight transition-all flex items-center justify-center gap-2.5 text-sm sm:text-base cursor-pointer apple-press"
                >
                  <LogIn className="w-4 h-4 text-white" />
                  <span>
                    {!isUsernameValid
                      ? 'Enter 5+ Char Name to Join'
                      : !joinRoomCode.trim()
                      ? 'Enter Room Code to Join'
                      : 'Join Multiplayer Room Lobby'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* All 10 Franchises Preview */}
          <div className="pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/50 text-center mb-3 font-body">
              All 10 Franchises in League Pool (₹{formatConfig.startingPurseCr} Cr Purse Each)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {ALL_TEAM_IDS.map((tId) => {
                const team = TEAMS[tId];
                return (
                  <div
                    key={tId}
                    className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3 backdrop-blur-xl"
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 font-display shadow-sm"
                      style={{
                        backgroundColor: team.primaryColor,
                        color: team.secondaryColor
                      }}
                    >
                      {team.shortName}
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-white font-body">{team.name}</div>
                      <div className="text-[11px] text-white/50 font-body">
                        Purse: ₹{formatConfig.startingPurseCr}.0 Cr
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

