import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, TeamId } from '../types/auction';
import { MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';

interface AuctionChatProps {
  chatMessages: ChatMessage[];
  onSendChat: (message: string, type?: 'CHAT' | 'REACTION' | 'SYSTEM') => void;
  myTeamId?: TeamId;
  myTeamName?: string;
}

const QUICK_REACTIONS = [
  { emoji: '🔥', label: 'War' },
  { emoji: '💰', label: 'Overpriced' },
  { emoji: '😱', label: 'Steal!' },
  { emoji: '👏', label: 'Great Buy' },
  { emoji: '🎯', label: 'Target' }
];

export const AuctionChat: React.FC<AuctionChatProps> = ({
  chatMessages,
  onSendChat,
  myTeamId,
  myTeamName
}) => {
  const [inputText, setInputText] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isExpanded) {
      scrollToBottom();
    }
  }, [chatMessages, isExpanded]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendChat(inputText.trim(), 'CHAT');
    setInputText('');
  };

  const handleReactionClick = (emoji: string, label: string) => {
    onSendChat(`${emoji} ${label}`, 'REACTION');
  };

  const lastMessage = chatMessages[chatMessages.length - 1];

  return (
    <div className="bg-[#12141c]/75 backdrop-blur-2xl border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col shadow-lg transition-all shrink-0">
      {/* Top Bar with Reactions & Toggle */}
      <div className="px-3 py-2 bg-white/[0.02] flex items-center justify-between gap-2 select-none border-b border-white/[0.04]">
        {/* Quick Reactions */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1">
          <span className="text-[10px] font-semibold text-white/40 tracking-wider uppercase flex-shrink-0 font-body">
            Reactions:
          </span>
          {QUICK_REACTIONS.map((r) => (
            <button
              key={r.label}
              onClick={() => handleReactionClick(r.emoji, r.label)}
              className="px-2.5 py-1 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-full text-xs font-medium text-white/90 flex items-center gap-1.5 transition-all flex-shrink-0 apple-press cursor-pointer font-body"
            >
              <span>{r.emoji}</span>
              <span className="text-[10px] text-white/60">{r.label}</span>
            </button>
          ))}
        </div>

        {/* Chat Drawer Toggle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="px-3 py-1 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] rounded-full text-white text-[11px] font-medium flex items-center gap-1.5 flex-shrink-0 transition-all cursor-pointer apple-press font-body"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#0077ED]" />
          <span>Chat</span>
          {chatMessages.length > 0 && (
            <span className="bg-[#0077ED] text-white text-[9px] px-1.5 py-0.2 rounded-full font-mono tabular-nums">
              {chatMessages.length}
            </span>
          )}
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Collapsed Preview Pill (shows last message if collapsed) */}
      {!isExpanded && lastMessage && (
        <div
          onClick={() => setIsExpanded(true)}
          className="px-3.5 py-1.5 bg-black/30 border-t border-white/[0.04] text-[11px] text-white/60 flex items-center gap-2 truncate cursor-pointer hover:text-white transition-colors font-body"
        >
          <span className="font-semibold text-[#0077ED] truncate max-w-[90px]">
            {lastMessage.senderName}:
          </span>
          <span className="truncate text-white/80">{lastMessage.message}</span>
        </div>
      )}

      {/* Expanded Chat Drawer */}
      {isExpanded && (
        <div className="flex flex-col h-36 sm:h-44 border-t border-white/[0.06]">
          {/* Messages list */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2 text-xs font-body no-scrollbar">
            {chatMessages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-white/35 text-[11px] font-body italic">
                No chat messages yet. Tap a reaction above or type below!
              </div>
            ) : (
              chatMessages.map((msg) => {
                const isSystem = msg.type === 'SYSTEM';
                const isMyMessage = msg.senderName === myTeamName || msg.teamId === myTeamId;

                if (isSystem) {
                  return (
                    <div
                      key={msg.id}
                      className="text-center py-1 px-3 rounded-full bg-white/[0.04] border border-white/[0.06] text-white/60 text-[10px] font-body"
                    >
                      {msg.message}
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {msg.teamAbbr && (
                        <span className="text-[8px] font-bold bg-white/10 text-white/80 px-1.5 py-0.2 rounded-full font-mono">
                          {msg.teamAbbr}
                        </span>
                      )}
                      <span className="text-[10px] font-medium text-white/50">
                        {msg.senderName}
                      </span>
                    </div>
                    <div
                      className={`px-3 py-1.5 rounded-2xl max-w-[85%] text-xs font-body ${
                        msg.type === 'REACTION'
                          ? 'bg-[#FF9F0A]/15 border border-[#FF9F0A]/30 text-[#FF9F0A] font-semibold'
                          : isMyMessage
                          ? 'bg-[#0077ED] text-white font-medium shadow-sm'
                          : 'bg-white/10 border border-white/10 text-white/90'
                      }`}
                    >
                      {msg.message}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat input box */}
          <form onSubmit={handleSubmit} className="p-2 bg-white/[0.02] border-t border-white/[0.06] flex gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Send message to room..."
              className="flex-1 bg-white/[0.06] border border-white/[0.1] rounded-full px-3.5 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-white/30 font-body transition-colors"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="w-8 h-8 rounded-full bg-[#0077ED] hover:bg-[#1A86F4] disabled:opacity-30 text-white flex items-center justify-center transition-all cursor-pointer apple-press shadow-sm shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
