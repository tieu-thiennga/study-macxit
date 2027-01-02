import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Bookmark, Check, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { LETTERS, Question, StudyState, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { ModalShell } from './GlassUI';
import { SwanMascot } from './SwanMascot';

const TAPE_COLORS = [
  'rgba(255, 206, 192, 0.78)',
  'rgba(255, 232, 168, 0.78)',
  'rgba(188, 238, 212, 0.78)',
  'rgba(184, 224, 255, 0.78)',
  'rgba(222, 202, 245, 0.78)',
];

const TILTS = [-1.8, 1.4, -1.1, 1.9, -0.8, 1.2];

interface PinItem {
  subject: SubjectId;
  subjectShort: string;
  q: Question;
  isWrong: boolean;
  isSaved: boolean;
  selectedIndex?: number;
}

export function NotebookView({
  cnxhData,
  pldcData,
  states,
  reduceMotion,
  onToggleBookmark,
  onPracticeQuestion,
}: {
  cnxhData: LoadedSubjectData;
  pldcData: LoadedSubjectData;
  states: Record<SubjectId, StudyState>;
  reduceMotion: boolean;
  onToggleBookmark: (subject: SubjectId, qid: string) => void;
  onPracticeQuestion: (subject: SubjectId, q: Question) => void;
}) {
  const [kindFilter, setKindFilter] = useState<'all' | 'wrong' | 'saved'>('all');
  const [subFilter, setSubFilter] = useState<'all' | SubjectId>('all');
  const [kw, setKw] = useState('');
  const [activePin, setActivePin] = useState<PinItem | null>(null);

  const pins = useMemo<PinItem[]>(() => {
    const out: PinItem[] = [];
    const collect = (data: LoadedSubjectData, sub: SubjectId) => {
      const st = states[sub];
      for (const q of data.questions) {
        const att = st.answers[q.id];
        const isWrong = Boolean(att && !att.isCorrect);
        const isSaved = st.bookmarks.includes(q.id);
        if (!isWrong && !isSaved) continue;
        out.push({
          subject: sub,
          subjectShort: data.shortName,
          q,
          isWrong,
          isSaved,
          selectedIndex: att?.selectedIndex,
        });
      }
    };
    collect(cnxhData, 'cnxh');
    collect(pldcData, 'pldc');
    return out;
  }, [cnxhData, pldcData, states]);

  const filtered = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return pins.filter((p) => {
      if (kindFilter === 'wrong' && !p.isWrong) return false;
      if (kindFilter === 'saved' && !p.isSaved) return false;
      if (subFilter !== 'all' && p.subject !== subFilter) return false;
      if (q && !`${p.q.question} ${p.q.options.join(' ')} ${p.q.explanation}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pins, kindFilter, subFilter, kw]);

  const wrongCount = pins.filter((p) => p.isWrong).length;
  const savedCount = pins.filter((p) => p.isSaved).length;

  return (
    <div className="space-y-5 pb-12">
      {/* Header & filters */}
      <div className="lab-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] sm:text-[34px] font-medium text-primary leading-tight">
              Sổ tay
            </h1>
            <p className="text-[15px] text-secondary mt-0.5">
              Bảng ghim polaroid lưu lại <strong>{wrongCount} câu sai</strong> và <strong>{savedCount} câu đã lưu</strong> để ôn chắc tay.
            </p>
          </div>
          <div className="font-dot text-[32px] leading-none text-primary">
            {filtered.length} THẺ
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="Tìm trong sổ tay..."
              className="studio-input w-full pl-10 pr-4"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${pins.length})` },
              { id: 'wrong', label: `Câu sai (${wrongCount})` },
              { id: 'saved', label: `Đã lưu (${savedCount})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKindFilter(item.id as 'all' | 'wrong' | 'saved')}
                className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold border cursor-pointer transition ${
                  kindFilter === item.id
                    ? 'bg-[var(--navy)] border-[var(--navy)] text-[var(--navy-ink)]'
                    : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'Cả 2 môn' },
            { id: 'cnxh', label: 'CNXHKH' },
            { id: 'pldc', label: 'PLĐC' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSubFilter(s.id as 'all' | SubjectId)}
              className={`min-h-[38px] px-3.5 rounded-full text-[13.5px] font-semibold border cursor-pointer transition ${
                subFilter === s.id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'border-[var(--rule)] text-secondary hover:text-primary'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Polaroid Corkboard */}
      {filtered.length === 0 ? (
        <div className="lab-card py-14 px-6 text-center flex flex-col items-center gap-3">
          <SwanMascot mood="empty" size={84} title="Sổ tay đang trống" />
          <h2 className="font-display text-[22px] font-medium text-primary">
            Chưa có thẻ nào được ghim ở đây
          </h2>
          <p className="text-[15px] text-secondary max-w-md leading-relaxed">
            Khi làm sai câu nào hoặc bấm nút lưu (phím <strong>B</strong>), thẻ câu hỏi sẽ tự động xuất hiện dưới dạng ảnh polaroid trên bảng ghim này.
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-4 sm:p-6 rounded-[28px] border border-[var(--glass-border)]"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(255, 224, 210, 0.25), transparent 45%), radial-gradient(circle at 80% 80%, rgba(200, 228, 250, 0.25), transparent 50%), var(--glass-bg)',
          }}
        >
          {filtered.map((item, idx) => {
            const tilt = reduceMotion ? 0 : TILTS[idx % TILTS.length];
            const tape = TAPE_COLORS[idx % TAPE_COLORS.length];
            return (
              <motion.button
                key={`${item.subject}-${item.q.id}`}
                type="button"
                onClick={() => setActivePin(item)}
                initial={reduceMotion ? false : { opacity: 0, y: 14, rotate: tilt * 1.4 }}
                animate={{ opacity: 1, y: 0, rotate: tilt }}
                transition={{ duration: 0.26, delay: Math.min(idx * 0.03, 0.35) }}
                className="polaroid-card relative p-3.5 pt-6 pb-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
                style={{ transform: `rotate(${tilt}deg)` }}
              >
                {/* Translucent pastel washi tape */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-5 rounded-[2px] shadow-sm border border-white/40 pointer-events-none"
                  style={{
                    backgroundColor: tape,
                    transform: `translateX(-50%) rotate(${idx % 2 === 0 ? -3 : 3}deg)`,
                  }}
                />

                {/* Polaroid inner content frame */}
                <div className="rounded-[4px] bg-[var(--bg-subtle)] border border-[var(--rule)] p-3.5 min-h-[122px] flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-full chip-info border">
                      {item.subjectShort} · Ch.{item.q.chapter}
                    </span>
                    <div className="flex items-center gap-1">
                      {item.isWrong && (
                        <span className="w-5 h-5 rounded-full bg-[var(--err-bg)] text-[var(--err-text)] flex items-center justify-center" title="Câu sai">
                          <RotateCcw className="w-3 h-3" />
                        </span>
                      )}
                      {item.isSaved && (
                        <span className="w-5 h-5 rounded-full bg-[var(--beak-soft)] text-[var(--beak-text)] flex items-center justify-center" title="Đã lưu">
                          <Bookmark className="w-3 h-3 fill-current" />
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[14.5px] font-semibold text-primary leading-snug line-clamp-4">
                    {item.q.question}
                  </p>
                </div>

                {/* Polaroid caption bar */}
                <div className="flex items-center justify-between text-[12px] text-secondary px-0.5">
                  <span className="font-display italic truncate">
                    Đáp án: <strong className="not-italic text-[var(--ok-text)]">{LETTERS[item.q.answerIndex]}</strong>
                  </span>
                  <span className="text-muted">Xem chi tiết</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Polaroid Detail Modal */}
      <ModalShell open={Boolean(activePin)} onClose={() => setActivePin(null)} maxWidth="max-w-lg">
        {activePin && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full border chip-info">
                {activePin.subjectShort} · Chương {activePin.q.chapter}
              </span>
              {activePin.isWrong && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border chip-err">
                  Từng làm sai
                </span>
              )}
              {activePin.isSaved && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border chip-warn">
                  Đã lưu
                </span>
              )}
            </div>

            <h3 className="text-[18px] font-bold text-primary leading-relaxed">
              {activePin.q.question}
            </h3>

            <div className="space-y-2">
              {activePin.q.options.map((opt, idx) => {
                const isAns = idx === activePin.q.answerIndex;
                const isUserWrong = activePin.isWrong && activePin.selectedIndex === idx && !isAns;
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-[12px] border text-[15px] flex items-start gap-2.5 ${
                      isAns
                        ? 'chip-ok font-semibold'
                        : isUserWrong
                        ? 'chip-err'
                        : 'bg-[var(--bg-subtle)] border-[var(--rule)] text-secondary'
                    }`}
                  >
                    <span className="font-bold shrink-0">{LETTERS[idx]}.</span>
                    <span className="flex-1">{opt}</span>
                    {isAns && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                    {isUserWrong && <X className="w-4 h-4 shrink-0 mt-0.5" />}
                  </div>
                );
              })}
            </div>

            {activePin.q.explanation && (
              <div className="p-3.5 rounded-[14px] bg-[var(--beak-soft)] border border-[var(--beak-border)] text-[14.5px] text-primary leading-relaxed">
                <strong>Giải thích:</strong> {activePin.q.explanation}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onPracticeQuestion(activePin.subject, activePin.q);
                  setActivePin(null);
                }}
                className="btn-navy flex-1 px-5 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Mở trong Luyện tập</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleBookmark(activePin.subject, activePin.q.id);
                  setActivePin((prev) => (prev ? { ...prev, isSaved: !prev.isSaved } : null));
                }}
                className="btn-glass-white px-4 text-[15px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{activePin.isSaved ? 'Gỡ lưu' : 'Lưu lại'}</span>
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
