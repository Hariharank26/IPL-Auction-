import React, { useState } from 'react';
import { RoomState, TeamId, RoomTeam } from '../types/auction';
import { TEAMS, ALL_TEAM_IDS } from '../data/teams';
import { getFormatConfig } from '../data/config';
import {
  Users,
  Copy,
  Check,
  Play,
  User,
  Cpu,
  ArrowLeft,
  Share2
} from 'lucide-react';

interface LobbyViewProps {
  roomState: RoomState;
  mySessionId: string;
  onSelectTeam: (teamId: TeamId) => void;
  onStartAuction: () => void;
  onLeaveRoom: () => void;
  onOpenPlayers?: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomState,
  mySessionId,
  onSelectTeam,
  onStartAuction,
  onLeaveRoom,
  onOpenPlayers
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const isHost = roomState.hostSessionId === mySessionId;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomState.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyInviteLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?join=${roomState.roomCode}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const humanPlayersCount = (Object.values(roomState.teams) as RoomTeam[]).filter(
    (t) => t.controllerType === 'HUMAN'
  ).length;

  const formatConfig = getFormatConfig(roomState.format);
  const totalTeamsCount = ALL_TEAM_IDS.length;

  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-12 py-6 max-w-6xl mx-auto w-full select-none font-body">
      {/* Lobby Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-white/[0.04] backdrop-blur-2xl border border-white/[0.1] rounded-3xl p-6 shadow-sm">
        <div>
          <button
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/50 hover:text-white mb-2 transition-colors cursor-pointer apple-press"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Leave Lobby</span>
          </button>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-display">
            Multiplayer <span className="text-[#0A84FF]">Room Lobby</span>
          </h2>
          <p className="text-xs sm:text-sm text-white/60 mt-1">
            Share the invite link or code with friends. Anyone can claim an available IPL franchise!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenPlayers && (
            <button
              onClick={onOpenPlayers}
              className="bg-white/[0.06] hover:bg-white/[0.12] text-white/90 border border-white/[0.1] px-4 py-2 rounded-full text-xs font-semibold font-body flex items-center gap-2 cursor-pointer transition-all shadow-sm apple-press"
            >
              <Users className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>Pool Register</span>
            </button>
          )}

          {/* Shareable Invite Link Button */}
          <button
            onClick={handleCopyInviteLink}
            className="bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 border border-[#0A84FF]/35 text-[#0A84FF] px-4 py-2 rounded-full text-xs font-semibold font-body flex items-center gap-1.5 cursor-pointer transition-all shadow-sm apple-press"
            title="Copy 1-Click Direct Join Link"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
          </button>

          <div className="bg-black/40 backdrop-blur-md border border-white/10 px-3.5 py-1.5 rounded-2xl flex items-center gap-2.5">
            <div>
              <span className="text-[9px] uppercase font-semibold text-white/40 block tracking-wider leading-none">
                Room Code
              </span>
              <span className="text-base font-timer font-bold text-[#0A84FF] tracking-widest leading-tight">
                {roomState.roomCode}
              </span>
            </div>
            <button
              onClick={handleCopyCode}
              className="bg-white/10 hover:bg-white/20 p-1.5 rounded-xl text-white/80 transition-colors cursor-pointer apple-press"
              title="Copy Room Code"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {isHost ? (
            <button
              onClick={onStartAuction}
              className="apple-btn-blue text-white font-body font-semibold px-5 py-2 rounded-full tracking-tight transition-all shadow-md flex items-center gap-2 cursor-pointer apple-press"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Auction</span>
            </button>
          ) : (
            <div className="bg-white/[0.04] border border-white/[0.08] px-4 py-2 rounded-full text-center">
              <span className="text-xs font-medium text-white/60">
                Waiting for host to start...
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 10 Franchises Assignment Grid */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0A84FF]/10 border border-[#0A84FF]/20 rounded-2xl p-3.5 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#0A84FF]" />
          <h3 className="text-xs sm:text-sm font-semibold tracking-tight text-white font-display">
            {totalTeamsCount} IPL Franchises ({humanPlayersCount} Human {humanPlayersCount === 1 ? 'Manager' : 'Managers'}, {totalTeamsCount - humanPlayersCount} AI {totalTeamsCount - humanPlayersCount === 1 ? 'Bot' : 'Bots'})
          </h3>
        </div>
        <span className="text-xs text-[#0A84FF]/90 font-medium flex items-center gap-1.5 font-body">
          <Cpu className="w-3.5 h-3.5 text-[#0A84FF]" />
          <span>Remaining unselected teams will bid automatically as AI Bots</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {ALL_TEAM_IDS.map((tId) => {
          const team = roomState.teams[tId];
          if (!team) return null;

          const isMyTeam = team.sessionId === mySessionId;
          const isHuman = team.controllerType === 'HUMAN';

          return (
            <div
              key={tId}
              onClick={() => onSelectTeam(tId)}
              className={`rounded-3xl p-5 border transition-all cursor-pointer flex flex-col justify-between min-h-[190px] relative overflow-hidden backdrop-blur-2xl apple-press ${
                isMyTeam
                  ? 'bg-white/15 border-white/30 shadow-lg ring-1 ring-white/20'
                  : 'bg-white/[0.04] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-bold border border-white/20 text-white shadow-sm font-display"
                  style={{ backgroundColor: TEAMS[tId].primaryColor }}
                >
                  {TEAMS[tId].abbr}
                </div>

                <div
                  className={`text-[11px] px-3 py-1 rounded-full font-medium tracking-tight flex items-center gap-1.5 ${
                    isMyTeam
                      ? 'bg-[#0A84FF] text-white shadow-sm'
                      : isHuman
                      ? 'bg-[#30D158]/20 text-[#30D158] border border-[#30D158]/30'
                      : 'bg-[#BF5AF2]/20 text-[#BF5AF2] border border-[#BF5AF2]/30'
                  }`}
                >
                  {isHuman ? <User className="w-3 h-3" /> : <Cpu className="w-3 h-3 text-[#BF5AF2]" />}
                  <span>{isMyTeam ? 'You' : isHuman ? team.participantName : `AI Bot`}</span>
                </div>
              </div>

              <div className="mt-4">
                <h4 className="text-base font-semibold tracking-tight text-white font-display">
                  {TEAMS[tId].name}
                </h4>
                <p className="text-xs text-white/60 mt-1 font-body">
                  {isHuman
                    ? isMyTeam
                      ? 'You are managing this franchise'
                      : `Managed by ${team.participantName}`
                    : `AI Bot Strategy: ${team.botPersonality || 'BALANCED'}`}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between">
                <span className="text-xs font-timer font-semibold text-[#FFD60A]">
                  ₹{formatConfig.startingPurseCr}.00 Cr Purse
                </span>
                {!isMyTeam && (
                  <span className="text-xs text-[#0A84FF] font-semibold tracking-tight hover:underline">
                    Claim Team →
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
