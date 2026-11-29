export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type IdiomCategory =
  | '動物成語'
  | '數字成語'
  | '自然景物'
  | '品德修養'
  | '學習態度'
  | '情感'
  | '時間'
  | '身體'
  | '顏色'
  | '其他'
  | '高小延伸';

export interface IdiomEntry {
  id: string;
  idiom: string;
  grade: GradeLevel;
  category: IdiomCategory;
  jyutping: string;
  pinyin: string;
  meaning: string;
  origin: string;
  example: string;
  blankSentence: string;
  missingCharIndex: number;
  synonym: string;
  antonym: string;
  sourceNote?: string;
}

export interface CompactIdiomSeed {
  id: string;
  idiom: string;
  grade: GradeLevel;
  category: IdiomCategory;
  meaning: string;
  example: string;
  jyutping: string;
  pinyin: string;
  origin: string;
  synonym: string;
  antonym: string;
  missingCharIndex?: number;
  sourceNote?: string;
}

export function expandIdiomSeeds(seeds: readonly CompactIdiomSeed[]): IdiomEntry[] {
  return seeds.map((seed, idx) => {
    const blankSentence = seed.example.includes(seed.idiom)
      ? seed.example.replace(seed.idiom, '＿＿＿＿')
      : `在日常生活中，我們可以用「＿＿＿＿」來形容這個情況。`;
    const missingCharIndex =
      typeof seed.missingCharIndex === 'number' ? seed.missingCharIndex : idx % 4;

    return {
      id: seed.id,
      idiom: seed.idiom,
      grade: seed.grade,
      category: seed.category,
      jyutping: seed.jyutping,
      pinyin: seed.pinyin,
      meaning: seed.meaning,
      origin: seed.origin,
      example: seed.example,
      blankSentence,
      missingCharIndex,
      synonym: seed.synonym,
      antonym: seed.antonym,
      sourceNote: seed.sourceNote,
    };
  });
}
