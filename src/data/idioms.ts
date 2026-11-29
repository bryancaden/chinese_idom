import type { GradeLevel, IdiomCategory, IdiomEntry } from './idiomsBuilder';
import { IDIOMS_P1_P3 } from './idiomsP1P3';
import { IDIOMS_P4_P6 } from './idiomsP4P6';

export type { GradeLevel, IdiomCategory, IdiomEntry };

export interface GradeCurriculumMeta {
  grade: GradeLevel;
  label: string;
  stageTitle: string;
  learningFocus: string;
  categories: IdiomCategory[];
}

export const CORE_TEN_CATEGORIES: IdiomCategory[] = [
  '動物成語',
  '數字成語',
  '自然景物',
  '品德修養',
  '學習態度',
  '情感',
  '時間',
  '身體',
  '顏色',
  '其他',
];

export const ALL_CATEGORIES: IdiomCategory[] = [
  ...CORE_TEN_CATEGORIES,
  '高小延伸',
];

export const GRADE_CURRICULUM: GradeCurriculumMeta[] = [
  {
    grade: 1,
    label: '小一',
    stageTitle: '啟蒙文字村',
    learningFocus:
      '收錄《小學成語分級表》小一全部 43 條成語（涵蓋動物、數字、自然景物、品德修養、學習態度、情感、時間、身體、顏色及其他十大類別），由淺入深建立語感。',
    categories: CORE_TEN_CATEGORIES,
  },
  {
    grade: 2,
    label: '小二',
    stageTitle: '清風自然谷',
    learningFocus:
      '收錄《小學成語分級表》小二全部 43 條成語（涵蓋十大類別），掌握常見動物寓言、自然寫景與日常描寫成語。',
    categories: CORE_TEN_CATEGORIES,
  },
  {
    grade: 3,
    label: '小三',
    stageTitle: '青竹書院城',
    learningFocus:
      '收錄《小學成語分級表》小三全部 49 條成語（涵蓋十大類別），強化刻畫人物神態、情感變化與勤學態度的寫作成語。',
    categories: CORE_TEN_CATEGORIES,
  },
  {
    grade: 4,
    label: '小四',
    stageTitle: '古卷智謀林',
    learningFocus:
      '收錄《小學成語分級表》小四全部 51 條成語（涵蓋十大類別，小四動物成語增至 9 條），深入理解寓言哲理與處世智慧。',
    categories: CORE_TEN_CATEGORIES,
  },
  {
    grade: 5,
    label: '小五',
    stageTitle: '群山史冊關',
    learningFocus:
      '收錄《小學成語分級表》小五全部 44 條成語（涵蓋十大類別），融會歷史典故、場面描寫與品德修養高階詞彙。',
    categories: CORE_TEN_CATEGORIES,
  },
  {
    grade: 6,
    label: '小六',
    stageTitle: '文曲聖殿巔',
    learningFocus:
      '收錄《小學成語分級表》小六全部 45 條成語及 3 條「高小延伸」成語（共 48 條），全面掌握呈分試與升中必備成語精髓。',
    categories: ALL_CATEGORIES,
  },
];

export const IDIOMS: IdiomEntry[] = [...IDIOMS_P1_P3, ...IDIOMS_P4_P6];

export const PDF_TABLE_PATH = '/assets/aistudio/____________c62b3a23.pdf';
export const PDF_TABLE_TITLE = '小學成語分級表（小一至小六・275條＋高小延伸3條）';
