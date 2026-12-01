/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useAuctionEngine } from './hooks/useAuctionEngine';
import { Navbar } from './components/Navbar';
import { RulesModal } from './components/RulesModal';
import { TeamSelector } from './components/TeamSelector';
import { LobbyView } from './components/LobbyView';
import { WarRoomFranchisesRail } from './components/WarRoomFranchisesRail';
import { WarRoomCenterPodium } from './components/WarRoomCenterPodium';
import { WarRoomRightRail } from './components/WarRoomRightRail';
import { RtmDramaModal } from './components/RtmDramaModal';
import { ResultsView } from './components/ResultsView';
import { MultiplayerJoinModal } from './components/MultiplayerJoinModal';
import { UserProfileModal } from './components/UserProfileModal';
import { PlayerCatalogModal } from './components/PlayerCatalogModal';
import { PlayerStatsModal } from './components/PlayerStatsModal';
import { ScoutingModal } from './components/ScoutingModal';
import { AchievementsModal } from './components/AchievementsModal';
import { PLAYERS_POOL } from './data/players';
import { TeamId, AuctionSessionFormat, PurchasedPlayer, PlayerData, AuctionPlayer } from './types/auction';
import { Gavel, Shield, Users, Sparkles } from 'lucide-react';
import { getNextRequiredBidLakhs } from './data/config';
import { achievementManager, Achievement } from './utils/achievements';

type MobileWarRoomTab = 'PODIUM' | 'TEAMS' | 'FEED_SQUAD';

export default function App() {
  const {
    roomState,
    gameMode,
    squadConstraints,
    mySessionId,
    myTeamId,
    myTeam,
    teams,
    currentPlayer,
    currentBid,
    highestBidderTeamId,
    highestBidderName,
    bidHistory,
    countdownSeconds,
    soldOverlayData,
    isSoundEnabled,
    toggleSound,
    canTeamBid,
    startSinglePlayer,
    createMultiplayerRoom,
    joinMultiplayerRoom,
    claimTeamInLobby,
    startAuction,
    placeBid,
    passLot,
    respondRtmPrompt,
    submitRtmCounter,
    respondRtmDecision,
    sendChat,
    restartAuction,
    leaveRoom,
    concludeAuction
  } = useAuctionEngine();

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isPlayersModalOpen, setIsPlayersModalOpen] = useState(false);
  const [isMultiplayerModalOpen, setIsMultiplayerModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isScoutingOpen, setIsScoutingOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [inspectedPlayer, setInspectedPlayer] = useState<{
    player: PlayerData | AuctionPlayer;
    lotNumber?: number;
    liveStatus?: { status: string; teamId?: string; soldPrice?: number } | null;
  } | null>(null);

  const [latestAchievementToast, setLatestAchievementToast] = useState<Achievement | null>(null);
  const [achievementsList, setAchievementsList] = useState<Achievement[]>(() => achievementManager.getAchievements());
  const [mobileTab, setMobileTab] = useState<MobileWarRoomTab>('PODIUM');
  const [savedLineupIds, setSavedLineupIds] = useState<string[] | null>(null);
  const [savedLineupLocked, setSavedLineupLocked] = useState(false);

  const resetLineupState = () => {
    setSavedLineupIds(null);
    setSavedLineupLocked(false);
  };

  // Track achievements unlock events
  useEffect(() => {
    const unsub = achievementManager.subscribe((ach) => {
      setLatestAchievementToast(ach);
      setAchievementsList(achievementManager.getAchievements());
      const timer = setTimeout(() => {
        setLatestAchievementToast((curr) => (curr?.id === ach.id ? null : curr));
      }, 4500);
      return () => clearTimeout(timer);
    });
    return unsub;
  }, []);

  // Evaluate purchases for achievements when player is sold to my team
  useEffect(() => {
    if (
      soldOverlayData?.winnerTeam &&
      myTeam &&
      soldOverlayData.winnerTeam.teamId === myTeam.teamId &&
      soldOverlayData.player
    ) {
      achievementManager.evaluatePurchase(
        soldOverlayData.player,
        soldOverlayData.soldPrice,
        myTeam,
        bidHistory.length
      );
    }
  }, [soldOverlayData?.player?.id, soldOverlayData?.soldPrice]);

  // Spacebar-to-Bid during live auction; M to Mute/Unmute SFX
  const handleSpacebarBid = useCallback(() => {
    const isLiveAuction = roomState.status === 'AUCTION' || roomState.status === 'ACTIVE';
    const isBiddingOrReveal = roomState.auctionState === 'BIDDING' || roomState.auctionState === 'PLAYER_REVEAL';
    if (!isLiveAuction || !isBiddingOrReveal || !currentPlayer || !myTeam) return;
    if (highestBidderTeamId === myTeam.teamId) return;
    if (myTeam.squad.length >= squadConstraints.maxSquad) return;

    const nextAmount = getNextRequiredBidLakhs(currentBid, currentPlayer.basePrice);
    const validation = canTeamBid(myTeam.teamId, nextAmount);
    if (validation.canBid) {
      placeBid(nextAmount);
    }
  }, [
    roomState.status,
    roomState.auctionState,
    currentPlayer,
    myTeam,
    highestBidderTeamId,
    squadConstraints.maxSquad,
    currentBid,
    canTeamBid,
    placeBid
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        const isLiveAuction = roomState.status === 'AUCTION' || roomState.status === 'ACTIVE';
        if (isLiveAuction && !isRulesOpen && !isPlayersModalOpen && !isScoutingOpen && !inspectedPlayer) {
          e.preventDefault();
          handleSpacebarBid();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    roomState.status,
    isRulesOpen,
    isPlayersModalOpen,
    isScoutingOpen,
    inspectedPlayer,
    handleSpacebarBid,
    toggleSound
  ]);

  const handleCreateRoom = (username: string, teamId: TeamId, format?: AuctionSessionFormat) => {
    createMultiplayerRoom(username, teamId, format);
    setIsMultiplayerModalOpen(false);
  };

  const handleJoinRoom = (roomCode: string, username: string) => {
    const success = joinMultiplayerRoom(roomCode, username);
    if (success) {
      setIsMultiplayerModalOpen(false);
    } else {
      alert('Room not found! Please check the 6-character room code.');
    }
  };

  const handleInspectPurchasedPlayer = (purchased: PurchasedPlayer) => {
    const found =
      roomState.players.find((p) => p.id === purchased.playerId) ||
      PLAYERS_POOL.find((p) => p.id === purchased.playerId);
    if (!found) return;
    setInspectedPlayer({
      player: found,
      lotNumber: 'sequence' in found ? found.sequence : undefined,
      liveStatus: {
        status: 'SOLD',
        teamId: myTeamId,
        soldPrice: purchased.price
      }
    });
  };

  const handleInspectCurrentPlayer = () => {
    if (!currentPlayer) return;
    setInspectedPlayer({
      player: currentPlayer,
      lotNumber: currentPlayer.sequence,
      liveStatus: {
        status: roomState.auctionState === 'SOLD' ? 'SOLD' : roomState.auctionState === 'UNSOLD' ? 'UNSOLD' : 'LIVE',
        teamId: highestBidderTeamId || undefined,
        soldPrice: currentBid || undefined
      }
    });
  };

  const isLiveAuction = roomState.status === 'AUCTION' || roomState.status === 'ACTIVE';
  const showRtmModal =
    isLiveAuction &&
    Boolean(roomState.rtmState) &&
    (roomState.auctionState === 'RTM_PROMPT' ||
      roomState.auctionState === 'RTM_COUNTER' ||
      roomState.auctionState === 'RTM_DECISION');

  return (
    <div className="h-screen overflow-hidden bg-[#0B0E14] text-[#F3F4F6] flex flex-col font-body selection:bg-[#F59E0B] selection:text-[#0B0E14] relative">
      {/* Header */}
      <Navbar
        isSoundEnabled={isSoundEnabled}
        onToggleSound={toggleSound}
        onOpenRules={() => setIsRulesOpen(true)}
        onOpenPlayers={() => setIsPlayersModalOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAchievements={() => setIsAchievementsOpen(true)}
        roomCode={roomState.roomCode}
        myTeam={myTeam}
        onLeave={roomState.status !== 'HOME' ? () => { resetLineupState(); leaveRoom(); } : undefined}
        onConcludeAuction={isLiveAuction ? concludeAuction : undefined}
      />

      {/* Main Viewport Container */}
      <main className="h-[calc(100vh-3.5rem)] flex-1 flex flex-col relative z-10 overflow-hidden min-h-0">
        {roomState.status === 'HOME' && (
          <TeamSelector
            onStartSinglePlayer={(username, teamId, format) => {
              resetLineupState();
              startSinglePlayer(username, teamId, format);
            }}
            onCreateMultiplayerRoom={(username, teamId, format) => {
              resetLineupState();
              createMultiplayerRoom(username, teamId, format);
            }}
            onJoinMultiplayerRoom={(roomCode, username) => {
              resetLineupState();
              const success = joinMultiplayerRoom(roomCode, username);
              if (!success) {
                alert('Room not found! Please check the 6-character room code.');
              }
            }}
            onGoToMultiplayer={() => setIsMultiplayerModalOpen(true)}
            onOpenPlayers={() => setIsPlayersModalOpen(true)}
            onOpenRules={() => setIsRulesOpen(true)}
          />
        )}

        {roomState.status === 'LOBBY' && (
          <LobbyView
            roomState={roomState}
            mySessionId={mySessionId}
            onSelectTeam={claimTeamInLobby}
            onStartAuction={startAuction}
            onLeaveRoom={leaveRoom}
            onOpenPlayers={() => setIsPlayersModalOpen(true)}
          />
        )}

        {isLiveAuction && (
          <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden relative">
            {/* Subtle Stadium Dimming Vignette during Bidding War */}
            {roomState.biddingWar?.active && (
              <div
                className="absolute inset-0 pointer-events-none z-0 shadow-[inset_0_0_160px_rgba(245,158,11,0.22)] transition-opacity duration-500"
                aria-hidden="true"
              />
            )}

            {/* DESKTOP ASYMMETRIC WAR ROOM (24% Left Rail / 48% Center Podium / 28% Right Rail) */}
            <div className="hidden lg:grid lg:grid-cols-[24fr_48fr_28fr] gap-3 p-3 flex-1 min-h-0 max-w-[1800px] w-full mx-auto relative z-10">
              <WarRoomFranchisesRail
                teams={teams}
                highestBidderTeamId={highestBidderTeamId}
                myTeamId={myTeamId}
                passedTeamIds={roomState.passedTeamIds}
                gameMode={gameMode}
              />

              <WarRoomCenterPodium
                auctionState={roomState.auctionState}
                player={currentPlayer}
                playersPool={roomState.players}
                currentPlayerIndex={roomState.currentPlayerIndex}
                currentBid={currentBid}
                highestBidderTeamId={highestBidderTeamId}
                highestBidderName={highestBidderName}
                biddingEndsAt={roomState.biddingEndsAt}
                countdownSeconds={countdownSeconds}
                myTeam={myTeam}
                passedTeamIds={roomState.passedTeamIds}
                isAcceleratedRound={roomState.isAcceleratedRound}
                biddingWar={roomState.biddingWar}
                maxSquad={squadConstraints.maxSquad}
                canTeamBid={canTeamBid}
                onPlaceBid={placeBid}
                onPassLot={passLot}
                onOpenScouting={() => setIsScoutingOpen(true)}
                onOpenFullStats={handleInspectCurrentPlayer}
              />

              <WarRoomRightRail
                chatMessages={roomState.chatMessages || []}
                onSendChat={sendChat}
                myTeam={myTeam}
                myTeamId={myTeamId}
                gameMode={gameMode}
                onInspectPlayer={handleInspectPurchasedPlayer}
              />
            </div>

            {/* MOBILE WAR ROOM + TABBED BOTTOM DRAWER (< lg) */}
            <div className="flex lg:hidden flex-col flex-1 min-h-0 relative z-10">
              <div className="flex-1 min-h-0 p-2.5 overflow-hidden">
                {mobileTab === 'PODIUM' && (
                  <WarRoomCenterPodium
                    auctionState={roomState.auctionState}
                    player={currentPlayer}
                    playersPool={roomState.players}
                    currentPlayerIndex={roomState.currentPlayerIndex}
                    currentBid={currentBid}
                    highestBidderTeamId={highestBidderTeamId}
                    highestBidderName={highestBidderName}
                    biddingEndsAt={roomState.biddingEndsAt}
                    countdownSeconds={countdownSeconds}
                    myTeam={myTeam}
                    passedTeamIds={roomState.passedTeamIds}
                    isAcceleratedRound={roomState.isAcceleratedRound}
                    biddingWar={roomState.biddingWar}
                    maxSquad={squadConstraints.maxSquad}
                    canTeamBid={canTeamBid}
                    onPlaceBid={placeBid}
                    onPassLot={passLot}
                    onOpenScouting={() => setIsScoutingOpen(true)}
                    onOpenFullStats={handleInspectCurrentPlayer}
                  />
                )}

                {mobileTab === 'TEAMS' && (
                  <WarRoomFranchisesRail
                    teams={teams}
                    highestBidderTeamId={highestBidderTeamId}
                    myTeamId={myTeamId}
                    passedTeamIds={roomState.passedTeamIds}
                    gameMode={gameMode}
                  />
                )}

                {mobileTab === 'FEED_SQUAD' && (
                  <WarRoomRightRail
                    chatMessages={roomState.chatMessages || []}
                    onSendChat={sendChat}
                    myTeam={myTeam}
                    myTeamId={myTeamId}
                    gameMode={gameMode}
                    onInspectPlayer={handleInspectPurchasedPlayer}
                  />
                )}
              </div>

              {/* Mobile Tabbed Bottom Drawer Bar */}
              <nav className="shrink-0 bg-[#131822] border-t border-white/[0.08] px-3 py-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileTab('PODIUM')}
                  className={`flex-1 py-2 px-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                    mobileTab === 'PODIUM'
                      ? 'bg-[#F59E0B] text-[#0B0E14]'
                      : 'bg-[#0B0E14]/70 text-white/65 border border-white/[0.06]'
                  }`}
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>Podium</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileTab('TEAMS')}
                  className={`flex-1 py-2 px-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                    mobileTab === 'TEAMS'
                      ? 'bg-[#F59E0B] text-[#0B0E14]'
                      : 'bg-[#0B0E14]/70 text-white/65 border border-white/[0.06]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Teams ({Object.keys(teams).length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileTab('FEED_SQUAD')}
                  className={`flex-1 py-2 px-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                    mobileTab === 'FEED_SQUAD'
                      ? 'bg-[#F59E0B] text-[#0B0E14]'
                      : 'bg-[#0B0E14]/70 text-white/65 border border-white/[0.06]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>
                    Squad ({myTeam ? myTeam.squad.length : 0}/{squadConstraints.maxSquad})
                  </span>
                </button>
              </nav>
            </div>
          </div>
        )}

        {(roomState.status === 'RESULTS' || roomState.status === 'COMPLETED') && (
          <ResultsView
            teams={teams}
            format={roomState.format}
            myTeamId={myTeamId}
            completionReason={roomState.completionReason}
            savedSelectedIds={savedLineupIds}
            savedLineupLocked={savedLineupLocked}
            onConfirmLineup={(ids) => {
              setSavedLineupIds(ids);
              setSavedLineupLocked(true);
            }}
            onEditLineup={() => setSavedLineupLocked(false)}
            onRestartAuction={() => {
              resetLineupState();
              restartAuction();
            }}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        )}
      </main>

      {/* RTM Split-Screen Drama Modal */}
      {showRtmModal && roomState.rtmState && (
        <RtmDramaModal
          rtmState={roomState.rtmState}
          teams={teams}
          myTeamId={myTeamId}
          onRespondPrompt={respondRtmPrompt}
          onSubmitCounter={submitRtmCounter}
          onRespondDecision={respondRtmDecision}
        />
      )}

      {/* Inspect Player Full Stats Modal (OVR remains sealed during live auction) */}
      <PlayerStatsModal
        player={inspectedPlayer?.player || null}
        isOpen={Boolean(inspectedPlayer)}
        onClose={() => setInspectedPlayer(null)}
        canonicalLotNumber={inspectedPlayer?.lotNumber}
        hideOverallPoints={isLiveAuction}
        liveStatus={inspectedPlayer?.liveStatus}
      />

      {/* Official IPL Auction Rules Modal */}
      <RulesModal
        isOpen={isRulesOpen}
        onClose={() => setIsRulesOpen(false)}
      />

      {/* Official Master Player Pool Register Modal */}
      <PlayerCatalogModal
        isOpen={isPlayersModalOpen}
        onClose={() => setIsPlayersModalOpen(false)}
        roomState={roomState}
      />

      {/* Multiplayer Join / Create Room Modal */}
      <MultiplayerJoinModal
        isOpen={isMultiplayerModalOpen}
        onClose={() => setIsMultiplayerModalOpen(false)}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
      />

      {/* User Career Profile, Stats & Firestore Tournament History Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      {/* Smart Scouting, Role Fit & Player Comparison Modal */}
      <ScoutingModal
        isOpen={isScoutingOpen}
        onClose={() => setIsScoutingOpen(false)}
        player={currentPlayer}
        myTeam={myTeam}
      />

      {/* Career Trophy Cabinet & Achievements Modal */}
      <AchievementsModal
        isOpen={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
        achievements={achievementsList}
      />

      {/* Achievement Unlocked Toast Notification */}
      {latestAchievementToast && (
        <div className="fixed bottom-5 right-5 z-50 war-room-card border border-[#F59E0B]/40 p-3.5 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300 max-w-sm">
          <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center text-xl shrink-0">
            {latestAchievementToast.icon}
          </div>
          <div className="min-w-0 flex-1 font-body">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#10B981]">
                Achievement Unlocked
              </span>
            </div>
            <h4 className="text-sm font-bold text-white font-display tracking-tight truncate">
              {latestAchievementToast.title}
            </h4>
            <p className="text-xs text-white/65 leading-snug">
              {latestAchievementToast.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
