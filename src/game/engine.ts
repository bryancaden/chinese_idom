import { IDIOMS, type GradeLevel, type IdiomCategory, type IdiomEntry } from '../data/idioms';
import { STAGES, WEAPONS, getWeaponById, type StageConfig, type Weapon } from '../data/rpgData';

export type QuestionMode = 'context' | 'meaning' | 'fill-char';

export interface BattleQuestion {
  id: string;
  mode: QuestionMode;
  modeLabel: string;
  idiom: IdiomEntry;
  prompt: string;
  subPrompt?: string;
  options: string[];
  correctIndex: number;
}

export interface LexiconRecord {
  idiomId: string;
  correctCount: number;
  reviewCount: number;
  unlockedAt: number;
}

export interface StageClearRecord {
  stars: number;
  bestCombo: number;
  clearedAt: number;
}

export interface PlayerProgress {
  unlockedWeaponIds: string[];
  equippedWeaponId: string;
  clearedStages: Record<string, StageClearRecord>;
  lexicon: Record<string, LexiconRecord>;
  gold: number;
  xp: number;
  totalCorrect: number;
  totalBattlesWon: number;
}

export const STORAGE_KEY = 'idiom-hero-rpg-save-v1';

export function createInitialProgress(): PlayerProgress {
  return {
    unlockedWeaponIds: ['w-starter'],
    equippedWeaponId: 'w-starter',
    clearedStages: {},
    lexicon: {},
    gold: 0,
    xp: 0,
    totalCorrect: 0,
    totalBattlesWon: 0,
  };
}

export function getHeroLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 120) + 1);
}

export function getHeroMaxHp(xp: number): number {
  const level = getHeroLevel(xp);
  return 100 + (level - 1) * 12;
}

export function getXpToNextLevel(xp: number): { current: number; needed: number } {
  return {
    current: xp % 120,
    needed: 120,
  };
}

export function isStageUnlocked(
  stage: StageConfig,
  clearedStages: Record<string, StageClearRecord>
): boolean {
  // All non-boss stages (Stages 1 to 4 of every grade) are immediately open so students can practise any category in their grade.
  if (!stage.isBoss) return true;
  // Boss stage unlocks after clearing any stage in the same grade.
  return [1, 2, 3, 4].some((order) => Boolean(clearedStages[`stage-${stage.grade}-${order}`]));
}

export function getStageIdioms(
  stage: StageConfig,
  categoryFilter?: IdiomCategory | null
): IdiomEntry[] {
  const allowedCategories = categoryFilter
    ? [categoryFilter]
    : stage.categories;
  const filtered = IDIOMS.filter(
    (entry) => entry.grade === stage.grade && allowedCategories.includes(entry.category)
  );
  return filtered.length > 0
    ? filtered
    : IDIOMS.filter((entry) => entry.grade === stage.grade && stage.categories.includes(entry.category));
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const COMMON_DISTRACTOR_CHARS = [
  '山', '水', '風', '雲', '心', '意', '馬', '虎', '龍', '鳥',
  '花', '石', '金', '木', '火', '日', '月', '天', '地', '人',
  '千', '萬', '百', '十', '一', '三', '五', '七', '八', '九',
  '書', '劍', '舟', '針', '羊', '兔', '蛇', '蛙', '牛', '雞',
  '神', '氣', '力', '功', '德', '義', '智', '信', '仁', '勇',
];

export function generateBattleQuestion(
  idiom: IdiomEntry,
  mode: QuestionMode,
  allIdioms: readonly IdiomEntry[] = IDIOMS,
  rng: () => number = Math.random
): BattleQuestion {
  if (mode === 'fill-char') {
    const chars = Array.from(idiom.idiom);
    const idx = Math.min(Math.max(0, idiom.missingCharIndex), chars.length - 1);
    const answerChar = chars[idx];
    const masked = chars.map((c, i) => (i === idx ? '＿' : c)).join('');

    const sameGradeChars = allIdioms
      .filter((item) => item.id !== idiom.id && item.grade === idiom.grade)
      .flatMap((item) => Array.from(item.idiom));

    const candidatePool = Array.from(
      new Set([...sameGradeChars, ...COMMON_DISTRACTOR_CHARS])
    ).filter((ch) => ch !== answerChar && !chars.includes(ch));

    const distractors = shuffleWithRng(candidatePool, rng).slice(0, 3);
    const options = shuffleWithRng([answerChar, ...distractors], rng);

    return {
      id: `${idiom.id}-fill-${idx}`,
      mode,
      modeLabel: '缺字補全',
      idiom,
      prompt: `請選出空缺的字，補全成語：「${masked}」`,
      subPrompt: `提示：${idiom.meaning}`,
      options,
      correctIndex: options.indexOf(answerChar),
    };
  }

  // Pick 3 distractors preferring same grade & category, then same grade, then others (ensuring distinct idiom strings)
  const sameCategory = allIdioms.filter(
    (item) => item.id !== idiom.id && item.idiom !== idiom.idiom && item.category === idiom.category
  );
  const sameGrade = allIdioms.filter(
    (item) =>
      item.id !== idiom.id &&
      item.idiom !== idiom.idiom &&
      item.grade === idiom.grade &&
      item.category !== idiom.category
  );
  const others = allIdioms.filter(
    (item) => item.id !== idiom.id && item.idiom !== idiom.idiom && item.grade !== idiom.grade
  );

  const combinedCandidates = [
    ...shuffleWithRng(sameCategory, rng),
    ...shuffleWithRng(sameGrade, rng),
    ...shuffleWithRng(others, rng),
  ];

  const seenIdioms = new Set<string>([idiom.idiom]);
  const distractorWords: string[] = [];
  for (const candidate of combinedCandidates) {
    if (!seenIdioms.has(candidate.idiom)) {
      seenIdioms.add(candidate.idiom);
      distractorWords.push(candidate.idiom);
      if (distractorWords.length === 3) break;
    }
  }

  const options = shuffleWithRng([idiom.idiom, ...distractorWords], rng);

  if (mode === 'meaning') {
    return {
      id: `${idiom.id}-meaning`,
      mode,
      modeLabel: '釋義配對',
      idiom,
      prompt: `以下哪個成語的意思是：「${idiom.meaning}」`,
      subPrompt: `類別：${idiom.category}${idiom.sourceNote ? ` ・ ${idiom.sourceNote}` : ''}`,
      options,
      correctIndex: options.indexOf(idiom.idiom),
    };
  }

  return {
    id: `${idiom.id}-context`,
    mode: 'context',
    modeLabel: '語境填空',
    idiom,
    prompt: idiom.blankSentence,
    subPrompt: `選出最適合填入句中橫線的成語（${idiom.category}）`,
    options,
    correctIndex: options.indexOf(idiom.idiom),
  };
}

export function buildStageQuestionQueue(
  stage: StageConfig,
  rng: () => number = Math.random,
  categoryFilter?: IdiomCategory | null
): BattleQuestion[] {
  const stageIdioms = shuffleWithRng(getStageIdioms(stage, categoryFilter), rng);
  const modes: QuestionMode[] = ['context', 'meaning', 'fill-char', 'context', 'meaning'];
  return stageIdioms.map((idiom, idx) =>
    generateBattleQuestion(idiom, modes[idx % modes.length], IDIOMS, rng)
  );
}

export function calculateHeroAttack(
  weapon: Weapon,
  stage: StageConfig,
  combo: number,
  rng: () => number = Math.random
): { damage: number; isCrit: boolean; isComboSkill: boolean } {
  const effectiveCombo = Math.max(1, combo);
  const isComboSkill = effectiveCombo >= 3;
  const comboMultiplier = 1 + Math.min(effectiveCombo - 1, 4) * 0.14;
  // Scale slightly by grade so jumping straight to a higher grade remains fair while better weapons dominate
  const gradeAid = (stage.grade - 1) * 5;
  const critRoll = rng();
  const isCrit = critRoll < weapon.critChance || effectiveCombo % 3 === 0;
  const critMultiplier = isCrit ? 1.45 : 1;

  const rawDamage = (weapon.atk + gradeAid) * comboMultiplier * critMultiplier;
  return {
    damage: Math.max(1, Math.round(rawDamage)),
    isCrit,
    isComboSkill,
  };
}

export function calculateMonsterAttack(stage: StageConfig, weapon: Weapon): number {
  const mitigation = Math.floor(weapon.bonusShield * 0.45);
  return Math.max(8, Math.round(stage.monsterAtk - mitigation));
}

export function calculateBattleStars(
  heroHp: number,
  heroMaxHp: number,
  wrongCount: number
): 1 | 2 | 3 {
  if (wrongCount === 0 && heroHp >= heroMaxHp * 0.8) return 3;
  if (wrongCount <= 2 && heroHp >= heroMaxHp * 0.4) return 2;
  return 1;
}

export function recordCorrectIdiom(
  lexicon: Record<string, LexiconRecord>,
  idiomId: string,
  now: number = Date.now()
): { nextLexicon: Record<string, LexiconRecord>; isNew: boolean } {
  const existing = lexicon[idiomId];
  if (existing) {
    return {
      isNew: false,
      nextLexicon: {
        ...lexicon,
        [idiomId]: {
          ...existing,
          correctCount: existing.correctCount + 1,
        },
      },
    };
  }
  return {
    isNew: true,
    nextLexicon: {
      ...lexicon,
      [idiomId]: {
        idiomId,
        correctCount: 1,
        reviewCount: 0,
        unlockedAt: now,
      },
    },
  };
}

export function recordLexiconReview(
  lexicon: Record<string, LexiconRecord>,
  idiomId: string
): Record<string, LexiconRecord> {
  const existing = lexicon[idiomId];
  if (!existing) return lexicon;
  return {
    ...lexicon,
    [idiomId]: {
      ...existing,
      reviewCount: existing.reviewCount + 1,
    },
  };
}

export function getIdiomMasteryStars(record: LexiconRecord | undefined): 0 | 1 | 2 | 3 {
  if (!record) return 0;
  const total = record.correctCount + record.reviewCount;
  if (total >= 4) return 3;
  if (total >= 2) return 2;
  return 1;
}

export function applyStageVictory(
  progress: PlayerProgress,
  stage: StageConfig,
  stars: 1 | 2 | 3,
  bestCombo: number,
  now: number = Date.now()
): { nextProgress: PlayerProgress; unlockedWeapon: Weapon | null } {
  const alreadyHasWeapon = progress.unlockedWeaponIds.includes(stage.rewardWeaponId);
  const unlockedWeapon = alreadyHasWeapon ? null : getWeaponById(stage.rewardWeaponId);

  const prevClear = progress.clearedStages[stage.id];
  const nextClear: StageClearRecord = {
    stars: Math.max(prevClear?.stars ?? 0, stars),
    bestCombo: Math.max(prevClear?.bestCombo ?? 0, bestCombo),
    clearedAt: now,
  };

  const xpGain = 55 + stage.grade * 15 + stars * 10;

  return {
    unlockedWeapon,
    nextProgress: {
      ...progress,
      unlockedWeaponIds: alreadyHasWeapon
        ? progress.unlockedWeaponIds
        : [...progress.unlockedWeaponIds, stage.rewardWeaponId],
      clearedStages: {
        ...progress.clearedStages,
        [stage.id]: nextClear,
      },
      gold: progress.gold + stage.rewardGold,
      xp: progress.xp + xpGain,
      totalBattlesWon: progress.totalBattlesWon + 1,
    },
  };
}

export function getGradeCompletionStats(
  grade: GradeLevel,
  progress: PlayerProgress
): { cleared: number; total: number; lexiconCollected: number; lexiconTotal: number } {
  const gradeStages = STAGES.filter((s) => s.grade === grade);
  const cleared = gradeStages.filter((s) => Boolean(progress.clearedStages[s.id])).length;
  const gradeIdioms = IDIOMS.filter((i) => i.grade === grade);
  const lexiconCollected = gradeIdioms.filter((i) => Boolean(progress.lexicon[i.id])).length;
  return {
    cleared,
    total: gradeStages.length,
    lexiconCollected,
    lexiconTotal: gradeIdioms.length,
  };
}

export function loadPlayerProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const validWeaponIds = new Set(WEAPONS.map((w) => w.id));
    const unlockedWeaponIds = Array.isArray(parsed.unlockedWeaponIds)
      ? Array.from(
          new Set(['w-starter', ...parsed.unlockedWeaponIds.filter((id) => validWeaponIds.has(id))])
        )
      : ['w-starter'];
    const equippedWeaponId =
      typeof parsed.equippedWeaponId === 'string' &&
      unlockedWeaponIds.includes(parsed.equippedWeaponId)
        ? parsed.equippedWeaponId
        : 'w-starter';

    return {
      unlockedWeaponIds,
      equippedWeaponId,
      clearedStages:
        parsed.clearedStages && typeof parsed.clearedStages === 'object'
          ? parsed.clearedStages
          : {},
      lexicon:
        parsed.lexicon && typeof parsed.lexicon === 'object' ? parsed.lexicon : {},
      gold: typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) ? parsed.gold : 0,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      totalCorrect:
        typeof parsed.totalCorrect === 'number' && Number.isFinite(parsed.totalCorrect)
          ? parsed.totalCorrect
          : 0,
      totalBattlesWon:
        typeof parsed.totalBattlesWon === 'number' && Number.isFinite(parsed.totalBattlesWon)
          ? parsed.totalBattlesWon
          : 0,
    };
  } catch {
    return createInitialProgress();
  }
}

export function savePlayerProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
