import React, { useEffect, useState } from 'react';
import { RtmState, RoomTeam, TeamId } from '../types/auction';
import { formatCurrencyCr } from '../data/config';
import { getPlayerPhotoUrl, generatePlayerAvatarSvg } from '../data/playerPhotos';
import { getTeamSpotlightColor } from '../data/rtm';
import { TEAMS } from '../data/teams';
import { ShieldCheck, ArrowUpRight, XCircle } from 'lucide-react';

interface RtmDramaModalProps {
  rtmState: RtmState;
  teams: Record<TeamId, RoomTeam>;
  myTeamId?: TeamId;
  onRespondPrompt: (useRtm: boolean) => void;
  onSubmitCounter: (counterBidLakhs: number) => void;
  onRespondDecision: (acceptMatch: boolean) => void;
}

export const RtmDramaModal: React.FC<RtmDramaModalProps> = ({
  rtmState,
  teams,
  myTeamId,
  onRespondPrompt,
  onSubmitCounter,
  onRespondDecision,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(Math.max(0, rtmState.endsAt - Date.now()));

  useEffect(() => {
    let rafId: number;
    const tick = () => {
      setRemainingMs(Math.max(0, rtmState.endsAt - Date.now()));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [rtmState.endsAt]);

  const prevTeam = teams[rtmState.previousTeamId];
  const winTeam = teams[rtmState.winningTeamId];
  const prevConfig = TEAMS[rtmState.previousTeamId];
  const winConfig = TEAMS[rtmState.winningTeamId];
  const prevColor = getTeamSpotlightColor(rtmState.previousTeamId);
  const winColor = getTeamSpotlightColor(rtmState.winningTeamId);

  const isMyPrevTeam = myTeamId === rtmState.previousTeamId;
  const isMyWinTeam = myTeamId === rtmState.winningTeamId;
  const secondsLeft = (remainingMs / 1000).toFixed(1);
  const winMaxPurse = winTeam?.remainingPurse || rtmState.originalBidLakhs;

  const counterOptions = [
    rtmState.originalBidLakhs,
    rtmState.originalBidLakhs + 50,
    rtmState.originalBidLakhs + 100,
    rtmState.originalBidLakhs + 200,
  ].filter((amt, idx) => idx === 0 || amt <= winMaxPurse);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/85 backdrop-blur-md">
      <div className="war-room-card w-full max-w-2xl rounded-xl overflow-hidden shadow-2xl border border-[#F59E0B]/40">
        <div className="war-room-grain absolute inset-0 z-0" aria-hidden="true" />

        {/* Header Strip */}
        <div className="relative z-10 px-5 py-3 border-b border-white/[0.08] flex items-center justify-between bg-[#0B0E14]/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
            <span className="font-display font-extrabold text-base uppercase tracking-wider text-[#F59E0B]">
              Right to Match (RTM) Showdown
            </span>
          </div>
          <span
            className={`font-timer font-extrabold text-lg tabular-nums ${
              remainingMs <= 3000 ? 'text-[#EF4444]' : 'text-white'
            }`}
          >
            {secondsLeft}s
          </span>
        </div>

        {/* Split-Screen Rivalry Showcase */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4 p-5">
          {/* Left: Previous Franchise */}
          <div
            className="rounded-xl p-4 bg-[#0B0E14]/75 border text-center"
            style={{ borderColor: `${prevColor}55` }}
          >
            <span className="text-[10px] font-body uppercase tracking-wider text-white/50 block">
              Original Franchise
            </span>
            <div
              className="w-12 h-12 rounded-lg mx-auto my-2 flex items-center justify-center font-display font-extrabold text-lg text-white border border-white/15"
              style={{ backgroundColor: prevConfig.primaryColor }}
            >
              {prevConfig.abbr}
            </div>
            <h3 className="font-display font-bold text-lg text-white uppercase">
              {prevConfig.shortName}
            </h3>
            <p className="text-xs font-body text-white/55 tabular-nums mt-0.5">
              RTM Cards Left: <strong className="text-white">{prevTeam?.rtmRemaining ?? 0}</strong>
            </p>
          </div>

          {/* Center: Contested Player */}
          <div className="flex flex-col items-center text-center px-2">
            <img
              src={getPlayerPhotoUrl(rtmState.player)}
              alt={rtmState.player.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = generatePlayerAvatarSvg(rtmState.player);
              }}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-xl object-cover object-top border border-white/15 shadow-lg"
            />
            <span className="font-display font-extrabold text-xl text-white uppercase mt-2">
              {rtmState.player.name}
            </span>
            <span className="text-[11px] font-body text-white/55">
              {rtmState.player.role.replace('_', ' ')}
            </span>
            <div className="mt-2 font-display font-black text-2xl text-[#F59E0B] tabular-nums">
              {formatCurrencyCr(
                rtmState.stage === 'FINAL_DECISION'
                  ? rtmState.finalCounterLakhs
                  : rtmState.originalBidLakhs
              )}
            </div>
          </div>

          {/* Right: Winning Bidder */}
          <div
            className="rounded-xl p-4 bg-[#0B0E14]/75 border text-center"
            style={{ borderColor: `${winColor}55` }}
          >
            <span className="text-[10px] font-body uppercase tracking-wider text-white/50 block">
              Winning Bidder
            </span>
            <div
              className="w-12 h-12 rounded-lg mx-auto my-2 flex items-center justify-center font-display font-extrabold text-lg text-white border border-white/15"
              style={{ backgroundColor: winConfig.primaryColor }}
            >
              {winConfig.abbr}
            </div>
            <h3 className="font-display font-bold text-lg text-white uppercase">
              {winConfig.shortName}
            </h3>
            <p className="text-xs font-body text-white/55 tabular-nums mt-0.5">
              Bid: <strong className="text-[#10B981]">{formatCurrencyCr(rtmState.originalBidLakhs)}</strong>
            </p>
          </div>
        </div>

        {/* Interactive Stage Action Footer */}
        <div className="relative z-10 px-5 py-4 border-t border-white/[0.08] bg-[#0B0E14]/90">
          {rtmState.stage === 'PROMPT_USE' && (
            isMyPrevTeam ? (
              <div className="space-y-2.5 text-center">
                <p className="text-xs font-body text-white/75">
                  Exercise your Right to Match card? {winConfig.shortName} will get one chance to raise their final price.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onRespondPrompt(true)}
                    className="px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-[#0B0E14] font-display font-extrabold text-base uppercase tracking-wide cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Exercise RTM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondPrompt(false)}
                    className="px-5 py-2.5 rounded-lg bg-[#131822] hover:bg-white/[0.08] border border-white/[0.12] text-white/80 font-display font-bold text-base uppercase tracking-wide cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Let Go</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs font-body text-white/70 text-center">
                Waiting for {prevConfig.shortName} to decide on using their RTM card…
              </p>
            )
          )}

          {rtmState.stage === 'WINNING_COUNTER' && (
            isMyWinTeam ? (
              <div className="space-y-2.5 text-center">
                <p className="text-xs font-body text-white/75">
                  {prevConfig.shortName} triggered RTM! Set your final counter-price:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {counterOptions.map((amt, idx) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onSubmitCounter(amt)}
                      className={`px-4 py-2 rounded-lg font-display font-bold text-base uppercase tracking-wide cursor-pointer active:scale-95 flex items-center gap-1 ${
                        idx === 0
                          ? 'bg-[#131822] hover:bg-white/[0.08] border border-white/[0.15] text-white'
                          : 'bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-[#0B0E14]'
                      }`}
                    >
                      {idx > 0 && <ArrowUpRight className="w-4 h-4" />}
                      <span>{idx === 0 ? `Keep ${formatCurrencyCr(amt)}` : formatCurrencyCr(amt)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs font-body text-white/70 text-center">
                RTM triggered by {prevConfig.shortName}! {winConfig.shortName} is setting a final counter-price…
              </p>
            )
          )}

          {rtmState.stage === 'FINAL_DECISION' && (
            isMyPrevTeam ? (
              <div className="space-y-2.5 text-center">
                <p className="text-xs font-body text-white/75">
                  {winConfig.shortName} set a final counter-price of{' '}
                  <strong className="text-[#F59E0B]">{formatCurrencyCr(rtmState.finalCounterLakhs)}</strong>. Match to sign {rtmState.player.name}?
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={(prevTeam?.remainingPurse || 0) < rtmState.finalCounterLakhs}
                    onClick={() => onRespondDecision(true)}
                    className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#10B981]/90 text-[#0B0E14] font-display font-extrabold text-base uppercase tracking-wide cursor-pointer active:scale-95 disabled:opacity-40"
                  >
                    Match {formatCurrencyCr(rtmState.finalCounterLakhs)}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondDecision(false)}
                    className="px-5 py-2.5 rounded-lg bg-[#131822] hover:bg-[#EF4444]/15 border border-white/[0.12] hover:border-[#EF4444]/40 text-white/85 font-display font-bold text-base uppercase tracking-wide cursor-pointer active:scale-95"
                  >
                    Decline RTM
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs font-body text-white/70 text-center">
                {winConfig.shortName} countered at {formatCurrencyCr(rtmState.finalCounterLakhs)} — awaiting {prevConfig.shortName}'s final call…
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
};
