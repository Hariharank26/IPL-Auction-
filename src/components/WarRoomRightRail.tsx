import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, GameMode, PurchasedPlayer, RoomTeam, TeamId } from '../types/auction';
import { formatCurrencyCr, getFormatConfig } from '../data/config';
import { validateSquad } from '../utils/squadBuilder';
import { Send, AlertTriangle, CheckCircle2, MessageSquare, Radio } from 'lucide-react';

interface WarRoomRightRailProps {
  chatMessages: ChatMessage[];
  onSendChat: (message: string, type?: 'CHAT' | 'REACTION' | 'SYSTEM') => void;
  myTeam: RoomTeam | null;
  myTeamId?: TeamId;
  gameMode: GameMode;
  onInspectPlayer?: (player: PurchasedPlayer) => void;
}

const QUICK_REACTIONS = ['🔥', '💰', '😱', '👏', '🎯'];

export const WarRoomRightRail: React.FC<WarRoomRightRailProps> = ({
  chatMessages,
  onSendChat,
  myTeam,
  myTeamId,
  gameMode,
  onInspectPlayer,
}) => {
  const [feedMode, setFeedMode] = useState<'LOG' | 'CHAT'>('LOG');
  const [chatText, setChatText] = useState('');
  const logEndRef = useRef<HTMLDivElement>(null);

  const formatConfig = getFormatConfig(gameMode);
  const squad = myTeam?.squad || [];
  const validation = validateSquad(squad, gameMode);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length, feedMode]);

  const systemFeed = chatMessages.filter((m) => m.type === 'SYSTEM').slice(-25);
  const roomChat = chatMessages.filter((m) => m.type !== 'SYSTEM').slice(-25);

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim(), 'CHAT');
    setChatText('');
  };

  return (
    <aside className="flex flex-col gap-3 h-full min-h-0">
      {/* TOP HALF: Live Auctioneer Log & Room Chat */}
      <div className="war-room-card rounded-xl flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="war-room-grain absolute inset-0 z-0" aria-hidden="true" />

        <div className="relative z-10 px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFeedMode('LOG')}
              className={`text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                feedMode === 'LOG' ? 'text-[#F59E0B]' : 'text-white/45 hover:text-white/80'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Auctioneer Log</span>
            </button>
            <span className="text-white/20">·</span>
            <button
              type="button"
              onClick={() => setFeedMode('CHAT')}
              className={`text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                feedMode === 'CHAT' ? 'text-[#F59E0B]' : 'text-white/45 hover:text-white/80'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Room Chat</span>
              {roomChat.length > 0 && (
                <span className="font-mono text-[10px] text-white/60">({roomChat.length})</span>
              )}
            </button>
          </div>
        </div>

        {/* Log / Chat Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3.5 py-2.5 space-y-1.5 no-scrollbar min-h-0">
          {feedMode === 'LOG' ? (
            systemFeed.length === 0 ? (
              <p className="text-xs font-body text-white/35 py-4 text-center">
                Waiting for opening bids…
              </p>
            ) : (
              systemFeed.map((entry) => {
                const isSold = entry.message.startsWith('SOLD');
                const isUnsold = entry.message.startsWith('UNSOLD');
                const isOut = entry.message.includes('stepped out');
                const isRtm = entry.message.includes('RTM');
                return (
                  <div
                    key={entry.id}
                    className="flex items-baseline justify-between gap-2 text-xs font-body py-1 border-b border-white/[0.04] last:border-0"
                  >
                    <span
                      className={`leading-snug ${
                        isSold
                          ? 'text-[#10B981] font-semibold'
                          : isUnsold
                          ? 'text-[#EF4444]'
                          : isRtm
                          ? 'text-[#F59E0B] font-semibold'
                          : isOut
                          ? 'text-white/45'
                          : 'text-white/85'
                      }`}
                    >
                      {entry.message}
                    </span>
                    <span className="text-[10px] font-mono text-white/30 tabular-nums shrink-0">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                );
              })
            )
          ) : (
            roomChat.length === 0 ? (
              <p className="text-xs font-body text-white/35 py-4 text-center">
                No room messages yet. Send a quick reaction below.
              </p>
            ) : (
              roomChat.map((msg) => {
                const isMine = msg.teamId === myTeamId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] font-body text-white/45 mb-0.5">
                      {msg.teamAbbr ? `${msg.teamAbbr} · ` : ''}{msg.senderName}
                    </span>
                    <div
                      className={`px-2.5 py-1 rounded-lg text-xs font-body max-w-[88%] ${
                        isMine
                          ? 'bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-white'
                          : 'bg-[#0B0E14]/80 border border-white/[0.08] text-white/85'
                      }`}
                    >
                      {msg.message}
                    </div>
                  </div>
                );
              })
            )
          )}
          <div ref={logEndRef} />
        </div>

        {/* Quick Reactions & Chat Input */}
        {feedMode === 'CHAT' && (
          <div className="relative z-10 px-2.5 py-2 border-t border-white/[0.08] bg-[#0B0E14]/60 space-y-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onSendChat(emoji, 'REACTION')}
                  className="px-2 py-0.5 rounded bg-[#131822] hover:bg-white/[0.08] border border-white/[0.08] text-xs cursor-pointer active:scale-95"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmitChat} className="flex gap-1.5">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Message room…"
                className="flex-1 bg-[#131822] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-white/35 focus:outline-none focus:border-[#F59E0B]/50 font-body"
              />
              <button
                type="submit"
                disabled={!chatText.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-[#F59E0B] text-[#0B0E14] disabled:opacity-35 cursor-pointer active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* BOTTOM HALF: Your Franchise's Live Lineup & Role Balance */}
      <div className="war-room-card rounded-xl flex flex-col flex-[1.1] min-h-0 overflow-hidden">
        <div className="war-room-grain absolute inset-0 z-0" aria-hidden="true" />

        <div className="relative z-10 px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-white block truncate">
              {myTeam ? `${myTeam.teamConfig.shortName} Squad` : 'Spectator View'}
            </span>
            <span className="text-[11px] font-body text-white/45 tabular-nums">
              {squad.length}/{formatConfig.maxSquad} Players · {formatConfig.playingSquadCount}-Player Lineup
            </span>
          </div>
          {myTeam && (
            <div className="text-right shrink-0">
              <span className="block text-[10px] font-body uppercase tracking-wider text-white/40">
                Purse
              </span>
              <span className="font-display font-bold text-lg text-[#10B981] tabular-nums leading-none">
                {formatCurrencyCr(myTeam.remainingPurse)}
              </span>
            </div>
          )}
        </div>

        {/* Role Balance Strip */}
        <div className="relative z-10 px-3.5 py-2 border-b border-white/[0.06] bg-[#0B0E14]/50 shrink-0 space-y-1.5">
          <div className="grid grid-cols-5 gap-1.5 text-center font-body">
            <div
              className={`border rounded py-1 ${
                validation.batsmenCount < validation.minBatsmen
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
                  : 'bg-[#131822] border-white/[0.06] text-white'
              }`}
            >
              <span className="block text-[9px] opacity-70">BAT</span>
              <span className="text-xs font-bold tabular-nums">
                {validation.batsmenCount}/{validation.minBatsmen}+
              </span>
            </div>
            <div
              className={`border rounded py-1 ${
                validation.wicketKeepersCount < validation.minWicketKeepers
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
                  : 'bg-[#131822] border-white/[0.06] text-white'
              }`}
            >
              <span className="block text-[9px] opacity-70">WK</span>
              <span className="text-xs font-bold tabular-nums">
                {validation.wicketKeepersCount}/{validation.minWicketKeepers}+
              </span>
            </div>
            <div
              className={`border rounded py-1 ${
                validation.allRoundersCount < validation.minAllRounders
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
                  : 'bg-[#131822] border-white/[0.06] text-white'
              }`}
            >
              <span className="block text-[9px] opacity-70">AR</span>
              <span className="text-xs font-bold tabular-nums">
                {validation.allRoundersCount}/{validation.minAllRounders}+
              </span>
            </div>
            <div
              className={`border rounded py-1 ${
                validation.bowlersCount < validation.minBowlers
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
                  : 'bg-[#131822] border-white/[0.06] text-white'
              }`}
            >
              <span className="block text-[9px] opacity-70">BOWL</span>
              <span className="text-xs font-bold tabular-nums">
                {validation.bowlersCount}/{validation.minBowlers}+
              </span>
            </div>
            <div
              className={`border rounded py-1 ${
                validation.overseasCount > validation.maxSquadOverseas
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
                  : 'bg-[#131822] border-white/[0.06] text-white'
              }`}
            >
              <span className="block text-[9px] opacity-70">OS</span>
              <span className="text-xs font-bold tabular-nums">
                {validation.overseasCount}/{validation.maxSquadOverseas}
              </span>
            </div>
          </div>

          {validation.warnings.length > 0 ? (
            <div className="flex items-center gap-1.5 text-[11px] font-body text-[#F59E0B] truncate">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{validation.warnings[0]}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] font-body text-[#10B981]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Balanced lineup requirements met</span>
            </div>
          )}
        </div>

        {/* Acquired Squad Roster */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3 py-2 space-y-1 no-scrollbar min-h-0">
          {squad.length === 0 ? (
            <p className="text-xs font-body text-white/35 py-6 text-center">
              No players signed yet. Bid to build your squad.
            </p>
          ) : (
            squad.map((p) => (
              <button
                key={p.playerId}
                type="button"
                onClick={() => onInspectPlayer && onInspectPlayer(p)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0B0E14]/65 hover:bg-white/[0.06] border border-white/[0.06] text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-white truncate font-body">
                    {p.name}
                  </span>
                  <span className="block text-[10px] text-white/45 font-body">
                    {p.role.replace('_', ' ')} · {p.isIndian ? 'IND' : 'OS'}
                  </span>
                </div>
                <span className="font-display font-bold text-sm text-[#10B981] tabular-nums shrink-0">
                  {formatCurrencyCr(p.price)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
