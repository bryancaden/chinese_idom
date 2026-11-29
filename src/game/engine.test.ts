import test from 'node:test';
import assert from 'node:assert/strict';
import { IDIOMS, GRADE_CURRICULUM, ALL_CATEGORIES } from '../data/idioms';
import { STAGES, WEAPONS, getStageById, getWeaponById } from '../data/rpgData';
import {
  applyStageVictory,
  buildStageQuestionQueue,
  calculateBattleStars,
  calculateHeroAttack,
  calculateMonsterAttack,
  createInitialProgress,
  generateBattleQuestion,
  getGradeCompletionStats,
  getHeroLevel,
  getIdiomMasteryStars,
  getStageIdioms,
  isStageUnlocked,
  recordCorrectIdiom,
  recordLexiconReview,
} from './engine';

function makeSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('curriculum dataset covers all 278 PDF idioms (275 graded + 3 高小延伸) across 6 grades and 30 stages', () => {
  assert.equal(GRADE_CURRICULUM.length, 6);
  assert.equal(STAGES.length, 30);
  assert.equal(IDIOMS.length, 278);

  const countByGrade: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const entry of IDIOMS) {
    countByGrade[entry.grade] += 1;
    assert.equal(Array.from(entry.idiom).length, 4, `${entry.idiom} should be 4 characters`);
    assert.ok(entry.meaning.length >= 4, `${entry.idiom} meaning should be non-empty`);
    assert.ok(entry.example.includes(entry.idiom), `${entry.idiom} example must include the idiom`);
    assert.ok(entry.blankSentence.includes('＿＿＿＿'), `${entry.idiom} blankSentence must have blank`);
  }

  assert.equal(countByGrade[1], 43, 'P1 should have 43 idioms');
  assert.equal(countByGrade[2], 43, 'P2 should have 43 idioms');
  assert.equal(countByGrade[3], 49, 'P3 should have 49 idioms');
  assert.equal(countByGrade[4], 51, 'P4 should have 51 idioms');
  assert.equal(countByGrade[5], 44, 'P5 should have 44 idioms');
  assert.equal(countByGrade[6], 48, 'P6 should have 45 + 3 高小延伸 = 48 idioms');

  const uniqueIds = new Set(IDIOMS.map((i) => i.id));
  assert.equal(uniqueIds.size, 278, 'All 278 idiom IDs must be unique');

  for (const cat of ALL_CATEGORIES) {
    const catCount = IDIOMS.filter((i) => i.category === cat).length;
    assert.ok(catCount > 0, `Category ${cat} must have at least 1 idiom`);
  }

  for (const stage of STAGES) {
    const stageIdioms = getStageIdioms(stage);
    assert.ok(stageIdioms.length >= 5, `${stage.id} should have at least 5 idioms (got ${stageIdioms.length})`);
    assert.ok(WEAPONS.some((w) => w.id === stage.rewardWeaponId), `${stage.id} weapon reward exists`);
  }
});

test('stage unlock rules open non-boss stages 1-4 in every grade and unlock boss stage 5 after clearing any non-boss stage', () => {
  const initial = createInitialProgress();
  assert.equal(isStageUnlocked(getStageById('stage-1-1'), initial.clearedStages), true);
  assert.equal(isStageUnlocked(getStageById('stage-1-4'), initial.clearedStages), true);
  assert.equal(isStageUnlocked(getStageById('stage-6-1'), initial.clearedStages), true);
  assert.equal(isStageUnlocked(getStageById('stage-6-4'), initial.clearedStages), true);
  assert.equal(isStageUnlocked(getStageById('stage-1-5'), initial.clearedStages), false);
  assert.equal(isStageUnlocked(getStageById('stage-6-5'), initial.clearedStages), false);

  const { nextProgress } = applyStageVictory(initial, getStageById('stage-1-2'), 3, 4, 1000);
  assert.equal(isStageUnlocked(getStageById('stage-1-5'), nextProgress.clearedStages), true);
  assert.equal(isStageUnlocked(getStageById('stage-2-5'), nextProgress.clearedStages), false);
});

test('question generator and single-category focus filter work accurately for all 3 modes', () => {
  const rng = makeSeededRng(42);
  const sample = IDIOMS[0];

  for (const mode of ['context', 'meaning', 'fill-char'] as const) {
    const q = generateBattleQuestion(sample, mode, IDIOMS, rng);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    if (mode === 'fill-char') {
      assert.equal(q.options[q.correctIndex], Array.from(sample.idiom)[sample.missingCharIndex]);
    } else {
      assert.equal(q.options[q.correctIndex], sample.idiom);
    }
  }

  const stage41 = getStageById('stage-4-1');
  const fullQueue = buildStageQuestionQueue(stage41, makeSeededRng(99));
  assert.equal(fullQueue.length, 14); // 9 動物成語 + 5 數字成語 in P4

  const animalOnlyQueue = buildStageQuestionQueue(stage41, makeSeededRng(99), '動物成語');
  assert.equal(animalOnlyQueue.length, 9);
  assert.ok(animalOnlyQueue.every((q) => q.idiom.category === '動物成語'));
});

test('combat damage scales with weapon ATK, combo multiplier, critical hit, and weapon shield', () => {
  const starter = getWeaponById('w-starter');
  const legend = getWeaponById('w-p6-vir');
  const stage1 = getStageById('stage-1-1');

  const baseHit = calculateHeroAttack(starter, stage1, 1, () => 0.99);
  const comboCritHit = calculateHeroAttack(starter, stage1, 3, () => 0.99);
  const legendHit = calculateHeroAttack(legend, stage1, 1, () => 0.99);

  assert.equal(baseHit.isCrit, false);
  assert.equal(comboCritHit.isCrit, true);
  assert.equal(comboCritHit.isComboSkill, true);
  assert.ok(comboCritHit.damage > baseHit.damage);
  assert.ok(legendHit.damage > baseHit.damage);

  const unshieldedDamage = calculateMonsterAttack(stage1, starter);
  const shieldedDamage = calculateMonsterAttack(stage1, legend);
  assert.ok(shieldedDamage < unshieldedDamage);
  assert.ok(shieldedDamage >= 8);
});

test('answering correctly auto-adds idioms to lexicon and grows mastery stars', () => {
  const initial = createInitialProgress();
  const first = recordCorrectIdiom(initial.lexicon, 'p1-num-1', 100);
  assert.equal(first.isNew, true);
  assert.equal(getIdiomMasteryStars(first.nextLexicon['p1-num-1']), 1);

  const second = recordCorrectIdiom(first.nextLexicon, 'p1-num-1', 200);
  assert.equal(second.isNew, false);
  assert.equal(getIdiomMasteryStars(second.nextLexicon['p1-num-1']), 2);

  const reviewed1 = recordLexiconReview(second.nextLexicon, 'p1-num-1');
  const reviewed2 = recordLexiconReview(reviewed1, 'p1-num-1');
  assert.equal(getIdiomMasteryStars(reviewed2['p1-num-1']), 3);
});

test('stage victory awards new weapon once, updates gold/xp/stars, and computes grade stats', () => {
  const initial = createInitialProgress();
  const stage1 = getStageById('stage-1-1');

  const firstClear = applyStageVictory(initial, stage1, 2, 3, 500);
  assert.equal(firstClear.unlockedWeapon?.id, 'w-p1-num');
  assert.ok(firstClear.nextProgress.unlockedWeaponIds.includes('w-p1-num'));
  assert.equal(firstClear.nextProgress.gold, stage1.rewardGold);
  assert.equal(firstClear.nextProgress.clearedStages['stage-1-1'].stars, 2);

  const secondClear = applyStageVictory(firstClear.nextProgress, stage1, 3, 5, 900);
  assert.equal(secondClear.unlockedWeapon, null);
  assert.equal(secondClear.nextProgress.clearedStages['stage-1-1'].stars, 3);
  assert.equal(secondClear.nextProgress.clearedStages['stage-1-1'].bestCombo, 5);
  assert.ok(getHeroLevel(secondClear.nextProgress.xp) >= 2);

  const gradeStats = getGradeCompletionStats(1, secondClear.nextProgress);
  assert.equal(gradeStats.cleared, 1);
  assert.equal(gradeStats.total, 5);
  assert.equal(gradeStats.lexiconTotal, 43);

  assert.equal(calculateBattleStars(100, 100, 0), 3);
  assert.equal(calculateBattleStars(60, 100, 2), 2);
  assert.equal(calculateBattleStars(20, 100, 4), 1);
});
