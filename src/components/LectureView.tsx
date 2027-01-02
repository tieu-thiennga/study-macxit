import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  HelpCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { LectureBlock, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { SwanMascot } from './SwanMascot';

/**
 * Safely renders inline **bold** markers from lecture text as warm highlighted <strong>.
 * Highlights important concepts, legal articles, deadlines, and exam traps.
 */
function RichText({ text, highlightBold }: { text: string; highlightBold: boolean }) {
  const parts = useMemo(() => text.split(/(\*\*[^*]+\*\*)/g), [text]);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          const inner = part.slice(2, -2);
          return (
            <strong
              key={i}
              className={
                highlightBold
                  ? 'font-bold text-primary bg-[var(--beak-soft)] border-b border-[var(--beak-border)] px-1 py-0.5 rounded-[4px] box-decoration-clone'
                  : 'font-bold text-primary'
              }
            >
              {inner}
            </strong>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

function LectureBlockView({
  block,
  highlightBold,
}: {
  block: LectureBlock;
  highlightBold: boolean;
}) {
  if (block.type === 'heading') {
    return (
      <h4 className="text-[17px] sm:text-[18px] font-bold text-primary pt-3 pb-1 border-b border-[var(--rule)] flex items-center gap-2">
        <span className="w-1.5 h-5 rounded-full bg-[var(--coral)] shrink-0" />
        <span>
          <RichText text={block.text} highlightBold={false} />
        </span>
      </h4>
    );
  }

  if (block.type === 'paragraph') {
    return (
      <p className="text-[16px] sm:text-[16.5px] text-primary/95 leading-[1.78]">
        <RichText text={block.text} highlightBold={highlightBold} />
      </p>
    );
  }

  if (block.type === 'list') {
    return (
      <ul className="space-y-2 pl-5 list-disc marker:text-[var(--coral)] text-[16px] sm:text-[16.5px] text-primary/95 leading-[1.72]">
        {block.items.map((item, idx) => (
          <li key={idx}>
            <RichText text={item} highlightBold={highlightBold} />
          </li>
        ))}
      </ul>
    );
  }

  if (block.type === 'callout') {
    return (
      <div className="rounded-[16px] border border-[var(--beak-border)] bg-[var(--beak-soft)] p-4 sm:p-5 space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--beak-text)] uppercase tracking-wide">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{block.label}</span>
        </div>
        <p className="text-[15.5px] sm:text-[16px] text-primary leading-[1.72]">
          <RichText text={block.text} highlightBold={false} />
        </p>
      </div>
    );
  }

  if (block.type === 'table') {
    return (
      <div className="overflow-x-auto rounded-[16px] border border-[var(--rule-strong)] bg-[var(--bg-paper-solid)]">
        <table className="w-full min-w-[520px] border-collapse text-left text-[15px]">
          <thead>
            <tr className="bg-[var(--coral-soft)] border-b border-[var(--rule-strong)]">
              {block.headers.map((h, hi) => (
                <th key={hi} className="px-4 py-3 font-bold text-primary whitespace-nowrap">
                  <RichText text={h} highlightBold={false} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {block.rows.map((row, ri) => (
              <tr key={ri} className="hover:bg-black/[0.025]">
                {row.map((cell, ci) => (
                  <td key={ci} className="px-4 py-3 align-top text-primary leading-relaxed">
                    <RichText text={cell} highlightBold={highlightBold} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}

export function LectureView({
  subjectData,
  onOpenTheory,
  onSwitchSubject,
  onPracticeChapter,
}: {
  subjectData: LoadedSubjectData;
  onOpenTheory: () => void;
  onSwitchSubject: (subject: SubjectId) => void;
  onPracticeChapter: (chapter: number) => void;
}) {
  const { lectures, shortName } = subjectData;
  const [selectedChapter, setSelectedChapter] = useState<number>(lectures[0]?.chapter ?? 1);
  const [kw, setKw] = useState('');
  const [highlightBold, setHighlightBold] = useState(true);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    setSelectedChapter(lectures[0]?.chapter ?? 1);
    setKw('');
    setShowReview(false);
  }, [subjectData.id, lectures]);

  const query = kw.trim().toLowerCase();

  // Search across ALL chapters when user types a keyword
  const searchMatches = useMemo(() => {
    if (!query) return [];
    const hits: { chapter: number; chapterTitle: string; sectionCode: string; sectionTitle: string; snippet: string }[] = [];
    for (const ch of lectures) {
      for (const sec of ch.sections) {
        const rawText = [
          sec.title,
          ...sec.blocks.map((b) => {
            if (b.type === 'list') return b.items.join(' ');
            if (b.type === 'table') return [...b.headers, ...b.rows.flat()].join(' ');
            return b.text;
          }),
        ]
          .join(' ')
          .replace(/\*\*/g, '');
        const idx = rawText.toLowerCase().indexOf(query);
        if (idx >= 0) {
          const start = Math.max(0, idx - 45);
          const end = Math.min(rawText.length, idx + 115);
          hits.push({
            chapter: ch.chapter,
            chapterTitle: ch.title,
            sectionCode: sec.code,
            sectionTitle: sec.title,
            snippet: (start > 0 ? '…' : '') + rawText.slice(start, end) + (end < rawText.length ? '…' : ''),
          });
        }
      }
    }
    return hits.slice(0, 24);
  }, [lectures, query]);

  const activeChapterObj = lectures.find((c) => c.chapter === selectedChapter) ?? lectures[0];
  const activeIdx = lectures.findIndex((c) => c.chapter === activeChapterObj?.chapter);

  const jumpToSection = (chapterNum: number, sectionCode: string) => {
    setKw('');
    setSelectedChapter(chapterNum);
    setTimeout(() => {
      document.getElementById(`lec-sec-${chapterNum}-${sectionCode}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  // Empty state if this subject has no detailed lecture book attached yet
  if (lectures.length === 0) {
    return (
      <div className="max-w-xl mx-auto warm-card p-8 sm:p-10 text-center flex flex-col items-center gap-4 my-4">
        <SwanMascot mood="empty" size={88} title="Chưa có tập bài giảng riêng" />
        <h1 className="text-[22px] sm:text-[24px] font-bold text-primary">
          Môn {shortName} chưa có tập bài giảng riêng
        </h1>
        <p className="text-[16px] text-secondary leading-relaxed">
          Hiện tập bài giảng chi tiết (169 trang UFM 2022) đã được cập nhật cho môn{' '}
          <strong>Pháp luật Đại cương (PLĐC)</strong>. Với {shortName}, bạn vẫn có thể xem tóm tắt đầy đủ ở mục Lý thuyết.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onSwitchSubject('pldc')}
            className="btn-coral px-5 text-[16px] inline-flex items-center gap-2 cursor-pointer"
          >
            <GraduationCap className="w-5 h-5" />
            Mở Bài giảng PLĐC
          </button>
          <button
            type="button"
            onClick={onOpenTheory}
            className="btn-glass-white px-5 text-[16px] inline-flex items-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-5 h-5" />
            Xem Lý thuyết {shortName}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 pb-12">
      {/* Header Card */}
      <div className="warm-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border chip-info mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Bài giảng UFM 2022 • 6 Chương (169 trang)</span>
            </div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-primary leading-tight">
              Tập bài giảng {shortName}
            </h1>
            <p className="text-[15px] text-secondary mt-0.5">
              Trình bày chi tiết từng chương — các ý quan trọng, điều luật và mốc thời hạn được <strong>đánh dấu đậm nổi bật</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setHighlightBold((v) => !v)}
            className={`min-h-[48px] px-4 rounded-full border text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition ${
              highlightBold
                ? 'bg-[var(--beak-soft)] border-[var(--beak-border)] text-[var(--beak-text)]'
                : 'btn-glass-white'
            }`}
          >
            <BookmarkCheck className="w-4 h-4 shrink-0" />
            <span>{highlightBold ? 'Đang tô đậm trọng tâm' : 'Chỉ in đậm thường'}</span>
          </button>
        </div>

        {/* Search across all 6 chapters */}
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={kw}
            onChange={(e) => setKw(e.target.value)}
            placeholder="Tìm khái niệm, điều luật, mức phạt, thời hạn trong cả 6 chương..."
            className="studio-input w-full pl-10 pr-4"
          />
        </div>

        {/* Chapter selector pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {lectures.map((ch) => {
            const active = activeChapterObj?.chapter === ch.chapter && !query;
            return (
              <button
                key={ch.chapter}
                type="button"
                onClick={() => {
                  setKw('');
                  setSelectedChapter(ch.chapter);
                  setShowReview(false);
                }}
                className={`min-h-[48px] px-4 rounded-full border text-[15px] font-semibold whitespace-nowrap cursor-pointer transition shrink-0 ${
                  active
                    ? 'bg-[var(--coral)] border-[var(--coral)] text-white shadow-sm'
                    : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary hover:text-primary'
                }`}
              >
                Chương {ch.chapter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Results Mode */}
      {query ? (
        <div className="warm-card p-5 space-y-3">
          <div className="text-[15px] font-semibold text-secondary">
            Tìm thấy <span className="text-primary">{searchMatches.length}</span> mục khớp với “{kw}”
          </div>
          {searchMatches.length === 0 ? (
            <div className="py-8 flex flex-col items-center text-center">
              <SwanMascot mood="empty" size={68} />
              <p className="text-[16px] text-secondary mt-3">Không có nội dung phù hợp trong bài giảng.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {searchMatches.map((m, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToSection(m.chapter, m.sectionCode)}
                  className="w-full text-left p-4 rounded-[14px] bg-[var(--bg-paper-solid)] border border-[var(--rule)] hover:border-[var(--coral)] transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[var(--coral-text)] mb-1">
                    Chương {m.chapter} • {m.sectionCode} {m.sectionTitle}
                  </div>
                  <p className="text-[15px] text-primary leading-relaxed">{m.snippet}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        activeChapterObj && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Sticky Section Outline (Desktop xl+) */}
            <aside className="hidden xl:block xl:col-span-3 sticky top-6 warm-card p-4 space-y-2.5">
              <div className="text-[13px] font-bold text-muted uppercase tracking-wide px-2">
                Mục lục Chương {activeChapterObj.chapter}
              </div>
              <nav className="space-y-1">
                {activeChapterObj.sections.map((sec) => (
                  <button
                    key={sec.code}
                    type="button"
                    onClick={() => jumpToSection(activeChapterObj.chapter, sec.code)}
                    className="w-full text-left px-3 py-2 rounded-[12px] text-[14px] text-secondary hover:text-primary hover:bg-[var(--coral-soft)] transition cursor-pointer leading-snug"
                  >
                    <span className="font-semibold text-[var(--coral-text)] mr-1.5">{sec.code}</span>
                    <span>{sec.title}</span>
                  </button>
                ))}
              </nav>
              <div className="pt-2 border-t border-[var(--rule)]">
                <button
                  type="button"
                  onClick={() => onPracticeChapter(activeChapterObj.chapter)}
                  className="btn-coral w-full text-[15px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Luyện Ch.{activeChapterObj.chapter}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </aside>

            {/* Main Detailed Lecture Reading Column */}
            <article className="xl:col-span-9 space-y-4">
              {/* Chapter Intro Banner */}
              <div className="warm-card-opaque p-5 sm:p-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full border chip-info">
                    Chương {activeChapterObj.chapter} · {activeChapterObj.pages}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPracticeChapter(activeChapterObj.chapter)}
                    className="xl:hidden min-h-[44px] px-4 rounded-full bg-[var(--coral)] text-white text-[15px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Luyện tập chương này</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="text-[24px] sm:text-[28px] font-bold text-primary leading-snug">
                  Chương {activeChapterObj.chapter}. {activeChapterObj.title}
                </h2>
                <p className="text-[16px] text-secondary leading-[1.72]">
                  <RichText text={activeChapterObj.overview} highlightBold={highlightBold} />
                </p>

                {/* Mobile quick TOC chips */}
                <div className="xl:hidden flex flex-wrap gap-1.5 pt-2 border-t border-[var(--rule)]">
                  {activeChapterObj.sections.map((sec) => (
                    <button
                      key={sec.code}
                      type="button"
                      onClick={() => jumpToSection(activeChapterObj.chapter, sec.code)}
                      className="min-h-[38px] px-3 rounded-full bg-[var(--bg-subtle)] border border-[var(--rule)] text-[14px] font-medium text-primary cursor-pointer"
                    >
                      {sec.code} {sec.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Sections */}
              {activeChapterObj.sections.map((sec) => (
                <section
                  key={sec.code}
                  id={`lec-sec-${activeChapterObj.chapter}-${sec.code}`}
                  className="warm-card-opaque p-5 sm:p-7 space-y-4 scroll-mt-20"
                >
                  <div className="flex items-baseline gap-2.5 pb-2 border-b border-[var(--rule-strong)]">
                    <span className="text-[15px] font-bold px-2.5 py-0.5 rounded-lg bg-[var(--coral)] text-white shrink-0">
                      {sec.code}
                    </span>
                    <h3 className="text-[20px] sm:text-[22px] font-bold text-primary leading-snug">
                      {sec.title}
                    </h3>
                  </div>

                  <div className="space-y-3.5">
                    {sec.blocks.map((block, bi) => (
                      <LectureBlockView key={bi} block={block} highlightBold={highlightBold} />
                    ))}
                  </div>
                </section>
              ))}

              {/* Chapter Review Questions Accordion */}
              {activeChapterObj.reviewQuestions && activeChapterObj.reviewQuestions.length > 0 && (
                <section className="warm-card-opaque overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowReview((v) => !v)}
                    className="w-full min-h-[56px] px-5 sm:px-7 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-[17px] font-bold text-primary">
                      <HelpCircle className="w-5 h-5 text-[var(--coral)] shrink-0" />
                      Câu hỏi ôn tập cuối Chương {activeChapterObj.chapter} (
                      {activeChapterObj.reviewQuestions.length} câu)
                    </span>
                    {showReview ? (
                      <ChevronUp className="w-5 h-5 text-secondary shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-secondary shrink-0" />
                    )}
                  </button>
                  {showReview && (
                    <div className="px-5 sm:px-7 pb-6 pt-1 border-t border-[var(--rule)]">
                      <ol className="space-y-2.5 list-decimal pl-5 text-[15.5px] sm:text-[16px] text-primary leading-relaxed mt-3">
                        {activeChapterObj.reviewQuestions.map((rq, qi) => (
                          <li key={qi}>
                            <RichText text={rq} highlightBold={highlightBold} />
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </section>
              )}

              {/* Prev / Next Chapter Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {activeIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChapter(lectures[activeIdx - 1].chapter);
                      setShowReview(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-glass-white px-5 text-[16px] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Chương {lectures[activeIdx - 1].chapter}</span>
                  </button>
                ) : (
                  <div />
                )}

                {activeIdx < lectures.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChapter(lectures[activeIdx + 1].chapter);
                      setShowReview(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-coral px-6 text-[16px] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Tiếp: Chương {lectures[activeIdx + 1].chapter}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPracticeChapter(activeChapterObj.chapter)}
                    className="btn-coral px-6 text-[16px] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Làm trắc nghiệm ôn tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          </div>
        )
      )}
    </div>
  );
}
