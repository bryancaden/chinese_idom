/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { IDIOMS, type GradeLevel, type IdiomCategory, type IdiomEntry } from './data/idioms';
import { STAGES, getWeaponById, type StageConfig } from './data/rpgData';
import {
  applyStageVictory,
  getHeroMaxHp,
  loadPlayerProgress,
  recordCorrectIdiom,
  recordLexiconReview,
  savePlayerProgress,
  type PlayerProgress,
} from './game/engine';
import { soundFx } from './utils/audio';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapView } from './components/WorldMapView';
import { BattleArena } from './components/BattleArena';
import { LexiconModal } from './components/LexiconModal';
import { WeaponArmoryModal } from './components/WeaponArmoryModal';
import { CurriculumGuideModal } from './components/CurriculumGuideModal';

type ScreenMode = 'title' | 'map' | 'battle';
type ActiveOverlay = 'none' | 'lexicon' | 'armory' | 'guide';

function shouldAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>(() => (shouldAutoStart() ? 'map' : 'title'));
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(1);
  const [activeStage, setActiveStage] = useState<StageConfig | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<IdiomCategory | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [battleOutcome, setBattleOutcome] = useState<'playing' | 'victory' | 'defeat'>('playing');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [muted, setMuted] = useState(false);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadPlayerProgress());

  // Persist player progress automatically
  useEffect(() => {
    savePlayerProgress(progress);
  }, [progress]);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    let state: 'title' | 'playing' | 'paused' | 'gameover' = 'title';
    if (screen === 'title') {
      state = 'title';
    } else if (screen === 'battle') {
      if (battleOutcome === 'victory' || battleOutcome === 'defeat') {
        state = 'gameover';
      } else if (isPaused) {
        state = 'paused';
      } else {
        state = 'playing';
      }
    } else {
      state = 'playing';
    }
    document.body.dataset.state = state;
  }, [battleOutcome, isPaused, screen]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundFx.toggleMute();
    setMuted(nextMuted);
  }, []);

  // Global keyboard shortcuts (M for Mute, Escape/P for Pause or closing modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
        return;
      }
      if (e.key === 'Escape') {
        if (overlay !== 'none') {
          e.preventDefault();
          setOverlay('none');
          return;
        }
        if (screen === 'battle' && battleOutcome === 'playing') {
          e.preventDefault();
          setIsPaused((p) => !p);
          return;
        }
      }
      if (e.key.toLowerCase() === 'p' && screen === 'battle' && battleOutcome === 'playing' && overlay === 'none') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [battleOutcome, handleToggleMute, overlay, screen]);

  const handleStartFromTitle = useCallback(() => {
    soundFx.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setOverlay('none');
    setScreen('map');
  }, []);

  const handleStartStage = useCallback(
    (stage: StageConfig, categoryFilter: IdiomCategory | null = null) => {
      soundFx.playClick();
      setActiveStage(stage);
      setActiveCategoryFilter(categoryFilter);
      setBattleOutcome('playing');
      setIsPaused(false);
      setOverlay('none');
      setScreen('battle');
    },
    []
  );

  const handleIdiomSolved = useCallback(
    (idiom: IdiomEntry): boolean => {
      const isNew = !progress.lexicon[idiom.id];
      setProgress((prev) => {
        const result = recordCorrectIdiom(prev.lexicon, idiom.id);
        return {
          ...prev,
          lexicon: result.nextLexicon,
          totalCorrect: prev.totalCorrect + 1,
        };
      });
      return isNew;
    },
    [progress.lexicon]
  );

  const handleBattleVictory = useCallback(
    (result: {
      stars: 1 | 2 | 3;
      bestCombo: number;
      solvedIdioms: IdiomEntry[];
      newlyUnlockedIdioms: IdiomEntry[];
    }) => {
      if (!activeStage) return { unlockedWeapon: null };
      const outcome = applyStageVictory(
        progress,
        activeStage,
        result.stars,
        result.bestCombo
      );
      setProgress((prev) => {
        const latestOutcome = applyStageVictory(
          prev,
          activeStage,
          result.stars,
          result.bestCombo
        );
        return latestOutcome.nextProgress;
      });
      return { unlockedWeapon: outcome.unlockedWeapon };
    },
    [activeStage, progress]
  );

  const handleEquipWeapon = useCallback((weaponId: string) => {
    setProgress((prev) => {
      if (!prev.unlockedWeaponIds.includes(weaponId)) return prev;
      return {
        ...prev,
        equippedWeaponId: weaponId,
      };
    });
  }, []);

  const handleMarkReviewed = useCallback((idiomId: string) => {
    setProgress((prev) => ({
      ...prev,
      lexicon: recordLexiconReview(prev.lexicon, idiomId),
    }));
  }, []);

  const handleJumpToGrade = useCallback((grade: GradeLevel) => {
    soundFx.playClick();
    setSelectedGrade(grade);
    setOverlay('none');
    setScreen('map');
  }, []);

  const equippedWeapon = getWeaponById(progress.equippedWeaponId);
  const heroMaxHp = getHeroMaxHp(progress.xp);
  const collectedIds = useMemo(() => new Set(Object.keys(progress.lexicon)), [progress.lexicon]);

  return (
    <div className="w-full min-h-screen bg-[#111926] text-[#F6F1E3]">
      {screen === 'title' && (
        <TitleScreen
          collectedCount={collectedIds.size}
          totalIdioms={IDIOMS.length}
          clearedStageCount={Object.keys(progress.clearedStages).length}
          totalStages={STAGES.length}
          muted={muted}
          onStart={handleStartFromTitle}
          onOpenLexicon={() => {
            soundFx.playClick();
            setOverlay('lexicon');
          }}
          onOpenGuide={() => {
            soundFx.playClick();
            setOverlay('guide');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'map' && (
        <WorldMapView
          selectedGrade={selectedGrade}
          progress={progress}
          muted={muted}
          onSelectGrade={(g) => {
            soundFx.playClick();
            setSelectedGrade(g);
          }}
          onStartStage={handleStartStage}
          onOpenArmory={() => {
            soundFx.playClick();
            setOverlay('armory');
          }}
          onOpenLexicon={() => {
            soundFx.playClick();
            setOverlay('lexicon');
          }}
          onOpenGuide={() => {
            soundFx.playClick();
            setOverlay('guide');
          }}
          onReturnTitle={() => {
            soundFx.playClick();
            setScreen('title');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'battle' && activeStage && (
        <BattleArena
          key={`${activeStage.id}-${activeCategoryFilter ?? 'all'}`}
          stage={activeStage}
          categoryFilter={activeCategoryFilter}
          weapon={equippedWeapon}
          heroMaxHp={heroMaxHp}
          isPaused={isPaused}
          muted={muted}
          onTogglePause={() => {
            soundFx.playClick();
            setIsPaused((p) => !p);
          }}
          onToggleMute={handleToggleMute}
          onIdiomSolved={handleIdiomSolved}
          onVictory={handleBattleVictory}
          onEquipWeapon={handleEquipWeapon}
          onExitToMap={() => {
            soundFx.playClick();
            setIsPaused(false);
            setBattleOutcome('playing');
            setScreen('map');
          }}
          onReturnTitle={() => {
            soundFx.playClick();
            setIsPaused(false);
            setBattleOutcome('playing');
            setScreen('title');
          }}
          onOutcomeChange={setBattleOutcome}
        />
      )}

      {overlay === 'lexicon' && (
        <LexiconModal
          lexicon={progress.lexicon}
          onMarkReviewed={handleMarkReviewed}
          onClose={() => {
            soundFx.playClick();
            setOverlay('none');
          }}
        />
      )}

      {overlay === 'armory' && (
        <WeaponArmoryModal
          unlockedWeaponIds={progress.unlockedWeaponIds}
          equippedWeaponId={progress.equippedWeaponId}
          onEquipWeapon={handleEquipWeapon}
          onClose={() => {
            soundFx.playClick();
            setOverlay('none');
          }}
        />
      )}

      {overlay === 'guide' && (
        <CurriculumGuideModal
          collectedIds={collectedIds}
          onJumpToGrade={handleJumpToGrade}
          onClose={() => {
            soundFx.playClick();
            setOverlay('none');
          }}
        />
      )}
    </div>
  );
}
