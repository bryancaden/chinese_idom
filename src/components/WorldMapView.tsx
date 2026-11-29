import { useState } from 'react';
import {
  BookOpen,
  Coins,
  Crown,
  GraduationCap,
  Home,
  Lock,
  Shield,
  Star,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GRADE_CURRICULUM, IDIOMS, type GradeLevel, type IdiomCategory } from '../data/idioms';
import { GAME_ASSETS, STAGES, getWeaponById, type StageConfig } from '../data/rpgData';
import {
  getGradeCompletionStats,
  getHeroLevel,
  getHeroMaxHp,
  getStageIdioms,
  getXpToNextLevel,
  isStageUnlocked,
  type PlayerProgress,
} from '../game/engine';
import { WeaponSvg } from './RpgIcons';

interface WorldMapViewProps {
  selectedGrade: GradeLevel;
  progress: PlayerProgress;
  muted: boolean;
  onSelectGrade: (grade: GradeLevel) => void;
  onStartStage: (stage: StageConfig, categoryFilter?: IdiomCategory | null) => void;
  onOpenArmory: () => void;
  onOpenLexicon: () => void;
  onOpenGuide: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
}

export function WorldMapView({
  selectedGrade,
  progress,
  muted,
  onSelectGrade,
  onStartStage,
  onOpenArmory,
  onOpenLexicon,
  onOpenGuide,
  onReturnTitle,
  onToggleMute,
}: WorldMapViewProps) {
  const [stageCategoryFocus, setStageCategoryFocus] = useState<
    Record<string, IdiomCategory | null>
  >({});

  const heroLevel = getHeroLevel(progress.xp);
  const heroMaxHp = getHeroMaxHp(progress.xp);
  const xpInfo = getXpToNextLevel(progress.xp);
  const equippedWeapon = getWeaponById(progress.equippedWeaponId);
  const gradeMeta =
    GRADE_CURRICULUM.find((g) => g.grade === selectedGrade) ?? GRADE_CURRICULUM[0];
  const gradeStages = STAGES.filter((s) => s.grade === selectedGrade);
  const gradeStats = getGradeCompletionStats(selectedGrade, progress);
  const totalCollected = Object.keys(progress.lexicon).length;

  return (
    <div className="min-h-screen w-full bg-[#111926] text-[#F6F1E3] flex flex-col">
      {/* Compact World-Matched RPG Status Strip */}
      <div className="w-full bg-[#162133] border-b border-amber-500/25 px-4 sm:px-8 py-3">
        <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Hero Identity & Live Stats */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-amber-400 shrink-0 bg-[#1E293B]">
              <img
                src={GAME_ASSETS.heroPortrait}
                alt="成語勇者頭像"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-lg font-bold text-amber-100 whitespace-nowrap">
                  成語勇者
                </h1>
                <span className="font-num text-sm font-bold text-amber-400 whitespace-nowrap">
                  Lv.{heroLevel}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-num text-xs text-slate-300 whitespace-nowrap">
                  HP {heroMaxHp}
                </span>
                <span aria-hidden="true" className="text-slate-500 hidden sm:inline">
                  ·
                </span>
                <span className="font-num text-xs text-amber-300 hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
                  <Coins className="w-3.5 h-3.5" />
                  {progress.gold}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-2">
                <div className="w-28 sm:w-36 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="w-full h-full bg-emerald-400 transition-transform duration-200 origin-left"
                    style={{
                      transform: `scaleX(${Math.min(1, xpInfo.current / xpInfo.needed)})`,
                    }}
                  />
                </div>
                <span className="font-num text-[11px] text-slate-400">
                  EXP {xpInfo.current}/{xpInfo.needed}
                </span>
              </div>
            </div>
          </div>

          {/* Action Dock: Armory, Lexicon, Curriculum Guide, Mute, Home */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenArmory}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#1F2E46] hover:bg-[#283B59] border border-amber-400/35 text-sm font-medium text-amber-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <WeaponSvg
                type={equippedWeapon.icon}
                accentColor={equippedWeapon.accentColor}
                className="w-5 h-5 shrink-0"
              />
              <span>武器庫 ({progress.unlockedWeaponIds.length})</span>
            </button>

            <button
              type="button"
              onClick={onOpenLexicon}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#163632] hover:bg-[#1E4742] border border-emerald-400/40 text-sm font-medium text-emerald-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="font-num">
                字詞庫 {totalCollected}/{IDIOMS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#1F2E46] hover:bg-[#283B59] border border-slate-600/60 text-sm font-medium text-slate-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-4 h-4 text-amber-300 shrink-0" />
              <span>小一至小六大綱</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? '開啟音效' : '靜音'}
              className="w-10 h-10 rounded-lg bg-[#1F2E46] hover:bg-[#283B59] border border-slate-600/60 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              aria-label="返回主畫面"
              className="w-10 h-10 rounded-lg bg-[#1F2E46] hover:bg-[#283B59] border border-slate-600/60 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Adventure Workspace */}
      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
        {/* Grade Navigation Segmented Bar (小一 至 小六) */}
        <section aria-label="選擇年級">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {GRADE_CURRICULUM.map((g) => {
              const stats = getGradeCompletionStats(g.grade, progress);
              const isSelected = g.grade === selectedGrade;
              return (
                <button
                  key={g.grade}
                  type="button"
                  onClick={() => onSelectGrade(g.grade)}
                  className={`min-h-[64px] px-3 py-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#22324B] border-amber-400 text-amber-50 shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                      : 'bg-[#162133] border-slate-700/80 text-slate-300 hover:bg-[#1C2A40] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-bold text-base whitespace-nowrap">
                      {g.label}
                    </span>
                    <span
                      className={`font-num text-xs ${
                        stats.cleared === stats.total ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {stats.cleared}/{stats.total} 關
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-1">
                    {g.stageTitle} · {stats.lexiconTotal} 詞
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Grade Banner + Equipped Weapon Summary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 rounded-2xl bg-[#162133] border border-slate-700/80 p-5 sm:p-6 flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90">
                <span>{gradeMeta.label}冒險區域</span>
                <span aria-hidden="true">·</span>
                <span>共 5 大關卡（涵蓋分級表全部 {gradeMeta.categories.length} 大類別）</span>
                <span aria-hidden="true">·</span>
                <span className="font-num">
                  本級字詞庫 {gradeStats.lexiconCollected}/{gradeStats.lexiconTotal}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#FFF8E7]">
                {gradeMeta.stageTitle}
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-[65ch]">
                {gradeMeta.learningFocus}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#162133] border border-amber-500/30 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-xl bg-[#0F172A] border border-amber-400/40 flex items-center justify-center shrink-0">
                <WeaponSvg
                  type={equippedWeapon.icon}
                  accentColor={equippedWeapon.accentColor}
                  className="w-10 h-10"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-400">目前裝備神兵</div>
                <div className="font-display font-bold text-lg text-amber-200 truncate">
                  {equippedWeapon.name}
                </div>
                <div className="mt-0.5 flex items-center gap-2.5 text-xs font-num text-slate-300">
                  <span>ATK {equippedWeapon.atk}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>暴擊 {Math.round(equippedWeapon.critChance * 100)}%</span>
                  {equippedWeapon.bonusShield > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sky-300">
                        <Shield className="w-3 h-3" />
                        {equippedWeapon.bonusShield}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenArmory}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#24344D] hover:bg-[#2F4362] text-xs font-semibold text-amber-100 border border-amber-400/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              更換武器
            </button>
          </div>
        </section>

        {/* Five Category Stages for Selected Grade */}
        <section
          aria-label={`${gradeMeta.label}關卡列表`}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {gradeStages.map((stage) => {
            const unlocked = isStageUnlocked(stage, progress.clearedStages);
            const clearRecord = progress.clearedStages[stage.id];
            const rewardWeapon = getWeaponById(stage.rewardWeaponId);
            const activeFocus = stageCategoryFocus[stage.id] ?? null;
            const stageIdiomsAll = getStageIdioms(stage);
            const stageIdiomsFocused = getStageIdioms(stage, activeFocus);
            const collectedInStage = stageIdiomsFocused.filter((i) =>
              Boolean(progress.lexicon[i.id])
            ).length;
            const monsterImage =
              stage.monsterArt === 'boss' ? GAME_ASSETS.monsterBoss : GAME_ASSETS.monsterImp;

            return (
              <article
                key={stage.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-150 ${
                  stage.isBoss ? 'md:col-span-2' : ''
                } ${
                  unlocked
                    ? 'bg-[#182436] border-amber-500/35 shadow-[0_8px_24px_rgba(0,0,0,0.3)]'
                    : 'bg-[#131C2B] border-slate-800 opacity-80'
                }`}
              >
                {/* Stage Card Top Visual & Monster Identity */}
                <div className="p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300">
                        <span>
                          {stage.isBoss ? '第 5 關 · 首領總試煉' : `第 ${stage.orderInGrade} 關`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{stage.category}</span>
                      </div>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#FFF8E7] flex items-center gap-2">
                        {stage.isBoss && <Crown className="w-5 h-5 text-amber-400 shrink-0" />}
                        <span>{stage.name}</span>
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                        {stage.flavorText}
                      </p>
                    </div>

                    <div
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 shrink-0 bg-[#0E1522] relative"
                      style={{ borderColor: unlocked ? stage.monsterTint : '#334155' }}
                    >
                      <img
                        src={monsterImage}
                        alt={stage.monsterName}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${unlocked ? '' : 'grayscale opacity-45'}`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60">
                          <Lock className="w-6 h-6 text-slate-300" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Category Focus Filter Buttons */}
                  <div className="pt-2">
                    <div className="text-[11px] text-slate-400 mb-1.5">
                      選擇出題範圍（可挑戰全關或單獨專練某一類別）：
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStageCategoryFocus((prev) => ({ ...prev, [stage.id]: null }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          activeFocus === null
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-[#111926] border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        全部 ({stageIdiomsAll.length})
                      </button>
                      {stage.categories.map((cat) => {
                        const catCount = getStageIdioms(stage, cat).length;
                        if (catCount === 0) return null;
                        const isSelectedCat = activeFocus === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() =>
                              setStageCategoryFocus((prev) => ({
                                ...prev,
                                [stage.id]: isSelectedCat ? null : cat,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              isSelectedCat
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-[#111926] border-slate-700 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {cat} ({catCount})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Monster & Idiom Preview Line */}
                  <div className="pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <div>
                      守關怪獸：<span className="font-semibold text-amber-100">{stage.monsterName}</span>
                      <span aria-hidden="true" className="mx-2 text-slate-600">
                        ·
                      </span>
                      <span className="font-num">HP {stage.monsterMaxHp}</span>
                    </div>
                    <div className="font-num text-emerald-300">
                      {activeFocus ? `「${activeFocus}」已收錄 ` : '本關已收錄 '}
                      {collectedInStage}/{stageIdiomsFocused.length}
                    </div>
                  </div>

                  {/* Weapon Drop Preview */}
                  <div className="rounded-xl bg-[#111926] border border-slate-700/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <WeaponSvg
                        type={rewardWeapon.icon}
                        accentColor={rewardWeapon.accentColor}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-400">通關贏取武器</div>
                        <div className="text-sm font-semibold text-amber-200 truncate">
                          {rewardWeapon.name}{' '}
                          <span className="font-num text-xs text-slate-400">
                            (ATK {rewardWeapon.atk})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Earned Stars */}
                    <div className="flex items-center gap-1 shrink-0" aria-label={`獲得 ${clearRecord?.stars ?? 0} 顆星`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            (clearRecord?.stars ?? 0) >= n
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onStartStage(stage, activeFocus)}
                    className={`w-full min-h-[48px] px-5 py-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap ${
                      unlocked
                        ? 'bg-[#D97706] hover:bg-[#EA8C12] active:translate-y-0.5 text-[#111926] border border-[#FDE68A] cursor-pointer'
                        : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Sword className="w-4 h-4" />
                        <span>
                          {activeFocus
                            ? `專練「${activeFocus}」並討伐怪獸`
                            : clearRecord
                            ? '再次挑戰關卡'
                            : '出發討伐怪獸'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>先通過本級任一關卡解鎖首領總試煉</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
