import React, { useRef, useState, useEffect } from 'react';
import { PurchasedPlayer, TeamId, RoomTeam } from '../types/auction';
import { TEAMS } from '../data/teams';
import { Trophy, Download, Share2, X, Check, Sparkles, Award } from 'lucide-react';

interface VictoryCardModalProps {
  championTeam: RoomTeam;
  championTeamId: TeamId;
  managerName: string;
  squad: PurchasedPlayer[];
  top5Picks: PurchasedPlayer[];
  top5TotalRating: number;
  remainingPurseCr: number;
  isUserChampion: boolean;
  format?: string;
  onClose: () => void;
}

export const VictoryCardModal: React.FC<VictoryCardModalProps> = ({
  championTeam,
  championTeamId,
  managerName,
  squad,
  top5Picks,
  top5TotalRating,
  remainingPurseCr,
  isUserChampion,
  format = 'Mega',
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const team = TEAMS[championTeamId] || championTeam.teamConfig;
  const sortedByPoints = [...top5Picks].sort((a, b) => b.overallRating - a.overallRating);
  const mvp = sortedByPoints[0] || squad[0];
  const isMega = format === 'Mega' || top5Picks.length > 5;
  const lineupLabel = isMega ? 'PLAYING XI' : 'PLAYING 5';

  // Draw High-Resolution Broadcast Canvas
  const drawPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions: 1200 x 675 (16:9 Broadcast Format)
    const W = 1200;
    const H = 675;
    canvas.width = W;
    canvas.height = H;

    // 1. Deep Midnight Background
    ctx.fillStyle = '#06070B';
    ctx.fillRect(0, 0, W, H);

    // 2. Team Color Atmospheric Glow
    const glowGradient = ctx.createRadialGradient(W / 2, 80, 50, W / 2, 80, 500);
    glowGradient.addColorStop(0, `${team.primaryColor}55`);
    glowGradient.addColorStop(0.5, `${team.primaryColor}15`);
    glowGradient.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGradient;
    ctx.fillRect(0, 0, W, H);

    // 3. Specular Border Frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // 4. Header Badge: Official IPL 2026 Champion
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 160, 40, 320, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 10, 0.3)';
    ctx.stroke();

    ctx.fillStyle = '#FFD60A';
    ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 IPL AUCTION 2026 • CHAMPION', W / 2, 63);

    // 5. Championship Title & Franchise Crest
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 44px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText(team.name.toUpperCase(), W / 2, 125);

    // Manager Subtitle
    ctx.fillStyle = 'rgba(235, 235, 245, 0.7)';
    ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.fillText(
      `Director of Cricket: ${managerName} ${isUserChampion ? '(You)' : ''} • Format: ${format}`,
      W / 2,
      155
    );

    // 6. Winning Lineup Table
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.roundRect(50, 185, W - 100, 320, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.stroke();

    if (isMega) {
      // Two-column Playing XI layout (up to 11 players)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('PLAYING XI — STARTER', 75, 212);
      ctx.fillText('PTS', 420, 212);
      ctx.fillText('PRICE', 490, 212);
      ctx.fillText('PLAYING XI — STARTER', 625, 212);
      ctx.fillText('PTS', 970, 212);
      ctx.fillText('PRICE', 1040, 212);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(70, 224);
      ctx.lineTo(W - 70, 224);
      ctx.moveTo(W / 2, 200);
      ctx.lineTo(W / 2, 492);
      ctx.stroke();

      const displayPicks = top5Picks.slice(0, 11);
      displayPicks.forEach((player, i) => {
        const col = i < 6 ? 0 : 1;
        const row = i < 6 ? i : i - 6;
        const baseX = col === 0 ? 75 : 625;
        const ptsX = col === 0 ? 420 : 970;
        const priceX = col === 0 ? 490 : 1040;
        const y = 252 + row * 42;

        if (row % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
          ctx.fillRect(baseX - 10, y - 20, 515, 34);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
        ctx.fillText(`${i + 1}. ${player.name}`, baseX, y);

        ctx.fillStyle = 'rgba(235, 235, 245, 0.5)';
        ctx.font = '11px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
        ctx.fillText(player.role.replace('_', ' '), baseX + 215, y);

        ctx.fillStyle = '#30D158';
        ctx.font = 'bold 14px ui-monospace, "SF Mono", monospace';
        ctx.fillText(`${player.overallRating}`, ptsX, y);

        ctx.fillStyle = '#FFD60A';
        ctx.font = 'bold 13px ui-monospace, "SF Mono", monospace';
        ctx.fillText(`₹${(player.price / 100).toFixed(2)}Cr`, priceX, y);
      });
    } else {
      // Classic 5-row Playing 5 layout
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('STAR PLAYER', 80, 215);
      ctx.fillText('ROLE', 480, 215);
      ctx.fillText('POINTS', 740, 215);
      ctx.fillText('AUCTION PRICE', 960, 215);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(70, 228);
      ctx.lineTo(W - 70, 228);
      ctx.stroke();

      const displayPicks = top5Picks.slice(0, 5);
      displayPicks.forEach((player, i) => {
        const y = 260 + i * 46;

        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
          ctx.fillRect(70, y - 24, W - 140, 38);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
        ctx.fillText(`${i + 1}.  ${player.name}`, 80, y);

        ctx.fillStyle = 'rgba(235, 235, 245, 0.7)';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
        ctx.fillText(player.role.replace('_', ' '), 480, y);

        ctx.fillStyle = '#30D158';
        ctx.font = 'bold 16px ui-monospace, "SF Mono", monospace';
        ctx.fillText(`★ ${player.overallRating} pts`, 740, y);

        ctx.fillStyle = '#FFD60A';
        ctx.font = 'bold 16px ui-monospace, "SF Mono", monospace';
        ctx.fillText(`₹${(player.price / 100).toFixed(2)} Cr`, 960, y);
      });
    }

    // 7. Footer Diagnostics Bar
    if (mvp) {
      ctx.fillStyle = 'rgba(255, 214, 10, 0.12)';
      ctx.beginPath();
      ctx.roundRect(50, 530, 340, 75, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 214, 10, 0.3)';
      ctx.stroke();

      ctx.fillStyle = '#FFD60A';
      ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillText('👑 TOURNAMENT MVP', 75, 555);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 17px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillText(`${mvp.name} (${mvp.overallRating} pts)`, 75, 582);
    }

    // Playing Lineup Total Points Chip
    ctx.fillStyle = 'rgba(48, 209, 88, 0.1)';
    ctx.beginPath();
    ctx.roundRect(420, 530, 340, 75, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(48, 209, 88, 0.3)';
    ctx.stroke();

    ctx.fillStyle = '#30D158';
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.fillText(`⚡ ${lineupLabel} SCORE`, 445, 555);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px ui-monospace, "SF Mono", monospace';
    ctx.fillText(`${top5TotalRating} Points`, 445, 585);

    // Remaining Purse Chip
    ctx.fillStyle = 'rgba(10, 132, 255, 0.1)';
    ctx.beginPath();
    ctx.roundRect(790, 530, 360, 75, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 132, 255, 0.3)';
    ctx.stroke();

    ctx.fillStyle = '#0A84FF';
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.fillText('💰 REMAINING PURSE', 815, 555);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px ui-monospace, "SF Mono", monospace';
    ctx.fillText(`₹${remainingPurseCr.toFixed(2)} Cr`, 815, 585);

    // Watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Generated with IPL Auction 2026 Dream Team Simulator', W / 2, 642);
  };

  useEffect(() => {
    drawPoster();
  }, [championTeamId, managerName, top5Picks, top5TotalRating, format]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDownloading(true);
    try {
      const link = document.createElement('a');
      link.download = `IPL2026-Champion-${team.abbr}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setTimeout(() => setDownloading(false), 800);
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const shareTitle = `🏆 ${team.name} Crowned IPL 2026 Champions!`;
    const shareText = `${managerName} engineered a championship squad with a ${lineupLabel} rating of ${top5TotalRating}! Check out IPL Auction 2026:`;
    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        canvas.toBlob(async (blob) => {
          if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], 'champion.png', { type: 'image/png' })] })) {
            const file = new File([blob], `IPL2026-Champion-${team.abbr}.png`, { type: 'image/png' });
            await navigator.share({
              title: shareTitle,
              text: shareText,
              files: [file]
            });
          } else {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: shareUrl
            });
          }
        });
        return;
      } catch (e) {
        // Fallback to clipboard
      }
    }

    // Fallback: Copy share text & link
    navigator.clipboard.writeText(`${shareTitle}\n${shareText}\n${shareUrl}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleWhatsAppShare = () => {
    const shareTitle = `🏆 ${team.name} Crowned IPL 2026 Champions!`;
    const shareText = `${managerName} engineered a championship squad with a ${lineupLabel} rating of ${top5TotalRating}! Check out IPL Auction 2026:`;
    const shareUrl = window.location.href;
    const text = `${shareTitle}\n\n${shareText}\n${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleTwitterShare = () => {
    const shareTitle = `🏆 ${team.name} Crowned IPL 2026 Champions!`;
    const shareText = `${managerName} built a championship squad with ${lineupLabel} rating of ${top5TotalRating}! #IPLAuction2026 #IPL2026`;
    const shareUrl = window.location.href;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle + ' - ' + shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-2xl animate-in fade-in duration-200">
      <div className="bg-[#12141c]/95 border border-white/[0.12] rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col font-body">
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#FFD60A]/15 border border-[#FFD60A]/30 flex items-center justify-center text-[#FFD60A]">
              <Trophy className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white font-display tracking-tight">
                Official Championship Victory Card
              </h3>
              <p className="text-xs text-white/50">
                Broadcast-grade graphic ready to download and share with friends
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center cursor-pointer transition apple-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Canvas Display Container */}
        <div className="p-4 sm:p-6 flex flex-col items-center justify-center bg-black/40">
          <div className="w-full max-w-3xl aspect-[16/9] rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black">
            <canvas ref={canvasRef} className="w-full h-full object-contain" />
          </div>
        </div>

        {/* Action Controls */}
        <div className="p-4 sm:p-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
          <div className="flex items-center gap-2 text-xs text-white/60">
            <Sparkles className="w-4 h-4 text-[#FFD60A]" />
            <span>High-resolution 1200x675 broadcast PNG image</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* WhatsApp 1-Click Share */}
            <button
              onClick={handleWhatsAppShare}
              className="px-3.5 py-1.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] text-xs font-semibold rounded-full flex items-center gap-1.5 transition cursor-pointer apple-press shadow-sm"
              title="Share victory poster on WhatsApp"
            >
              <span>💬 WhatsApp</span>
            </button>

            {/* Twitter / X 1-Click Share */}
            <button
              onClick={handleTwitterShare}
              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-semibold rounded-full flex items-center gap-1.5 transition cursor-pointer apple-press shadow-sm"
              title="Share victory poster on X (Twitter)"
            >
              <span>𝕏 Post</span>
            </button>

            {/* Native / Clipboard Share */}
            <button
              onClick={handleShare}
              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold rounded-full flex items-center gap-1.5 transition cursor-pointer apple-press shadow-sm"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#30D158]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>

            {/* Download PNG */}
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="apple-btn-blue text-white text-xs sm:text-sm font-semibold px-5 py-2 rounded-full flex items-center gap-2 transition cursor-pointer apple-press shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Exporting...' : 'Download PNG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
