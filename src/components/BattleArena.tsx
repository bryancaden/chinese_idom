import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookCheck,
  Flame,
  Lightbulb,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Sword,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { IdiomCategory, IdiomEntry } from '../data/idioms';
import { GAME_ASSETS, type StageConfig, type Weapon } from '../data/rpgData';
import {
  buildStageQuestionQueue,
  calculateBattleStars,
  calculateHeroAttack,
  calculateMonsterAttack,
  generateBattleQuestion,
  getStageIdioms,
  type BattleQuestion,
} from '../game/engine';
import { soundFx, speakIdiom } from '../utils/audio';
import { HeartSocketSvg, SlashEffectSvg, WeaponSvg } from './RpgIcons';

interface BattleArenaProps {
  stage: StageConfig;
  categoryFilter?: IdiomCategory | null;
  weapon: Weapon;
  heroMaxHp: number;
  isPaused: boolean;
  muted: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onIdiomSolved: (idiom: IdiomEntry) => boolean; // returns true if newly added to lexicon
  onVictory: (result: {
    stars: 1 | 2 | 3;
    bestCombo: number;
    solvedIdioms: IdiomEntry[];
    newlyUnlockedIdioms: IdiomEntry[];
  }) => { unlockedWeapon: Weapon | null };
  onEquipWeapon: (weaponId: string) => void;
  onExitToMap: () => void;
  onReturnTitle: () => void;
  onOutcomeChange: (outcome: 'playing' | 'victory' | 'defeat') => void;
}

interface FloatingCallout {
  id: number;
  target: 'hero' | 'monster';
  text: string;
  isCrit: boolean;
}

export function BattleArena({
  stage,
  categoryFilter = null,
  weapon,
  heroMaxHp,
  isPaused,
  muted,
  onTogglePause,
  onToggleMute,
  onIdiomSolved,
  onVictory,
  onEquipWeapon,
  onExitToMap,
  onReturnTitle,
  onOutcomeChange,
}: BattleArenaProps) {
  const [questions, setQuestions] = useState<BattleQuestion[]>(() =>
    buildStageQuestionQueue(stage, Math.random, categoryFilter)
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [heroHp, setHeroHp] = useState(heroMaxHp);
  const [heroGhostHp, setHeroGhostHp] = useState(heroMaxHp);
  const [monsterHp, setMonsterHp] = useState(stage.monsterMaxHp);
  const [monsterGhostHp, setMonsterGhostHp] = useState(stage.monsterMaxHp);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);

  const [turnPhase, setTurnPhase] = useState<
    'answering' | 'correct-anim' | 'wrong-review' | 'victory' | 'defeat'
  >('answering');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [heroAnim, setHeroAnim] = useState<'idle' | 'lunge' | 'hurt'>('idle');
  const [monsterAnim, setMonsterAnim] = useState<'idle' | 'lunge' | 'hurt' | 'ko'>('idle');
  const [arenaShake, setArenaShake] = useState(false);
  const [showSlash, setShowSlash] = useState(false);
  const [callout, setCallout] = useState<FloatingCallout | null>(null);
  const [lexiconToast, setLexiconToast] = useState<string | null>(null);

  const [solvedIdioms, setSolvedIdioms] = useState<IdiomEntry[]>([]);
  const [newlyUnlockedIdioms, setNewlyUnlockedIdioms] = useState<IdiomEntry[]>([]);
  const [victorySnapshot, setVictorySnapshot] = useState<{
    stars: 1 | 2 | 3;
    bestCombo: number;
    unlockedWeapon: Weapon | null;
    weaponEquipped: boolean;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const ghostTimerRef = useRef<number | null>(null);
  const calloutSeqRef = useRef(0);

  const currentQuestion = questions[questionIndex] ?? questions[0];

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (ghostTimerRef.current !== null) {
      window.clearTimeout(ghostTimerRef.current);
      ghostTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const resetBattle = useCallback(() => {
    clearTimers();
    setQuestions(buildStageQuestionQueue(stage, Math.random, categoryFilter));
    setQuestionIndex(0);
    setHeroHp(heroMaxHp);
    setHeroGhostHp(heroMaxHp);
    setMonsterHp(stage.monsterMaxHp);
    setMonsterGhostHp(stage.monsterMaxHp);
    setCombo(0);
    setBestCombo(0);
    setWrongCount(0);
    setCorrectCount(0);
    setHintsLeft(2);
    setEliminatedIndices([]);
    setTurnPhase('answering');
    setSelectedOption(null);
    setHeroAnim('idle');
    setMonsterAnim('idle');
    setArenaShake(false);
    setShowSlash(false);
    setCallout(null);
    setLexiconToast(null);
    setSolvedIdioms([]);
    setNewlyUnlockedIdioms([]);
    setVictorySnapshot(null);
    onOutcomeChange('playing');
  }, [categoryFilter, clearTimers, heroMaxHp, onOutcomeChange, stage]);

  const advanceToNextQuestion = useCallback(() => {
    setSelectedOption(null);
    setEliminatedIndices([]);
    setHeroAnim('idle');
    setMonsterAnim('idle');
    setTurnPhase('answering');

    setQuestionIndex((prev) => {
      const nextIdx = prev + 1;
      if (nextIdx >= questions.length) {
        // Draw another fresh wave of questions from this stage's idioms until monster falls
        const stageIdioms = getStageIdioms(stage, categoryFilter);
        const bonusIdiom = stageIdioms[nextIdx % stageIdioms.length];
        const bonusModes: Array<'context' | 'meaning' | 'fill-char'> = [
          'context',
          'meaning',
          'fill-char',
        ];
        const extraQ = generateBattleQuestion(
          bonusIdiom,
          bonusModes[nextIdx % bonusModes.length]
        );
        setQuestions((old) => [...old, extraQ]);
      }
      return nextIdx;
    });
  }, [categoryFilter, questions.length, stage]);

  const handleUseHint = useCallback(() => {
    if (isPaused || turnPhase !== 'answering' || hintsLeft <= 0 || eliminatedIndices.length > 0) {
      return;
    }
    const wrongIndices = currentQuestion.options
      .map((_, i) => i)
      .filter((i) => i !== currentQuestion.correctIndex);
    const toEliminate = wrongIndices.slice(0, 2);
    setEliminatedIndices(toEliminate);
    setHintsLeft((h) => h - 1);
    soundFx.playClick();
  }, [currentQuestion, eliminatedIndices.length, hintsLeft, isPaused, turnPhase]);

  const handleAnswer = useCallback(
    (optionIdx: number) => {
      if (isPaused || turnPhase !== 'answering' || eliminatedIndices.includes(optionIdx)) {
        return;
      }

      setSelectedOption(optionIdx);
      const isCorrect = optionIdx === currentQuestion.correctIndex;

      if (isCorrect) {
        const nextCombo = combo + 1;
        const nextBestCombo = Math.max(bestCombo, nextCombo);
        setCombo(nextCombo);
        setBestCombo(nextBestCombo);
        setCorrectCount((c) => c + 1);

        const attack = calculateHeroAttack(weapon, stage, nextCombo);
        const nextMonsterHp = Math.max(0, monsterHp - attack.damage);
        setMonsterHp(nextMonsterHp);

        const isNewInLexicon = onIdiomSolved(currentQuestion.idiom);
        const nextSolved = solvedIdioms.some((i) => i.id === currentQuestion.idiom.id)
          ? solvedIdioms
          : [...solvedIdioms, currentQuestion.idiom];
        const nextNewUnlocked =
          isNewInLexicon && !newlyUnlockedIdioms.some((i) => i.id === currentQuestion.idiom.id)
            ? [...newlyUnlockedIdioms, currentQuestion.idiom]
            : newlyUnlockedIdioms;

        setSolvedIdioms(nextSolved);
        setNewlyUnlockedIdioms(nextNewUnlocked);
        setLexiconToast(
          isNewInLexicon
            ? `「${currentQuestion.idiom.idiom}」已自動收錄至字詞庫！`
            : `「${currentQuestion.idiom.idiom}」字詞庫熟練度提升！`
        );

        soundFx.playSlash(attack.isCrit);
        setHeroAnim('lunge');
        setMonsterAnim(nextMonsterHp <= 0 ? 'ko' : 'hurt');
        setShowSlash(true);
        if (attack.isCrit) {
          setArenaShake(true);
        }

        calloutSeqRef.current += 1;
        setCallout({
          id: calloutSeqRef.current,
          target: 'monster',
          text: attack.isCrit ? `-${attack.damage} 暴擊!` : `-${attack.damage}`,
          isCrit: attack.isCrit,
        });

        setTurnPhase('correct-anim');

        ghostTimerRef.current = window.setTimeout(() => {
          setMonsterGhostHp(nextMonsterHp);
          setShowSlash(false);
          setArenaShake(false);
        }, 360);

        timerRef.current = window.setTimeout(() => {
          if (nextMonsterHp <= 0) {
            const stars = calculateBattleStars(heroHp, heroMaxHp, wrongCount);
            const { unlockedWeapon } = onVictory({
              stars,
              bestCombo: nextBestCombo,
              solvedIdioms: nextSolved,
              newlyUnlockedIdioms: nextNewUnlocked,
            });
            soundFx.playVictory();
            setVictorySnapshot({
              stars,
              bestCombo: nextBestCombo,
              unlockedWeapon,
              weaponEquipped: false,
            });
            setTurnPhase('victory');
            onOutcomeChange('victory');
          } else {
            advanceToNextQuestion();
          }
        }, 820);
      } else {
        // Wrong answer -> Monster counterattacks & teaching card appears
        setCombo(0);
        setWrongCount((w) => w + 1);
        const monsterDmg = calculateMonsterAttack(stage, weapon);
        const nextHeroHp = Math.max(0, heroHp - monsterDmg);
        setHeroHp(nextHeroHp);

        soundFx.playMonsterHit();
        setMonsterAnim('lunge');
        setHeroAnim('hurt');
        setArenaShake(true);
        setLexiconToast(null);

        calloutSeqRef.current += 1;
        setCallout({
          id: calloutSeqRef.current,
          target: 'hero',
          text: `-${monsterDmg}`,
          isCrit: false,
        });

        ghostTimerRef.current = window.setTimeout(() => {
          setHeroGhostHp(nextHeroHp);
          setArenaShake(false);
        }, 380);

        if (nextHeroHp <= 0) {
          setTurnPhase('wrong-review');
          timerRef.current = window.setTimeout(() => {
            soundFx.playDefeat();
            setTurnPhase('defeat');
            onOutcomeChange('defeat');
          }, 620);
        } else {
          setTurnPhase('wrong-review');
        }
      }
    },
    [
      advanceToNextQuestion,
      bestCombo,
      combo,
      currentQuestion,
      eliminatedIndices,
      heroHp,
      heroMaxHp,
      isPaused,
      monsterHp,
      newlyUnlockedIdioms,
      onIdiomSolved,
      onOutcomeChange,
      onVictory,
      solvedIdioms,
      stage,
      turnPhase,
      weapon,
      wrongCount,
    ]
  );

  // Keyboard shortcuts (1-4 to answer, H for hint, Enter to continue after wrong review)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (turnPhase === 'answering') {
        if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
          e.preventDefault();
          handleAnswer(Number(e.key) - 1);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleUseHint();
        }
      } else if (turnPhase === 'wrong-review' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        advanceToNextQuestion();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [advanceToNextQuestion, handleAnswer, handleUseHint, isPaused, turnPhase]);

  const monsterImage =
    stage.monsterArt === 'boss' ? GAME_ASSETS.monsterBoss : GAME_ASSETS.monsterImp;

  const heartSockets = useMemo(() => {
    const totalHearts = 5;
    const ratio = heroHp / heroMaxHp;
    return Array.from({ length: totalHearts }, (_, i) => {
      const thresholdFull = (i + 1) / totalHearts;
      const thresholdHalf = (i + 0.4) / totalHearts;
      if (ratio >= thresholdFull) return 'full' as const;
      if (ratio >= thresholdHalf) return 'half' as const;
      return 'empty' as const;
    });
  }, [heroHp, heroMaxHp]);

  const isCriticalHp = heroHp > 0 && heroHp <= heroMaxHp * 0.3;

  return (
    <div
      className={`relative w-full min-h-screen overflow-hidden bg-[#111926] flex flex-col justify-between select-none ${
        arenaShake ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Full-Bleed Painted RPG Battleground */}
      <img
        src={GAME_ASSETS.battleArena}
        alt="古廟石院戰鬥場地"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Balanced Contrast Scrim (keeps center arena bright & atmospheric) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(14, 21, 34, 0.72) 0%, rgba(14, 21, 34, 0.16) 36%, rgba(14, 21, 34, 0.38) 64%, rgba(14, 21, 34, 0.92) 100%)',
        }}
      />

      {/* Low-HP Peripheral Danger Vignette */}
      {isCriticalHp && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.48)',
          }}
        />
      )}

      {/* TOP COMPACT BATTLE HUD */}
      <div className="relative z-20 px-4 sm:px-8 pt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 bg-[#121C2C]/90 border border-amber-400/35 rounded-xl px-4 py-2 shadow-lg">
          <div>
            <div className="text-[11px] text-amber-300/90">
              小{['一', '二', '三', '四', '五', '六'][stage.grade - 1]} ·{' '}
              {categoryFilter ? `${stage.category}（專練：${categoryFilter}）` : stage.category}
            </div>
            <div className="font-display font-bold text-base sm:text-lg text-[#FFF8E7] leading-tight">
              {stage.name}
            </div>
          </div>

          <div className="h-7 w-px bg-slate-700" aria-hidden="true" />

          <div className="text-right">
            <div className="text-[11px] text-slate-400">回合</div>
            <div className="font-num font-bold text-base text-amber-200">
              {questionIndex + 1}
            </div>
          </div>

          {combo >= 2 && (
            <>
              <div className="h-7 w-px bg-slate-700" aria-hidden="true" />
              <div className="flex items-center gap-1 text-amber-300 font-num font-bold text-sm">
                <Flame className="w-4 h-4 text-orange-400" />
                <span>{combo} 連擊</span>
              </div>
            </>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={hintsLeft <= 0 || turnPhase !== 'answering' || eliminatedIndices.length > 0}
            onClick={handleUseHint}
            className="min-h-[42px] px-3 py-2 rounded-lg bg-[#16283D]/95 hover:bg-[#1E3652] disabled:opacity-45 disabled:cursor-not-allowed border border-amber-400/40 text-xs sm:text-sm font-medium text-amber-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lightbulb className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="font-num">提示卷軸 ({hintsLeft})</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? '開啟音效' : '靜音'}
            className="w-10 h-10 rounded-lg bg-[#121C2C]/90 hover:bg-[#1E2E47] border border-slate-600/70 text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="暫停戰鬥"
            className="w-10 h-10 rounded-lg bg-[#121C2C]/90 hover:bg-[#1E2E47] border border-slate-600/70 text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER COMBATANT STAGE (Unobstructed Hero vs Monster) */}
      <div className="relative z-10 flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-10 py-4 flex items-center justify-between gap-4 sm:gap-10">
        {/* LEFT: HERO */}
        <div className="flex flex-col items-center w-[42%] max-w-[290px]">
          {/* Hero Vitality & Weapon Bar */}
          <div className="w-full mb-3 bg-[#111926]/88 border border-emerald-400/35 rounded-xl px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-200 truncate">成語勇者</span>
              <span className="font-num font-bold text-slate-100">
                HP {Math.round(heroHp)}/{heroMaxHp}
              </span>
            </div>

            {/* Trailing-Damage HP Bar */}
            <div className="mt-1.5 relative h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
              <div
                className="absolute inset-0 w-full bg-amber-300/80 transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${Math.max(0, heroGhostHp / heroMaxHp)})` }}
              />
              <div
                className="absolute inset-0 w-full bg-emerald-500 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0, heroHp / heroMaxHp)})` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5">
                {heartSockets.map((state, idx) => (
                  <HeartSocketSvg key={idx} state={state} className="w-4 h-4" />
                ))}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-num text-amber-200 truncate">
                <WeaponSvg
                  type={weapon.icon}
                  accentColor={weapon.accentColor}
                  className="w-4 h-4 shrink-0"
                />
                <span className="truncate">{weapon.name}</span>
              </div>
            </div>
          </div>

          {/* Hero Avatar Sprite */}
          <div className="relative">
            <div
              className={`w-32 h-32 sm:w-44 sm:h-44 rounded-full overflow-hidden border-4 border-amber-400 shadow-[0_14px_32px_rgba(0,0,0,0.6)] bg-[#142033] ${
                heroAnim === 'lunge'
                  ? 'animate-hero-lunge'
                  : heroAnim === 'hurt'
                  ? 'animate-hit-shake'
                  : 'animate-rpg-float'
              }`}
            >
              <img
                src={GAME_ASSETS.heroPortrait}
                alt="成語勇者戰鬥姿態"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Equipped Weapon Floating Badge */}
            <div className="absolute -right-2 -bottom-1 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#111926] border-2 border-amber-300 shadow-lg flex items-center justify-center">
              <WeaponSvg
                type={weapon.icon}
                accentColor={weapon.accentColor}
                className="w-8 h-8 sm:w-9 sm:h-9"
              />
            </div>

            {/* Hero Damage Floating Callout */}
            {callout && callout.target === 'hero' && (
              <div
                key={callout.id}
                className="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none font-num font-black text-3xl text-red-400 hud-stroke animate-damage-rise whitespace-nowrap"
              >
                {callout.text}
              </div>
            )}
          </div>
        </div>

        {/* CENTER LEXICON AUTO-SAVE NOTIFICATION (Non-blocking) */}
        <div className="hidden md:flex flex-col items-center justify-center max-w-[260px] text-center pointer-events-none">
          {lexiconToast && (
            <div className="bg-[#0F2E2A]/95 border border-emerald-400/60 rounded-xl px-4 py-2.5 text-sm font-medium text-emerald-100 shadow-xl flex items-center gap-2">
              <BookCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{lexiconToast}</span>
            </div>
          )}
        </div>

        {/* RIGHT: MONSTER */}
        <div className="flex flex-col items-center w-[42%] max-w-[290px]">
          {/* Monster Vitality Bar */}
          <div className="w-full mb-3 bg-[#111926]/88 border border-amber-500/40 rounded-xl px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-200 truncate">{stage.monsterName}</span>
              <span className="font-num font-bold text-slate-100">
                HP {Math.round(monsterHp)}/{stage.monsterMaxHp}
              </span>
            </div>

            {/* Trailing-Damage Monster HP Bar */}
            <div className="mt-1.5 relative h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
              <div
                className="absolute inset-0 w-full bg-amber-300/80 transition-transform duration-300 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0, monsterGhostHp / stage.monsterMaxHp)})`,
                }}
              />
              <div
                className="absolute inset-0 w-full bg-red-500 transition-transform duration-150 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0, monsterHp / stage.monsterMaxHp)})`,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
              <span>{stage.monsterTitle}</span>
              <span className="font-num text-red-300">ATK {stage.monsterAtk}</span>
            </div>
          </div>

          {/* Monster Sprite */}
          <div className="relative">
            <div
              className={`w-32 h-32 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 shadow-[0_14px_34px_rgba(0,0,0,0.65)] bg-[#141A29] ${
                monsterAnim === 'ko'
                  ? 'animate-ko-dissolve'
                  : monsterAnim === 'lunge'
                  ? 'animate-monster-lunge'
                  : monsterAnim === 'hurt'
                  ? 'animate-hit-shake'
                  : 'animate-rpg-float'
              }`}
              style={{ borderColor: stage.monsterTint }}
            >
              <img
                src={monsterImage}
                alt={stage.monsterName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Weapon Slash Arc Overlay */}
            {showSlash && (
              <div className="absolute -inset-4 pointer-events-none flex items-center justify-center">
                <SlashEffectSvg
                  color={weapon.accentColor}
                  className="w-36 h-36 sm:w-44 sm:h-44 animate-slash-sweep"
                />
              </div>
            )}

            {/* Monster Damage Floating Callout */}
            {callout && callout.target === 'monster' && (
              <div
                key={callout.id}
                className={`absolute -top-7 left-1/2 -translate-x-1/2 pointer-events-none font-num font-black hud-stroke animate-damage-rise whitespace-nowrap ${
                  callout.isCrit ? 'text-3xl sm:text-4xl text-amber-300' : 'text-3xl text-white'
                }`}
              >
                {callout.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM JRPG COMMAND & IDIOM CHALLENGE DOCK */}
      <section
        aria-label="成語作答區"
        className="relative z-20 w-full max-w-[1140px] mx-auto px-4 sm:px-8 pb-5"
      >
        {lexiconToast && (
          <div className="md:hidden mb-2.5 bg-[#0F2E2A]/95 border border-emerald-400/60 rounded-xl px-3.5 py-2 text-xs font-medium text-emerald-100 flex items-center gap-2">
            <BookCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{lexiconToast}</span>
          </div>
        )}
        <div className="rounded-2xl bg-[#151F30]/96 border-2 border-amber-500/45 shadow-[0_12px_36px_rgba(0,0,0,0.55)] p-4 sm:p-6">
          {turnPhase === 'wrong-review' ? (
            /* Teaching Feedback Panel on Wrong Answer */
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-bold text-red-300">怪獸反擊！先認識這個成語：</span>
                  <span className="font-display text-2xl font-bold text-amber-200">
                    {currentQuestion.idiom.idiom}
                  </span>
                  <span className="text-xs text-slate-400">
                    (粵拼：{currentQuestion.idiom.jyutping} · 拼音：{currentQuestion.idiom.pinyin})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakIdiom(currentQuestion.idiom.idiom, 'zh-HK')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#22324B] hover:bg-[#2C4161] text-xs text-amber-100 border border-amber-400/35 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>廣東話點讀</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakIdiom(currentQuestion.idiom.idiom, 'zh-TW')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#163632] hover:bg-[#1E4742] text-xs text-emerald-100 border border-emerald-400/40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>普通話點讀</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm bg-[#0F172A] rounded-xl p-4 border border-slate-700/80">
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <span className="text-amber-300 font-semibold">釋義：</span>
                    <span className="text-slate-200">{currentQuestion.idiom.meaning}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => speakIdiom(currentQuestion.idiom.meaning, 'zh-HK')}
                      className="px-2 py-1 rounded bg-[#1D2B42] hover:bg-[#283B59] text-[11px] text-amber-200 border border-amber-400/25 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>廣東話讀釋義</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakIdiom(currentQuestion.idiom.meaning, 'zh-TW')}
                      className="px-2 py-1 rounded bg-[#163632] hover:bg-[#1E4742] text-[11px] text-emerald-200 border border-emerald-400/25 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>普通話讀釋義</span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <span className="text-emerald-300 font-semibold">例句：</span>
                    <span className="text-slate-200">{currentQuestion.idiom.example}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => speakIdiom(currentQuestion.idiom.example, 'zh-HK')}
                      className="px-2 py-1 rounded bg-[#1D2B42] hover:bg-[#283B59] text-[11px] text-amber-200 border border-amber-400/25 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>廣東話讀例句</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakIdiom(currentQuestion.idiom.example, 'zh-TW')}
                      className="px-2 py-1 rounded bg-[#163632] hover:bg-[#1E4742] text-[11px] text-emerald-200 border border-emerald-400/25 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>普通話讀例句</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={advanceToNextQuestion}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] font-bold text-base flex items-center gap-2 cursor-pointer"
                >
                  <span>記住了，繼續戰鬥</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Active Idiom Question + 4 Answer Buttons with Point-and-Read (點讀) */
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-amber-300 font-medium">
                  <span>{currentQuestion.modeLabel}</span>
                  {currentQuestion.subPrompt && (
                    <>
                      <span aria-hidden="true" className="text-slate-500">
                        ·
                      </span>
                      <span className="text-slate-300 font-normal">{currentQuestion.subPrompt}</span>
                    </>
                  )}
                </div>

                {/* Question Prompt Point-and-Read Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakIdiom(
                        currentQuestion.mode === 'fill-char'
                          ? `${currentQuestion.prompt}。${currentQuestion.subPrompt ?? ''}`
                          : currentQuestion.prompt,
                        'zh-HK'
                      )
                    }
                    aria-label="廣東話點讀題目"
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#22324B] hover:bg-[#2C4161] border border-amber-400/35 text-xs font-medium text-amber-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>廣東話讀題</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speakIdiom(
                        currentQuestion.mode === 'fill-char'
                          ? `${currentQuestion.prompt}。${currentQuestion.subPrompt ?? ''}`
                          : currentQuestion.prompt,
                        'zh-TW'
                      )
                    }
                    aria-label="普通話點讀題目"
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#163632] hover:bg-[#1E4742] border border-emerald-400/40 text-xs font-medium text-emerald-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>普通話讀題</span>
                  </button>
                </div>
              </div>

              <p className="font-display text-lg sm:text-2xl font-bold text-[#FFFDF7] leading-snug mb-4">
                {currentQuestion.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isEliminated = eliminatedIndices.includes(idx);
                  const isChosen = selectedOption === idx;
                  const isCorrectOpt = idx === currentQuestion.correctIndex;

                  let cardClass =
                    'bg-[#1D2B42] hover:bg-[#243550] border-slate-600/80 hover:border-amber-400 text-[#FFF8E7]';
                  if (isEliminated) {
                    cardClass =
                      'bg-[#111827] border-slate-800 text-slate-600 opacity-45';
                  } else if (turnPhase === 'correct-anim' && isChosen && isCorrectOpt) {
                    cardClass = 'bg-emerald-700 border-emerald-300 text-white';
                  }

                  return (
                    <div
                      key={`${currentQuestion.id}-opt-${idx}`}
                      className={`min-h-[56px] rounded-xl border-2 flex items-stretch justify-between gap-2 transition-all duration-150 overflow-hidden ${cardClass}`}
                    >
                      <button
                        type="button"
                        disabled={isEliminated || turnPhase !== 'answering'}
                        onClick={() => handleAnswer(idx)}
                        className={`flex-1 px-3.5 py-2.5 text-left flex items-center gap-3 ${
                          isEliminated
                            ? 'line-through cursor-not-allowed'
                            : 'cursor-pointer'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-md bg-[#0F172A] border border-amber-400/40 font-num text-xs font-bold text-amber-300 flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-display text-lg sm:text-xl font-bold tracking-wider">
                          {opt}
                        </span>
                      </button>

                      {/* Option Point-and-Read (廣東話 / 普通話) */}
                      <div className="pr-2.5 flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isEliminated}
                          onClick={(e) => {
                            e.stopPropagation();
                            speakIdiom(opt, 'zh-HK');
                          }}
                          title={`廣東話點讀「${opt}」`}
                          aria-label={`廣東話點讀選項 ${opt}`}
                          className="min-h-[34px] px-2 py-1 rounded-lg bg-[#111926]/90 hover:bg-amber-500 hover:text-[#111926] border border-amber-400/35 text-[11px] font-bold text-amber-200 flex items-center gap-1 transition-colors cursor-pointer disabled:pointer-events-none"
                        >
                          <Volume2 className="w-3 h-3 shrink-0" />
                          <span>粵</span>
                        </button>
                        <button
                          type="button"
                          disabled={isEliminated}
                          onClick={(e) => {
                            e.stopPropagation();
                            speakIdiom(opt, 'zh-TW');
                          }}
                          title={`普通話點讀「${opt}」`}
                          aria-label={`普通話點讀選項 ${opt}`}
                          className="min-h-[34px] px-2 py-1 rounded-lg bg-[#111926]/90 hover:bg-emerald-400 hover:text-[#111926] border border-emerald-400/40 text-[11px] font-bold text-emerald-200 flex items-center gap-1 transition-colors cursor-pointer disabled:pointer-events-none"
                        >
                          <Volume2 className="w-3 h-3 shrink-0" />
                          <span>普</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PAUSE MODAL */}
      {isPaused && turnPhase !== 'victory' && turnPhase !== 'defeat' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="遊戲已暫停"
          className="fixed inset-0 z-40 bg-[#0B111C]/82 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] rounded-2xl bg-[#182436] border-2 border-amber-400/50 p-6 shadow-2xl text-center">
            <h2 className="font-display text-2xl font-bold text-amber-100">戰鬥暫停</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              {stage.name} · {stage.monsterName}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-xs text-slate-400">已答對</div>
                <div className="font-num text-xl font-bold text-emerald-300 mt-0.5">
                  {correctCount}
                </div>
              </div>
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-xs text-slate-400">最高連擊</div>
                <div className="font-num text-xl font-bold text-amber-300 mt-0.5">
                  {bestCombo}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full min-h-[46px] rounded-xl bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] font-bold cursor-pointer"
              >
                繼續戰鬥
              </button>
              <button
                type="button"
                onClick={() => {
                  onTogglePause();
                  resetBattle();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#22324B] hover:bg-[#2C405F] text-slate-100 font-medium border border-slate-600 cursor-pointer"
              >
                重新挑戰本關
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full min-h-[44px] rounded-xl bg-[#111926] hover:bg-[#1A2538] text-slate-300 font-medium border border-slate-700 cursor-pointer"
              >
                返回關卡地圖
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {turnPhase === 'victory' && victorySnapshot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="討伐勝利"
          className="fixed inset-0 z-40 bg-[#0B111C]/86 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-[490px] rounded-2xl bg-[#182436] border-2 border-amber-400 p-6 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-amber-400/20 border border-amber-300 flex items-center justify-center text-amber-300 mb-2">
                <Trophy className="w-6 h-6" />
              </div>
              <h2 className="font-display text-3xl font-bold text-[#FEF3C7]">討伐勝利！</h2>
              <p className="mt-1 text-sm text-slate-300">
                成功擊退 {stage.monsterName}，通關「{stage.name}」
              </p>

              {/* Star Rating */}
              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-7 h-7 ${
                      victorySnapshot.stars >= n
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Mastery Stats */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">答對題數</div>
                <div className="font-num text-xl font-bold text-emerald-300">{correctCount}</div>
              </div>
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">最高連擊</div>
                <div className="font-num text-xl font-bold text-amber-300">
                  {victorySnapshot.bestCombo}
                </div>
              </div>
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">獲得金幣</div>
                <div className="font-num text-xl font-bold text-amber-200">
                  +{stage.rewardGold}
                </div>
              </div>
            </div>

            {/* Newly Unlocked Weapon Drop */}
            {victorySnapshot.unlockedWeapon && (
              <div className="mt-4 rounded-xl bg-[#112233] border border-amber-400/60 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#0D1624] border border-amber-300/50 flex items-center justify-center shrink-0">
                    <WeaponSvg
                      type={victorySnapshot.unlockedWeapon.icon}
                      accentColor={victorySnapshot.unlockedWeapon.accentColor}
                      className="w-9 h-9"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>贏得全新神兵武器！</span>
                    </div>
                    <div className="font-display font-bold text-lg text-[#FFF8E7] truncate">
                      {victorySnapshot.unlockedWeapon.name}
                    </div>
                    <div className="text-xs font-num text-slate-300">
                      ATK {victorySnapshot.unlockedWeapon.atk} · 暴擊{' '}
                      {Math.round(victorySnapshot.unlockedWeapon.critChance * 100)}%
                      {victorySnapshot.unlockedWeapon.bonusShield > 0 &&
                        ` · 護盾 ${victorySnapshot.unlockedWeapon.bonusShield}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={victorySnapshot.weaponEquipped}
                  onClick={() => {
                    if (!victorySnapshot.unlockedWeapon) return;
                    onEquipWeapon(victorySnapshot.unlockedWeapon.id);
                    setVictorySnapshot((prev) =>
                      prev ? { ...prev, weaponEquipped: true } : prev
                    );
                  }}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    victorySnapshot.weaponEquipped
                      ? 'bg-emerald-700 text-emerald-100 cursor-default'
                      : 'bg-amber-400 hover:bg-amber-300 text-[#111926]'
                  }`}
                >
                  {victorySnapshot.weaponEquipped ? '已裝備' : '立即裝備'}
                </button>
              </div>
            )}

            {/* Auto-Collected Idioms List with Point-and-Read */}
            {solvedIdioms.length > 0 && (
              <div className="mt-4 rounded-xl bg-[#111926] border border-emerald-500/35 p-3.5">
                <div className="text-xs text-emerald-300 font-medium mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <BookCheck className="w-4 h-4" />
                    <span>
                      本關收錄至字詞庫（新增 {newlyUnlockedIdioms.length} 個 · 溫習{' '}
                      {solvedIdioms.length} 個）
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-400">點按粵／普可即時發音</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {solvedIdioms.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-[#182436] border border-slate-700 px-2.5 py-1.5 flex items-center gap-2"
                    >
                      <span className="text-sm font-display font-bold text-amber-100">
                        {item.idiom}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakIdiom(item.idiom, 'zh-HK')}
                        title={`廣東話點讀「${item.idiom}」`}
                        className="px-1.5 py-0.5 rounded bg-[#22324B] hover:bg-amber-500 hover:text-[#111926] text-[10px] font-bold text-amber-200 border border-amber-400/30 cursor-pointer"
                      >
                        粵
                      </button>
                      <button
                        type="button"
                        onClick={() => speakIdiom(item.idiom, 'zh-TW')}
                        title={`普通話點讀「${item.idiom}」`}
                        className="px-1.5 py-0.5 rounded bg-[#163632] hover:bg-emerald-400 hover:text-[#111926] text-[10px] font-bold text-emerald-200 border border-emerald-400/35 cursor-pointer"
                      >
                        普
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onExitToMap}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sword className="w-4 h-4" />
                <span>返回地圖繼續闖關</span>
              </button>
              <button
                type="button"
                onClick={resetBattle}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-[#22324B] hover:bg-[#2C4161] text-slate-100 font-medium border border-slate-600 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>再玩一次</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL */}
      {turnPhase === 'defeat' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="挑戰失敗"
          className="fixed inset-0 z-40 bg-[#0B111C]/86 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[430px] rounded-2xl bg-[#182436] border-2 border-red-400/55 p-6 shadow-2xl text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-500/20 border border-red-400/60 flex items-center justify-center text-red-300 mb-2">
              <Shield className="w-6 h-6" />
            </div>
            <h2 className="font-display text-3xl font-bold text-red-200">勇者暫退</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              不要氣餒，重整旗鼓再向 {stage.monsterName} 發起挑戰！
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">已答對</div>
                <div className="font-num text-xl font-bold text-emerald-300">{correctCount}</div>
              </div>
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">怪獸餘血</div>
                <div className="font-num text-xl font-bold text-red-300">{monsterHp}</div>
              </div>
              <div className="rounded-xl bg-[#111926] border border-slate-700 p-3">
                <div className="text-[11px] text-slate-400">最高連擊</div>
                <div className="font-num text-xl font-bold text-amber-300">{bestCombo}</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={resetBattle}
                className="w-full min-h-[48px] rounded-xl bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] font-bold text-base cursor-pointer"
              >
                再次挑戰
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full min-h-[44px] rounded-xl bg-[#22324B] hover:bg-[#2C4161] text-slate-100 font-medium border border-slate-600 cursor-pointer"
              >
                返回關卡地圖
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full min-h-[40px] rounded-xl text-sm text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                回到主畫面
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
