import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Quote, Search } from 'lucide-react';
import { ChapterNumber } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { SwanMascot } from './SwanMascot';

export function TheoryView({
  subjectData,
  onPracticeSection,
  onOpenLecture,
}: {
  subjectData: LoadedSubjectData;
  onPracticeSection: (chapter: ChapterNumber, section: string) => void;
  onOpenLecture?: () => void;
}) {
  const [chFilter, setChFilter] = useState<'all' | ChapterNumber>('all');
  const [kw, setKw] = useState('');

  useEffect(() => {
    setChFilter('all');
    setKw('');
  }, [subjectData.id]);

  const theoryChapters = useMemo(
    () => Array.from(new Set(subjectData.theory.map((t) => t.chapter))).sort((a, b) => a - b),
    [subjectData.theory]
  );

  const items = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return subjectData.theory.filter((s) => {
      if (chFilter !== 'all' && s.chapter !== chFilter) return false;
      if (!q) return true;
      const text = `${s.code} ${s.title} ${s.summary} ${s.keyPoints
        .map((k) => k.heading + ' ' + k.bullets.join(' '))
        .join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [subjectData.theory, chFilter, kw]);

  return (
    <div className="space-y-5 pb-16">
      <div className="studio-card p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-semibold text-primary flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--accent)] shrink-0" />
              Lý thuyết {subjectData.shortName}
            </h1>
            <p className="text-[15px] text-secondary mt-0.5">{subjectData.subtitle}</p>
          </div>
          {subjectData.lectures.length > 0 && onOpenLecture && (
            <button
              type="button"
              onClick={onOpenLecture}
              className="btn-coral px-4 text-[15px] inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Mở tập Bài giảng chi tiết</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={kw}
            onChange={(e) => setKw(e.target.value)}
            placeholder="Tìm khái niệm, số liệu, từ khóa..."
            className="studio-input w-full pl-10 pr-4"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChFilter('all')}
            className={`min-h-[44px] px-4 rounded-full text-[15px] font-medium border cursor-pointer transition ${
              chFilter === 'all'
                ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
            }`}
          >
            Tất cả
          </button>
          {theoryChapters.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setChFilter(c)}
              className={`min-h-[44px] px-4 rounded-full text-[15px] font-medium border cursor-pointer transition ${
                chFilter === c
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                  : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
              }`}
            >
              Ch.{c}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="studio-card py-12 px-5 text-center flex flex-col items-center">
          <SwanMascot mood="empty" size={76} />
          <p className="text-[16px] text-secondary mt-3">Không tìm thấy mục lý thuyết phù hợp.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((sec) => (
            <article key={sec.code} className="studio-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                    Chương {sec.chapter} · {sec.pages}
                  </span>
                  <h2 className="font-display text-[22px] font-semibold text-primary mt-2 leading-snug">
                    {sec.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onPracticeSection(sec.chapter, sec.code)}
                  className="btn-cream px-4 text-[15px] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  Luyện tập
                  <ArrowRight className="w-4 h-4 text-[var(--accent)]" />
                </button>
              </div>

              <p className="text-[16px] text-secondary leading-relaxed mb-4">{sec.summary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sec.keyPoints.map((kp, i) => (
                  <div
                    key={i}
                    className="rounded-[14px] bg-[var(--bg-subtle)] border border-[var(--rule)] p-4"
                  >
                    <h3 className="text-[16px] font-semibold text-[var(--accent)] mb-2">
                      {kp.heading}
                    </h3>
                    <ul className="space-y-1.5 text-[15px] text-primary leading-relaxed list-disc pl-4">
                      {kp.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {sec.quotes && sec.quotes.length > 0 && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sec.quotes.map((qt, qi) => (
                    <div
                      key={qi}
                      className="rounded-[14px] border border-[var(--beak-border)] bg-[var(--beak-soft)] p-4 text-[15px]"
                    >
                      <Quote className="w-4 h-4 text-[var(--beak-text)] mb-1" />
                      <p className="italic text-primary leading-relaxed">“{qt.text}”</p>
                      <p className="text-xs font-semibold text-[var(--beak-text)] mt-1">— {qt.author}</p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
