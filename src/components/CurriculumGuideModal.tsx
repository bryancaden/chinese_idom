import { useState } from 'react';
import { ArrowRight, FileText, GraduationCap, X } from 'lucide-react';
import {
  GRADE_CURRICULUM,
  IDIOMS,
  PDF_TABLE_PATH,
  PDF_TABLE_TITLE,
  type GradeLevel,
} from '../data/idioms';

interface CurriculumGuideModalProps {
  collectedIds: Set<string>;
  onJumpToGrade: (grade: GradeLevel) => void;
  onClose: () => void;
}

export function CurriculumGuideModal({
  collectedIds,
  onJumpToGrade,
  onClose,
}: CurriculumGuideModalProps) {
  const [selectedGradeTab, setSelectedGradeTab] = useState<GradeLevel | 'all'>('all');

  const visibleGrades =
    selectedGradeTab === 'all'
      ? GRADE_CURRICULUM
      : GRADE_CURRICULUM.filter((g) => g.grade === selectedGradeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="小一至小六成語學習大綱"
      className="fixed inset-0 z-50 bg-[#0A101B]/85 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-[1120px] max-h-[90vh] rounded-2xl bg-[#152032] border-2 border-amber-400/45 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#111926] border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF8E7]">
                {PDF_TABLE_TITLE}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              完整收錄附表全部 278 條成語（小一 43・小二 43・小三 49・小四 51・小五 44・小六 45 ＋ 高小延伸 3 條），涵蓋教圖、躍思及嶺南大學成語表。
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={PDF_TABLE_PATH}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#1E2C42] hover:bg-[#293B57] border border-amber-400/35 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-amber-300" />
              <span>檢視原版分級表 PDF</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉成語大綱"
              className="w-10 h-10 rounded-lg bg-[#1E2C42] hover:bg-[#293B57] text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grade Filter Tabs */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#172336] border-b border-slate-700/70 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGradeTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              selectedGradeTab === 'all'
                ? 'bg-amber-500 text-[#111926]'
                : 'bg-[#111926] text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            全部年級 ({IDIOMS.length})
          </button>
          {GRADE_CURRICULUM.map((g) => {
            const count = IDIOMS.filter((i) => i.grade === g.grade).length;
            return (
              <button
                key={g.grade}
                type="button"
                onClick={() => setSelectedGradeTab(g.grade)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  selectedGradeTab === g.grade
                    ? 'bg-amber-500 text-[#111926]'
                    : 'bg-[#111926] text-slate-300 hover:text-white border border-slate-700'
                }`}
              >
                {g.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Grade-by-Grade Curriculum Breakdown */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {visibleGrades.map((gradeMeta) => {
            const gradeIdioms = IDIOMS.filter((i) => i.grade === gradeMeta.grade);
            const collectedInGrade = gradeIdioms.filter((i) => collectedIds.has(i.id)).length;
            return (
              <section
                key={gradeMeta.grade}
                className="rounded-xl bg-[#111926] border border-slate-700/80 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-xl font-bold text-amber-200">
                        {gradeMeta.label} · {gradeMeta.stageTitle}
                      </h3>
                      <span className="font-num text-xs text-emerald-300">
                        已收錄 {collectedInGrade}/{gradeIdioms.length} 條
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300">
                      {gradeMeta.learningFocus}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onJumpToGrade(gradeMeta.grade)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>挑戰{gradeMeta.label}關卡</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Categories Grid */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {gradeMeta.categories.map((cat) => {
                    const catIdioms = gradeIdioms.filter((i) => i.category === cat);
                    if (catIdioms.length === 0) return null;
                    return (
                      <div
                        key={cat}
                        className="rounded-lg bg-[#162133]/80 border border-slate-800 p-3.5 space-y-2"
                      >
                        <div className="text-xs font-bold text-emerald-300 flex items-center justify-between">
                          <span>類別：{cat}</span>
                          <span className="font-num text-slate-400">{catIdioms.length} 條</span>
                        </div>
                        <ul className="space-y-1.5">
                          {catIdioms.map((item) => {
                            const collected = collectedIds.has(item.id);
                            return (
                              <li
                                key={item.id}
                                className="text-xs sm:text-sm flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-relaxed"
                              >
                                <span
                                  className={`font-display font-bold shrink-0 ${
                                    collected ? 'text-emerald-300' : 'text-amber-100'
                                  }`}
                                >
                                  {item.idiom}
                                </span>
                                <span className="text-slate-300 text-xs">{item.meaning}</span>
                                {item.sourceNote && (
                                  <span className="text-[11px] text-slate-400">
                                    ({item.sourceNote})
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
