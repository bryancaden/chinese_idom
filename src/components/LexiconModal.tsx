import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  RotateCw,
  Search,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  GRADE_CURRICULUM,
  IDIOMS,
  type GradeLevel,
  type IdiomCategory,
  type IdiomEntry,
} from '../data/idioms';
import { getIdiomMasteryStars, type LexiconRecord } from '../game/engine';
import { soundFx, speakIdiom, type SpeechAccent } from '../utils/audio';

interface LexiconModalProps {
  lexicon: Record<string, LexiconRecord>;
  onMarkReviewed: (idiomId: string) => void;
  onClose: () => void;
}

export function LexiconModal({ lexicon, onMarkReviewed, onClose }: LexiconModalProps) {
  const [viewMode, setViewMode] = useState<'list' | 'flashcard'>('list');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<IdiomCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'collected' | 'all' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [accent, setAccent] = useState<SpeechAccent>('zh-HK');
  const [selectedIdiom, setSelectedIdiom] = useState<IdiomEntry | null>(null);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const collectedIds = useMemo(() => new Set(Object.keys(lexicon)), [lexicon]);
  const collectedEntries = useMemo(
    () => IDIOMS.filter((item) => collectedIds.has(item.id)),
    [collectedIds]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim();
    return IDIOMS.filter((entry) => {
      const isCollected = collectedIds.has(entry.id);
      if (statusFilter === 'collected' && !isCollected) return false;
      if (statusFilter === 'locked' && isCollected) return false;
      if (gradeFilter !== 'all' && entry.grade !== gradeFilter) return false;
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (q) {
        const hay = `${entry.idiom} ${entry.meaning} ${entry.category} ${entry.origin}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, collectedIds, gradeFilter, searchQuery, statusFilter]);

  const activeEntry =
    selectedIdiom && filteredEntries.some((e) => e.id === selectedIdiom.id)
      ? selectedIdiom
      : filteredEntries.find((e) => collectedIds.has(e.id)) ?? filteredEntries[0] ?? null;

  const activeFlashcard =
    collectedEntries.length > 0
      ? collectedEntries[cardIndex % collectedEntries.length]
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="個人成語字詞庫"
      className="fixed inset-0 z-50 bg-[#0A101B]/85 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-[1080px] h-[90vh] max-h-[820px] rounded-2xl bg-[#152032] border-2 border-emerald-400/45 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#111926] border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF8E7]">
                個人成語字詞庫
              </h2>
              <span className="font-num text-sm text-emerald-300">
                已收錄 {collectedIds.size}/{IDIOMS.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              戰鬥中答對的成語會自動收錄於此，提供粵語／標準國語女聲朗讀、釋義、例句、典故及閃卡溫習。
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center p-1 rounded-lg bg-[#1A263B] border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setViewMode('list');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'list'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                詞條百科
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setViewMode('flashcard');
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'flashcard'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                閃卡溫習 ({collectedEntries.length})
              </button>
            </div>

            {/* Pronunciation Accent Toggle */}
            <div className="flex items-center p-1 rounded-lg bg-[#1A263B] border border-slate-700">
              <button
                type="button"
                onClick={() => setAccent('zh-HK')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  accent === 'zh-HK'
                    ? 'bg-amber-500 text-[#111926] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                粵語
              </button>
              <button
                type="button"
                onClick={() => setAccent('zh-TW')}
                aria-label="標準國語女聲"
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  accent === 'zh-TW'
                    ? 'bg-amber-500 text-[#111926] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                標準國語
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉字詞庫"
              className="w-10 h-10 rounded-lg bg-[#1E2C42] hover:bg-[#293B57] text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        {viewMode === 'flashcard' ? (
          /* FLASHCARD REVIEW MODE */
          <div className="flex-1 p-6 flex flex-col items-center justify-center overflow-y-auto">
            {!activeFlashcard ? (
              <div className="text-center max-w-md">
                <Sparkles className="w-10 h-10 text-amber-400 mx-auto mb-3" />
                <h3 className="font-display text-xl font-bold text-amber-100">
                  字詞庫暫時未有已收錄的成語
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  先到關卡地圖挑戰怪獸，每答對一個成語就會自動收錄進你的字詞庫，之後就能在這裏進行閃卡溫習！
                </p>
              </div>
            ) : (
              <div className="w-full max-w-[560px] flex flex-col gap-4">
                <div className="flex items-center justify-between text-xs text-slate-400 font-num">
                  <span>
                    溫習進度 {(cardIndex % collectedEntries.length) + 1} / {collectedEntries.length}
                  </span>
                  <span>
                    小{['一', '二', '三', '四', '五', '六'][activeFlashcard.grade - 1]} ·{' '}
                    {activeFlashcard.category}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#111926] border-2 border-amber-400/50 p-6 sm:p-8 min-h-[290px] flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              getIdiomMasteryStars(lexicon[activeFlashcard.id]) >= n
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakIdiom(activeFlashcard.idiom, accent)}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#1F2E46] hover:bg-[#2A3E5E] text-xs text-amber-100 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>朗讀</span>
                      </button>
                    </div>

                    <div className="mt-5 text-center">
                      <div className="font-display text-4xl sm:text-5xl font-black tracking-widest text-[#FFF8E7]">
                        {activeFlashcard.idiom}
                      </div>
                      <div className="mt-2 text-xs text-slate-400">
                        {accent === 'zh-HK'
                          ? `粵拼：${activeFlashcard.jyutping}`
                          : `國語拼音：${activeFlashcard.pinyin}`}
                      </div>
                    </div>

                    {isFlipped ? (
                      <div className="mt-6 pt-5 border-t border-slate-700/80 space-y-2.5 text-sm text-left">
                        <div>
                          <span className="text-amber-300 font-semibold">釋義：</span>
                          <span className="text-slate-200">{activeFlashcard.meaning}</span>
                        </div>
                        <div>
                          <span className="text-emerald-300 font-semibold">例句：</span>
                          <span className="text-slate-200">{activeFlashcard.example}</span>
                        </div>
                        <div>
                          <span className="text-sky-300 font-semibold">典故：</span>
                          <span className="text-slate-300">{activeFlashcard.origin}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-8 text-center text-sm text-slate-400">
                        先在心中想想這個成語的意思和例句，再按下方翻開解答。
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setIsFlipped((f) => !f);
                    }}
                    className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#22324B] hover:bg-[#2C4161] text-amber-100 font-semibold border border-amber-400/35 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>{isFlipped ? '蓋回題面' : '翻開釋義與例句'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onMarkReviewed(activeFlashcard.id);
                      setIsFlipped(false);
                      setCardIndex((i) => i + 1);
                    }}
                    className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>已熟記，下一張</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ENCYCLOPEDIA LIST + DETAIL SPLIT */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Filter Toolbar */}
            <div className="px-5 py-3 bg-[#172336] border-b border-slate-700/70 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[180px] max-w-[280px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋成語或釋義..."
                  aria-label="搜尋成語或釋義"
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#111926] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                aria-label="篩選年級"
                value={gradeFilter}
                onChange={(e) =>
                  setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel))
                }
                className="h-9 px-3 rounded-lg bg-[#111926] border border-slate-700 text-xs sm:text-sm text-slate-100"
              >
                <option value="all">全部年級</option>
                {GRADE_CURRICULUM.map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {g.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="篩選類別"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as IdiomCategory | 'all')
                }
                className="h-9 px-3 rounded-lg bg-[#111926] border border-slate-700 text-xs sm:text-sm text-slate-100"
              >
                <option value="all">全部類別</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="flex items-center p-0.5 rounded-lg bg-[#111926] border border-slate-700">
                {(
                  [
                    ['all', '全部'],
                    ['collected', '已收錄'],
                    ['locked', '未解鎖'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                      statusFilter === key
                        ? 'bg-[#263854] text-amber-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Split View: Grid List (Left) & Encyclopedia Detail Card (Right) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
              <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-slate-700/70 overflow-y-auto p-4">
                {filteredEntries.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-400">
                    找不到符合篩選條件的成語。
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                    {filteredEntries.map((entry) => {
                      const record = lexicon[entry.id];
                      const isCollected = Boolean(record);
                      const isSelected = activeEntry?.id === entry.id;
                      const stars = getIdiomMasteryStars(record);

                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setSelectedIdiom(entry);
                          }}
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#22344F] border-amber-400'
                              : isCollected
                              ? 'bg-[#18263A] border-emerald-500/35 hover:border-emerald-400/70'
                              : 'bg-[#121B29] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] text-slate-400">
                              小{['一', '二', '三', '四', '五', '六'][entry.grade - 1]} · {entry.category}
                            </span>
                            {isCollected ? (
                              <span className="flex items-center gap-0.5">
                                {[1, 2, 3].map((n) => (
                                  <Star
                                    key={n}
                                    className={`w-3 h-3 ${
                                      stars >= n
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-slate-700'
                                    }`}
                                  />
                                ))}
                              </span>
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-500" />
                            )}
                          </div>
                          <div
                            className={`mt-1 font-display text-lg font-bold tracking-wider ${
                              isCollected ? 'text-[#FFF8E7]' : 'text-slate-500'
                            }`}
                          >
                            {isCollected ? entry.idiom : '？？？？'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Detail Reading Pane */}
              <div className="lg:col-span-6 overflow-y-auto p-5 sm:p-6 bg-[#111926]/65">
                {!activeEntry ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    請在左側點選成語查看詳情
                  </div>
                ) : lexicon[activeEntry.id] ? (
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-emerald-300">
                          小{['一', '二', '三', '四', '五', '六'][activeEntry.grade - 1]} ·{' '}
                          {activeEntry.category}
                          {activeEntry.sourceNote ? ` · ${activeEntry.sourceNote}` : ''} · 答對{' '}
                          <span className="font-num">{lexicon[activeEntry.id].correctCount}</span> 次
                        </div>
                        <h3 className="mt-1 font-display text-3xl sm:text-4xl font-black tracking-widest text-[#FFF8E7]">
                          {activeEntry.idiom}
                        </h3>
                        <div className="mt-1.5 text-xs text-slate-400 space-x-3">
                          <span>粵拼：{activeEntry.jyutping}</span>
                          <span>國語拼音：{activeEntry.pinyin}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => speakIdiom(activeEntry.idiom, accent)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111926] font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>朗讀發音</span>
                      </button>
                    </div>

                    <div className="space-y-4 text-sm leading-relaxed">
                      <div className="p-4 rounded-xl bg-[#182436] border border-slate-700/80">
                        <div className="text-xs font-bold text-amber-300 mb-1">成語釋義</div>
                        <p className="text-slate-100">{activeEntry.meaning}</p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#182436] border border-slate-700/80">
                        <div className="text-xs font-bold text-emerald-300 mb-1">生活與寫作例句</div>
                        <p className="text-slate-100">{activeEntry.example}</p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#182436] border border-slate-700/80">
                        <div className="text-xs font-bold text-sky-300 mb-1">典故與出處</div>
                        <p className="text-slate-200">{activeEntry.origin}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-[#182436] border border-slate-700/80">
                          <div className="text-xs text-slate-400">近義詞</div>
                          <div className="mt-0.5 font-display text-base font-bold text-emerald-200">
                            {activeEntry.synonym}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#182436] border border-slate-700/80">
                          <div className="text-xs text-slate-400">反義詞</div>
                          <div className="mt-0.5 font-display text-base font-bold text-rose-200">
                            {activeEntry.antonym}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#182436] border border-slate-700 flex items-center justify-center mb-3">
                      <Lock className="w-7 h-7 text-slate-400" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-200">尚未解鎖的成語</h3>
                    <p className="mt-2 text-sm text-slate-400 max-w-xs leading-relaxed">
                      前往挑戰「小{['一', '二', '三', '四', '五', '六'][activeEntry.grade - 1]} ·{' '}
                      {activeEntry.category}」關卡，答對此成語後便會自動收錄並解鎖完整釋義、典故與例句！
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
