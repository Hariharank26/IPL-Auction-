import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  AuctionPlayer,
  AuctionSessionFormat,
  GameMode,
  PurchasedPlayer,
  RoomState,
  RoomTeam,
  SquadValidationResult,
  TeamId
} from '../types/auction';
import { RoomService } from '../rooms/RoomService';
import { socketClient } from '../services/socketClient';
import { soundManager } from '../utils/audio';
import { nanoid } from 'nanoid';
import { TEAMS } from '../data/teams';
import {
  AUCTION_CONFIG,
  getFormatConfig,
  normalizeGameMode,
  AuctionFormatConfig
} from '../data/config';
import { validateSquad } from '../utils/squadBuilder';

interface SoldOverlayState {
  player: AuctionPlayer;
  winnerTeam: RoomTeam;
  soldPrice: number;
}

interface UnsoldOverlayState {
  player: AuctionPlayer;
}

const getInitialHomeState = (defaultFormat: AuctionSessionFormat = 'Mega'): RoomState => {
  const normFormat = normalizeGameMode(defaultFormat);
  return {
    roomCode: 'IPL2026',
    mode: 'SINGLE',
    format: normFormat,
    status: 'HOME',
    hostSessionId: '',
    teams: {} as Record<TeamId, RoomTeam>,
    players: [],
    auctionState: 'WAITING',
    currentPlayerIndex: 0,
    currentPlayer: null,
    currentBid: 0,
    highestBidderTeamId: null,
    highestBidderName: null,
    biddingEndsAt: 0,
    countdownSeconds: 0,
    bidHistory: [],
    passedTeamIds: [],
    rtmState: null,
    lastActionMessage: 'Welcome to IPL Auction 2026'
  };
};

export const useAuctionEngine = () => {
  const [mySessionId] = useState(() => nanoid(10));
  const [roomState, setRoomState] = useState<RoomState>(() => getInitialHomeState('Mega'));
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [soldOverlayData, setSoldOverlayData] = useState<SoldOverlayState | null>(null);
  const [unsoldOverlayData, setUnsoldOverlayData] = useState<UnsoldOverlayState | null>(null);

  const prevAuctionStateRef = useRef(roomState.auctionState);
  const prevCountdownRef = useRef(roomState.countdownSeconds);
  const prevBidRef = useRef(roomState.currentBid);
  const prevWarActiveRef = useRef(false);

  // Active Game Mode & Configuration ('Blitz' or 'Mega')
  const gameMode: GameMode = normalizeGameMode(roomState.format);
  const formatConfig: AuctionFormatConfig = getFormatConfig(gameMode);
  const isBlitz = gameMode === 'Blitz';
  const isMega = gameMode === 'Mega';

  // Squad Building Rules & Team Size Constraints
  const squadConstraints = useMemo(() => ({
    mode: gameMode,
    name: formatConfig.name,
    badge: formatConfig.badge,
    description: formatConfig.description,
    minSquad: formatConfig.minSquad, // 5 (Blitz) vs 11 (Mega)
    maxSquad: formatConfig.maxSquad, // 7 (Blitz) vs 18 (Mega)
    playingSquadCount: formatConfig.playingSquadCount, // 5 vs 11
    startingPurseCr: formatConfig.startingPurseCr, // 50 vs 90
    startingPurseLakhs: formatConfig.startingPurseLakhs, // 5000 vs 9000
    totalPlayers: formatConfig.totalPlayers, // 100 vs 200
    lineupRules: formatConfig.lineupRules,
    overseasRuleDesc: formatConfig.overseasRuleDesc
  }), [gameMode, formatConfig]);

  // Sync audio toggle with soundManager
  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      soundManager.setEnabled(next);
      return next;
    });
  }, []);

  // Register broadcast callbacks for RoomService and Socket.IO
  useEffect(() => {
    RoomService.setBroadcastCallback((roomCode, updatedState) => {
      setRoomState({ ...updatedState });
    });

    socketClient.connect((updatedState) => {
      setRoomState({ ...updatedState });
    });
  }, []);

  // Monitor state changes for sound, speech synthesis, and overlays
  useEffect(() => {
    const prevState = prevAuctionStateRef.current;
    const currState = roomState.auctionState;

    if (prevState !== currState || roomState.status === 'RESULTS' || roomState.status === 'COMPLETED') {
      if (currState === 'PLAYER_REVEAL' || currState === 'COMPLETED' || roomState.status === 'RESULTS' || roomState.status === 'COMPLETED') {
        setSoldOverlayData(null);
        setUnsoldOverlayData(null);
        if (currState === 'PLAYER_REVEAL' && roomState.currentPlayer) {
          soundManager.playRevealSound();
          const p = roomState.currentPlayer;
          const baseCr = (p.basePrice / 100).toFixed(2);
          soundManager.speak(`Lot ${p.sequence}: ${p.name}. Base price ${baseCr} Crore.`, true);
        }
      } else if (currState === 'RTM_PROMPT' && roomState.rtmState) {
        soundManager.playBiddingWarHorn();
        const prevTeamName = TEAMS[roomState.rtmState.previousTeamId]?.shortName || roomState.rtmState.previousTeamId;
        soundManager.speak(`Right to match alert! ${prevTeamName} can match for ${roomState.rtmState.player.name}.`, true);
      } else if (currState === 'RTM_COUNTER' && roomState.rtmState) {
        soundManager.playPaddleTap();
        const winName = TEAMS[roomState.rtmState.winningTeamId]?.shortName || roomState.rtmState.winningTeamId;
        soundManager.speak(`RTM triggered! ${winName} to set final counter price.`, true);
      } else if (currState === 'RTM_DECISION' && roomState.rtmState) {
        soundManager.playWarningBeep();
        const counterCr = (roomState.rtmState.finalCounterLakhs / 100).toFixed(2);
        soundManager.speak(`Counter price ${counterCr} Crore! Will they match?`, true);
      } else if (currState === 'SOLD' && roomState.currentPlayer && roomState.highestBidderTeamId) {
        soundManager.playSoldSound();
        const winnerTeam = roomState.teams[roomState.highestBidderTeamId];
        if (winnerTeam) {
          setSoldOverlayData({
            player: roomState.currentPlayer,
            winnerTeam,
            soldPrice: roomState.currentBid
          });
          const soldCr = (roomState.currentBid / 100).toFixed(2);
          soundManager.speak(`SOLD to ${winnerTeam.teamConfig.name} for ${soldCr} Crore!`, true);
        }
      } else if (currState === 'UNSOLD' && roomState.currentPlayer) {
        soundManager.playUnsoldSound();
        setUnsoldOverlayData({
          player: roomState.currentPlayer
        });
        soundManager.speak(`Unsold! ${roomState.currentPlayer.name} moves to the reserve pool.`, true);
      }
      prevAuctionStateRef.current = currState;
    }

    // Monitor Bids & Bidding War Ignition
    if (currState === 'BIDDING') {
      if (roomState.currentBid > 0 && roomState.currentBid !== prevBidRef.current) {
        // Check if Bidding War just ignited
        const isWarActive = !!roomState.biddingWar?.active;
        if (isWarActive && !prevWarActiveRef.current) {
          soundManager.playBiddingWarHorn();
          const teamA = TEAMS[roomState.biddingWar!.teamAId]?.shortName || 'Team 1';
          const teamB = TEAMS[roomState.biddingWar!.teamBId]?.shortName || 'Team 2';
          soundManager.speak(`Bidding war! ${teamA} and ${teamB} locking horns!`, true);
        } else if (isWarActive) {
          soundManager.playRapidHeartbeat();
        } else {
          soundManager.playBidSound();
        }
        prevWarActiveRef.current = isWarActive;
        prevBidRef.current = roomState.currentBid;
      }

      // Voice callout for "Going once... Going twice..." during final seconds
      if (roomState.countdownSeconds !== prevCountdownRef.current && roomState.currentBid > 0) {
        if (roomState.countdownSeconds === 3) {
          soundManager.playTickSound();
          const bidCr = (roomState.currentBid / 100).toFixed(2);
          soundManager.speak(`Going once at ${bidCr} Crore...`, true);
        } else if (roomState.countdownSeconds === 1) {
          soundManager.playTickSound();
          soundManager.speak(`Going twice...`, true);
        } else if (roomState.countdownSeconds <= 3 && roomState.countdownSeconds > 0) {
          soundManager.playTickSound();
        }
      }
    } else {
      prevWarActiveRef.current = false;
      prevBidRef.current = 0;
    }

    prevCountdownRef.current = roomState.countdownSeconds;
  }, [roomState]);

  // Identify my team in the current room
  const myTeamEntry = (Object.values(roomState.teams) as RoomTeam[]).find(
    (t) => t.sessionId === mySessionId && t.controllerType === 'HUMAN'
  );
  const myTeamId = myTeamEntry?.teamId;
  const myTeam = myTeamEntry || null;

  // Actions
  const startSinglePlayer = useCallback((username: string, teamId: TeamId, format: AuctionSessionFormat = 'Mega') => {
    const { roomState: newRoom } = RoomService.createRoom({
      mode: 'SINGLE',
      username,
      selectedTeamId: teamId,
      sessionId: mySessionId,
      format
    });
    if (newRoom) {
      setRoomState(newRoom);
      RoomService.startAuction(newRoom.roomCode, mySessionId);
    }
  }, [mySessionId]);

  const createMultiplayerRoom = useCallback((username: string, teamId: TeamId, format: AuctionSessionFormat = 'Mega') => {
    socketClient.createRoom({
      mode: 'MULTIPLAYER',
      username,
      selectedTeamId: teamId,
      sessionId: mySessionId,
      format
    }).then((res) => {
      if (res.success && res.roomState) {
        setRoomState(res.roomState);
      } else {
        const { roomState: newRoom } = RoomService.createRoom({
          mode: 'MULTIPLAYER',
          username,
          selectedTeamId: teamId,
          sessionId: mySessionId,
          format
        });
        if (newRoom) setRoomState(newRoom);
      }
    });

    const { roomState: newRoom } = RoomService.createRoom({
      mode: 'MULTIPLAYER',
      username,
      selectedTeamId: teamId,
      sessionId: mySessionId,
      format
    });
    if (newRoom) {
      setRoomState(newRoom);
    }
  }, [mySessionId]);

  const joinMultiplayerRoom = useCallback((roomCode: string, username: string): boolean => {
    socketClient.joinRoom({
      roomCode,
      username,
      sessionId: mySessionId
    }).then((res) => {
      if (res.success && res.roomState) {
        setRoomState(res.roomState);
      }
    });

    const res = RoomService.joinRoom({
      roomCode,
      username,
      sessionId: mySessionId
    });
    if (res.roomState) {
      setRoomState({ ...res.roomState });
      return true;
    }
    return false;
  }, [mySessionId]);

  const claimTeamInLobby = useCallback((teamId: TeamId) => {
    socketClient.selectTeam({
      roomCode: roomState.roomCode,
      teamId,
      sessionId: mySessionId
    });

    const res = RoomService.selectTeam({
      roomCode: roomState.roomCode,
      teamId,
      sessionId: mySessionId
    });
    if (res.roomState) {
      setRoomState({ ...res.roomState });
    }
  }, [roomState.roomCode, mySessionId]);

  const startAuction = useCallback(() => {
    socketClient.startAuction(roomState.roomCode, mySessionId);
    RoomService.startAuction(roomState.roomCode, mySessionId);
  }, [roomState.roomCode, mySessionId]);

  const canTeamBid = useCallback((teamId: TeamId, amount: number): { canBid: boolean; reason?: string } => {
    const team = roomState.teams[teamId];
    if (!team) return { canBid: false, reason: 'Team not found' };
    if (team.squad.length >= squadConstraints.maxSquad) {
      return { canBid: false, reason: `Squad limit reached (${squadConstraints.maxSquad}/${squadConstraints.maxSquad} players)` };
    }
    const maxSquadOverseas = squadConstraints.lineupRules.maxSquadOverseas;
    const currentOverseas = team.squad.filter((p) => !p.isIndian).length;
    if (roomState.currentPlayer && !roomState.currentPlayer.isIndian && currentOverseas >= maxSquadOverseas) {
      return { canBid: false, reason: `Overseas limit reached (${currentOverseas}/${maxSquadOverseas} max in squad)` };
    }
    if (amount > team.remainingPurse) {
      return { canBid: false, reason: 'Bid exceeds remaining purse' };
    }
    const neededForMin = Math.max(0, squadConstraints.minSquad - (team.squad.length + 1));
    const minReserveNeeded = neededForMin * 50;
    if (team.remainingPurse - amount < minReserveNeeded) {
      return {
        canBid: false,
        reason: `Purse reserve required: Keep at least ₹${(minReserveNeeded / 100).toFixed(2)} Cr for remaining players to reach minimum squad (${squadConstraints.minSquad})`
      };
    }
    return { canBid: true };
  }, [roomState.teams, roomState.currentPlayer, squadConstraints]);

  const placeBid = useCallback((amount: number) => {
    if (!myTeamId) return;
    socketClient.placeBid({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      amount,
      sessionId: mySessionId
    });
    RoomService.placeBid({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      amount,
      sessionId: mySessionId
    });
  }, [roomState.roomCode, myTeamId, mySessionId]);

  const passLot = useCallback(() => {
    if (!myTeamId) return;
    socketClient.passLot({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      sessionId: mySessionId
    });
    RoomService.passLot({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      sessionId: mySessionId
    });
  }, [roomState.roomCode, myTeamId, mySessionId]);

  const respondRtmPrompt = useCallback((useRtm: boolean) => {
    if (!myTeamId) return;
    socketClient.respondRtmPrompt({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      useRtm,
      sessionId: mySessionId
    });
    RoomService.respondRtmPrompt({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      useRtm,
      sessionId: mySessionId
    });
  }, [roomState.roomCode, myTeamId, mySessionId]);

  const submitRtmCounter = useCallback((counterBidLakhs: number) => {
    if (!myTeamId) return;
    socketClient.submitRtmCounter({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      counterBidLakhs,
      sessionId: mySessionId
    });
    RoomService.submitRtmCounter({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      counterBidLakhs,
      sessionId: mySessionId
    });
  }, [roomState.roomCode, myTeamId, mySessionId]);

  const respondRtmDecision = useCallback((acceptMatch: boolean) => {
    if (!myTeamId) return;
    socketClient.respondRtmDecision({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      acceptMatch,
      sessionId: mySessionId
    });
    RoomService.respondRtmDecision({
      roomCode: roomState.roomCode,
      teamId: myTeamId,
      acceptMatch,
      sessionId: mySessionId
    });
  }, [roomState.roomCode, myTeamId, mySessionId]);

  const sendChat = useCallback((message: string, type: 'CHAT' | 'REACTION' | 'SYSTEM' = 'CHAT') => {
    const senderName = myTeam?.participantName || 'Manager';
    const teamId = myTeamId;
    socketClient.sendChat({
      roomCode: roomState.roomCode,
      senderName,
      teamId,
      message,
      type,
      sessionId: mySessionId
    });
    RoomService.sendChatMessage({
      roomCode: roomState.roomCode,
      senderName,
      teamId,
      message,
      type
    });
  }, [roomState.roomCode, myTeam, myTeamId, mySessionId]);

  const concludeAuction = useCallback(() => {
    RoomService.concludeAuction(roomState.roomCode);
  }, [roomState.roomCode]);

  const restartAuction = useCallback(() => {
    setSoldOverlayData(null);
    setUnsoldOverlayData(null);
    if (myTeamId && myTeam) {
      startSinglePlayer(myTeam.participantName || 'Manager', myTeamId, roomState.format);
    } else {
      setRoomState(getInitialHomeState(roomState.format));
    }
  }, [myTeamId, myTeam, roomState.format, startSinglePlayer]);

  const leaveRoom = useCallback(() => {
    setSoldOverlayData(null);
    setUnsoldOverlayData(null);
    setRoomState(getInitialHomeState('Mega'));
  }, []);

  const mySquadValidation = useMemo<SquadValidationResult | null>(() => {
    if (!myTeam) return null;
    return validateSquad(myTeam.squad, gameMode);
  }, [myTeam, gameMode]);

  return {
    roomState,
    gameMode,
    isBlitz,
    isMega,
    squadConstraints,
    formatConfig,
    canTeamBid,
    validateSquad: (squad: PurchasedPlayer[]) => validateSquad(squad, gameMode),
    mySquadValidation,
    mySessionId,
    myTeamId,
    myTeam,
    teams: roomState.teams,
    currentPlayer: roomState.currentPlayer,
    currentBid: roomState.currentBid,
    highestBidderTeamId: roomState.highestBidderTeamId,
    highestBidderName: roomState.highestBidderName,
    bidHistory: roomState.bidHistory,
    lastActionMessage: roomState.lastActionMessage,
    countdownSeconds: roomState.countdownSeconds,
    soldOverlayData,
    unsoldOverlayData,
    dismissSoldOverlay: () => setSoldOverlayData(null),
    dismissUnsoldOverlay: () => setUnsoldOverlayData(null),
    isSoundEnabled,
    toggleSound,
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
  };
};
