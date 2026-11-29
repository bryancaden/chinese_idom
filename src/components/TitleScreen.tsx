import { useEffect } from 'react';
import { BookOpen, GraduationCap, Sword, Volume2, VolumeX } from 'lucide-react';
import { GAME_ASSETS } from '../data/rpgData';
import { TitleEmblemSvg } from './RpgIcons';

interface TitleScreenProps {
  collectedCount: number;
  totalIdioms: number;
  clearedStageCount: number;
  totalStages: number;
  muted: boolean;
  onStart: () => void;
  onOpenLexicon: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  collectedCount,
  totalIdioms,
  clearedStageCount,
  totalStages,
  muted,
  onStart,
  onOpenLexicon,
  onOpenGuide,
  onToggleMute,
}: TitleScreenProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart]);

  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden bg-[#111926] select-none">
      {/* Full-Bleed Illustrated RPG Key Art Backdrop */}
      <img
        src={GAME_ASSETS.titleBackdrop}
        alt="東方奇幻書院山谷與石橋風景"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right md:object-center"
      />

      {/* Left Negative-Space Contrast Scrim (leaves right scenic pagoda & bridge unobstructed) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16, 24, 38, 0.86) 0%, rgba(16, 24, 38, 0.68) 38%, rgba(16, 24, 38, 0.12) 68%, rgba(16, 24, 38, 0.04) 100%)',
        }}
      />

      {/* Top-Right Compact Utility Control */}
      <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? '開啟音效' : '靜音'}
          title={muted ? '開啟音效 (M)' : '靜音 (M)'}
          className="w-11 h-11 rounded-lg bg-[#111926]/85 border border-amber-400/40 text-amber-100 hover:bg-[#1E293B] hover:border-amber-300 flex items-center justify-center transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-Third Focal Lockup & Primary Actions */}
      <main className="relative z-10 min-h-screen flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="h-4" aria-hidden="true" />

        <div className="w-full max-w-[440px] flex flex-col items-start gap-6">
          <TitleEmblemSvg className="w-full max-w-[390px] h-auto -ml-2" />

          <p className="text-[15px] leading-relaxed text-[#F5EFE0] max-w-[38ch] drop-shadow-sm">
            依據香港小學一至六年級成語分類打造十二大冒險關卡。答對成語施展神兵擊退怪獸，所學成語自動收錄個人字詞庫。
          </p>

          {/* Compact Unboxed Progress Metadata */}
          <div className="flex items-center gap-3 text-sm text-amber-200/95 font-num">
            <span>
              已通關 {clearedStageCount}/{totalStages}
            </span>
            <span aria-hidden="true" className="text-amber-400/60">
              ·
            </span>
            <span>
              字詞庫 {collectedCount}/{totalIdioms}
            </span>
          </div>

          {/* Primary + Secondary Menu Actions (3 total) */}
          <div className="w-full flex flex-col gap-3 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="w-full sm:w-[320px] min-h-[54px] px-6 py-3.5 rounded-xl bg-[#D97706] hover:bg-[#EA8C12] active:translate-y-0.5 text-[#111926] font-bold text-lg tracking-wide border-2 border-[#FEF08A] shadow-[0_6px_20px_rgba(0,0,0,0.45)] flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer whitespace-nowrap"
            >
              <Sword className="w-5 h-5" />
              <span>{clearedStageCount > 0 ? '繼續闖關冒險' : '開始闖關冒險'}</span>
            </button>

            <div className="w-full sm:w-[320px] grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenLexicon}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#182436]/90 hover:bg-[#22334C] text-[#F6F1E3] font-medium text-sm border border-amber-300/35 flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>個人字詞庫</span>
              </button>

              <button
                type="button"
                onClick={onOpenGuide}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#182436]/90 hover:bg-[#22334C] text-[#F6F1E3] font-medium text-sm border border-amber-300/35 flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>小一至小六大綱</span>
              </button>
            </div>
          </div>
        </div>

        {/* Single Flat Borderless Control Hint Line */}
        <div className="pt-4 text-xs sm:text-sm text-[#EFE7D2]/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
          點擊或按 1-4 作答 · Enter 開始 · H 提示卷軸 · Esc 暫停 · M 靜音
        </div>
      </main>
    </div>
  );
}
