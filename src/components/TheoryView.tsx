import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Quote, ArrowRight } from 'lucide-react';
import { THEORY_SECTIONS } from '../data/theory';
import { CHAPTER_INFO, ChapterNumber } from '../types';

export function TheoryView({
  onPracticeSection,
}: {
  onPracticeSection: (chapter: ChapterNumber, section: string) => void;
}) {
  const [chFilter, setChFilter] = useState<'all' | ChapterNumber>('all');
  const [kw, setKw] = useState('');

  const items = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return THEORY_SECTIONS.filter((s) => {
      if (chFilter !== 'all' && s.chapter !== chFilter) return false;
      if (!q) return true;
      const text = `${s.code} ${s.title} ${s.summary} ${s.keyPoints
        .map((k) => k.heading + ' ' + k.bullets.join(' '))
        .join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [chFilter, kw]);

  return (
    <div className="space-y-5 pb-10">
      <div className="glass-card p-5 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-primary flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-400" />
            Tóm tắt lý thuyết trọng tâm giáo trình
          </h2>
          <p className="text-xs sm:text-sm text-secondary mt-0.5">
            Cô đọng trực tiếp từ giáo trình “Nhập môn CNXHKH” (Chương 5 – 6 – 7, trang 46 – 81)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 5, 6, 7] as const).map((c) => (
            <button
              key={String(c)}
              onClick={() => setChFilter(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                chFilter === c ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
              }`}
            >
              {c === 'all' ? 'Tất cả' : `Ch.${c}`}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="Tra cứu nhanh khái niệm, số liệu (VD: 54 dân tộc, 13 tôn giáo, 31,4%, bài đơn ca...)"
          className="glass-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4">
        {items.map((sec) => {
          const ch = CHAPTER_INFO[sec.chapter];
          return (
            <article key={sec.code} className="glass-card glass-specular p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <span
                    className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-white/20 bg-white/10 text-ch-${sec.chapter}`}
                  >
                    {ch.short} • Mục {sec.code} • {sec.pages}
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-primary mt-2">
                    {sec.title}
                  </h3>
                </div>
                <button
                  onClick={() => onPracticeSection(sec.chapter, sec.code)}
                  className="glass-pill rounded-full px-3.5 py-2 text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Luyện câu hỏi mục {sec.code}
                  <ArrowRight className="w-3.5 h-3.5" style={{ color: ch.accent }} />
                </button>
              </div>

              <p className="text-sm text-secondary leading-relaxed mb-4">{sec.summary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sec.keyPoints.map((kp, i) => (
                  <div key={i} className="glass-pill rounded-2xl p-4">
                    <h4 className={`text-sm font-bold mb-2 text-ch-${sec.chapter}`}>
                      {kp.heading}
                    </h4>
                    <ul className="space-y-1.5 text-xs sm:text-[13px] text-secondary leading-relaxed list-disc pl-4">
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
                      className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5 text-xs sm:text-sm"
                    >
                      <Quote className="w-4 h-4 text-sky-400 mb-1" />
                      <p className="italic text-primary leading-relaxed">“{qt.text}”</p>
                      <p className="text-[11px] font-semibold text-sky-400 mt-1">— {qt.author}</p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
