import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  List,
  Play,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { ChapterNumber, ExamRecord, LETTERS, Question } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { ModalShell } from './GlassUI';
import { RollingNumber } from './RollingNumber';
import { SwanMascot } from './SwanMascot';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamView({
  subjectData,
  reduceMotion = false,
  autoStartCount,
  onClearAutoStart,
  onFinishExam,
  onOpenTheory,
  onActiveChange,
}: {
  subjectData: LoadedSubjectData;
  reduceMotion?: boolean;
  autoStartCount?: number | null;
  onClearAutoStart?: () => void;
  onFinishExam: (rec: ExamRecord, detailAnswers: Record<string, number>) => void;
  onOpenTheory: (sectionCode: string) => void;
  onActiveChange?: (isTakingExam: boolean) => void;
}) {
  const { questions, decks, chapters, chapterTitles, shortName } = subjectData;

  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [scope, setScope] = useState<'all' | ChapterNumber>('all');
  const [count, setCount] = useState<number>(Math.min(40, questions.length));
  const [minutes, setMinutes] = useState<number>(25);

  const [examTitle, setExamTitle] = useState('');
  const [examQs, setExamQs] = useState<Question[]>([]);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTimeSec, setTotalTimeSec] = useState(1);
  const [startedAt, setStartedAt] = useState(0);
  const [lastRecord, setLastRecord] = useState<ExamRecord | null>(null);

  const [showSheet, setShowSheet] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Notify parent so mobile bottom nav hides during an active exam
  useEffect(() => {
    onActiveChange?.(phase === 'running');
  }, [phase, onActiveChange]);

  useEffect(() => {
    setPhase('setup');
    setScope('all');
    setShowSheet(false);
    setConfirmOpen(false);
  }, [subjectData.id]);

  const startWithQuestions = (chosen: Question[], title: string, mins: number) => {
    if (chosen.length === 0) return;
    setExamTitle(title);
    setExamQs(chosen);
    setPicks({});
    setFlags([]);
    setIdx(0);
    setTimeLeft(mins * 60);
    setTotalTimeSec(Math.max(1, mins * 60));
    setStartedAt(Date.now());
    setShowSheet(false);
    setConfirmOpen(false);
    setPhase('running');
    window.scrollTo({ top: 0 });
  };

  const startCustomExam = (useScope = scope, useCount = count, useMinutes = minutes) => {
    const pool = useScope === 'all' ? questions : questions.filter((q) => q.chapter === useScope);
    const chosen = shuffle(pool).slice(0, Math.min(useCount, pool.length));
    const label = `${useScope === 'all' ? `Tổng hợp ${shortName}` : `Chương ${useScope}`} (${chosen.length} câu)`;
    startWithQuestions(chosen, label, useMinutes);
  };

  useEffect(() => {
    if (autoStartCount && phase === 'setup') {
      startCustomExam('all', autoStartCount, Math.max(10, Math.round(autoStartCount * 0.6)));
      onClearAutoStart?.();
    }
  }, [autoStartCount]);

  // Countdown timer
  const finishExamNow = () => {
    if (examQs.length === 0) return;
    const correct = examQs.filter((q) => picks[q.id] === q.answerIndex).length;
    const score10 = Number(((correct / examQs.length) * 10).toFixed(2));
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const rec: ExamRecord = {
      id: `exam_${Date.now()}`,
      createdAt: new Date().toISOString(),
      scope: examTitle || `${shortName} (${examQs.length} câu)`,
      total: examQs.length,
      correct,
      score10,
      durationSec,
    };
    setConfirmOpen(false);
    setShowSheet(false);
    setLastRecord(rec);
    setPhase('result');
    onFinishExam(rec, picks);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          finishExamNow();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, examQs, picks]);

  // Keyboard nav during exam (optional on desktop)
  useEffect(() => {
    if (phase !== 'running' || confirmOpen || showSheet) return;
    const onKey = (e: KeyboardEvent) => {
      const q = examQs[idx];
      if (!q) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      const maxOpts = q.options.length;
      if (k === 'arrowdown') {
        e.preventDefault();
        setPicks((p) => ({ ...p, [q.id]: p[q.id] === undefined ? 0 : (p[q.id] + 1) % maxOpts }));
      } else if (k === 'arrowup') {
        e.preventDefault();
        setPicks((p) => ({
          ...p,
          [q.id]: p[q.id] === undefined ? maxOpts - 1 : (p[q.id] + maxOpts - 1) % maxOpts,
        }));
      } else if (k === 'arrowright') {
        e.preventDefault();
        setIdx((i) => Math.min(examQs.length - 1, i + 1));
      } else if (k === 'arrowleft') {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (/^[1-4]$/.test(k)) {
        const num = Number(k) - 1;
        if (num < maxOpts) setPicks((p) => ({ ...p, [q.id]: num }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, examQs, confirmOpen, showSheet]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && idx < examQs.length - 1) setIdx((i) => i + 1);
      else if (dx > 0 && idx > 0) setIdx((i) => i - 1);
    }
  };

  // Weak-chapter breakdown for result screen
  const chapterBreakdown = useMemo(() => {
    if (phase !== 'result') return [];
    const map = new Map<number, { ch: number; total: number; correct: number }>();
    for (const q of examQs) {
      const cur = map.get(q.chapter) || { ch: q.chapter, total: 0, correct: 0 };
      cur.total += 1;
      if (picks[q.id] === q.answerIndex) cur.correct += 1;
      map.set(q.chapter, cur);
    }
    return Array.from(map.values())
      .map((item) => ({ ...item, pct: Math.round((item.correct / item.total) * 100) }))
      .sort((a, b) => a.pct - b.pct);
  }, [phase, examQs, picks]);

  const wrongExamQs = useMemo(
    () => (phase === 'result' ? examQs.filter((q) => picks[q.id] !== q.answerIndex) : []),
    [phase, examQs, picks]
  );

  // ================= SETUP SCREEN =================
  if (phase === 'setup') {
    const scopeCount =
      scope === 'all' ? questions.length : questions.filter((q) => q.chapter === scope).length;

    return (
      <div className="space-y-5 pb-16">
        <div className="studio-card p-5 sm:p-6">
          <h1 className="font-display text-[26px] sm:text-[30px] font-semibold text-primary">
            Thi thử {shortName}
          </h1>
          <p className="text-[15px] text-secondary mt-1">
            Chọn một bộ đề có sẵn hoặc tự trộn đề theo chương. Trong lúc thi không hiện đáp án.
          </p>

          {/* Auto-discovered decks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
            {decks.map((dk) => (
              <div
                key={dk.id}
                className="rounded-[16px] bg-[var(--bg-subtle)] border border-[var(--rule)] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[16px] font-semibold text-primary leading-snug">
                      {dk.label}
                    </h2>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] shrink-0 tabular-nums">
                      {dk.count} câu
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    {dk.chapters.length === 1
                      ? `Chương ${dk.chapters[0]}`
                      : `Chương ${dk.chapters.join(', ')}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    startWithQuestions(
                      shuffle(dk.questions),
                      dk.label,
                      Math.max(10, Math.ceil(dk.count * 0.6))
                    )
                  }
                  className="btn-terracotta px-4 text-[15px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt đầu thi
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Exam Builder */}
        <div className="studio-card p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-[22px] font-semibold text-primary">
            Tự chọn đề trộn ngẫu nhiên
          </h2>

          <div>
            <label className="text-[15px] font-medium text-secondary block mb-2">Phạm vi</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`min-h-[48px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition ${
                  scope === 'all'
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
                }`}
              >
                Tất cả ({questions.length})
              </button>
              {chapters.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setScope(c)}
                  className={`min-h-[48px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition ${
                    scope === c
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
                  }`}
                >
                  Ch.{c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[15px] font-medium text-secondary block mb-2">Số câu</label>
              <div className="grid grid-cols-4 gap-2">
                {[20, 40, 50, 60].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCount(c)}
                    className={`min-h-[48px] rounded-[12px] border text-[16px] font-semibold cursor-pointer tabular-nums ${
                      count === c
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-primary'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[15px] font-medium text-secondary block mb-2">Thời gian</label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 25, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinutes(m)}
                    className={`min-h-[48px] rounded-[12px] border text-[16px] font-semibold cursor-pointer tabular-nums ${
                      minutes === m
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-primary'
                    }`}
                  >
                    {m}p
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startCustomExam()}
            className="btn-charcoal w-full sm:w-auto px-7 text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Bắt đầu ({Math.min(count, scopeCount)} câu · {minutes} phút)
          </button>
        </div>
      </div>
    );
  }

  // ================= RUNNING EXAM SCREEN =================
  if (phase === 'running') {
    const q = examQs[idx];
    const answeredCount = Object.keys(picks).length;
    const unansweredCount = examQs.length - answeredCount;
    const isFlagged = flags.includes(q.id);
    const lowTime = timeLeft <= 120;
    const arcPct = Math.max(0, Math.min(1, timeLeft / Math.max(1, totalTimeSec)));
    const arcLen = Math.PI * 38; // semicircle radius 38 so 3-digit times like 105:00 sit cleanly inside
    const arcOffset = arcLen * (1 - arcPct);

    return (
      <div className="max-w-[720px] mx-auto pt-1 pb-[136px] md:pb-12">
        {/* Semicircle Arc Countdown Timer + Sheet Trigger Header */}
        <div className="lab-card px-4 py-2.5 flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-3">
            <div className="relative w-[92px] h-[52px] flex items-end justify-center shrink-0">
              <svg width="92" height="52" viewBox="0 0 92 52" className="overflow-visible">
                <path
                  d="M8,46 A38,38 0 0,1 84,46"
                  fill="none"
                  stroke="var(--bg-mist)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M8,46 A38,38 0 0,1 84,46"
                  fill="none"
                  stroke={lowTime ? 'var(--err)' : 'var(--accent)'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={arcLen}
                  strokeDashoffset={arcOffset}
                  style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s ease' }}
                />
              </svg>
              <span
                className={`absolute bottom-1 font-dot text-[19px] leading-none tabular-nums ${
                  lowTime ? 'text-[var(--err-text)]' : 'text-primary'
                }`}
              >
                {formatTime(timeLeft)}
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[13px] font-semibold text-secondary">
              <Clock className="w-3.5 h-3.5" />
              Còn lại
            </span>
          </div>

          <span className="text-[15px] text-secondary tabular-nums">
            <strong className="text-primary">{answeredCount}</strong>/{examQs.length}
          </span>

          <button
            type="button"
            onClick={() => setShowSheet(true)}
            aria-label="Mở bảng số câu"
            className="min-h-[48px] px-3 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--rule-strong)] text-[15px] font-medium text-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <List className="w-5 h-5" />
            <span className="hidden sm:inline">Bảng câu</span>
          </button>
        </div>

        {/* Question Card (NO answers revealed during exam!) */}
        <motion.article
          key={q.id}
          initial={reduceMotion ? false : { opacity: 0.4, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="studio-card p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--rule)]">
            <span className="text-[15px] font-semibold text-primary tabular-nums">
              Câu {idx + 1} / {examQs.length} · Ch.{q.chapter}
            </span>
            <button
              type="button"
              onClick={() =>
                setFlags((prev) =>
                  prev.includes(q.id) ? prev.filter((x) => x !== q.id) : [...prev, q.id]
                )
              }
              className={`min-h-[44px] px-3 rounded-[10px] border text-[15px] inline-flex items-center gap-1.5 cursor-pointer ${
                isFlagged
                  ? 'bg-[var(--beak-soft)] border-[var(--beak)] text-[var(--beak-text)] font-semibold'
                  : 'bg-transparent border-[var(--rule-strong)] text-secondary'
              }`}
            >
              <Flag
                className="w-4 h-4"
                fill={isFlagged ? 'var(--beak)' : 'none'}
                color={isFlagged ? 'var(--beak)' : 'currentColor'}
              />
              {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}
            </button>
          </div>

          <h2 className="text-[18px] sm:text-[19px] font-medium text-primary leading-[1.65] mt-5 mb-5">
            {q.question}
          </h2>

          <div className="space-y-3" role="radiogroup">
            {q.options.map((opt, oi) => {
              const picked = picks[q.id] === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  onClick={() => setPicks((prev) => ({ ...prev, [q.id]: oi }))}
                  className={`w-full px-4 py-3.5 text-left flex items-start gap-3.5 cursor-pointer ${
                    picked ? 'option-tile-selected' : 'option-tile'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-[9px] border text-[15px] font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                      picked ? 'option-key-selected' : 'option-key'
                    }`}
                  >
                    {LETTERS[oi]}
                  </span>
                  <span className="text-[16px] leading-[1.58] flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop action row */}
          <div className="hidden md:flex items-center justify-between gap-3 mt-6 pt-5 border-t border-[var(--rule)]">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn-terracotta px-6 text-[16px] inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Nộp bài
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={idx === 0}
                className="btn-cream px-4 text-[16px] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Trước
              </button>
              <button
                type="button"
                onClick={() => setIdx((i) => Math.min(examQs.length - 1, i + 1))}
                disabled={idx === examQs.length - 1}
                className="btn-charcoal px-5 text-[16px] inline-flex items-center gap-1 cursor-pointer"
              >
                Tiếp <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.article>

        {/* Mobile Fixed Bottom Thumb Action Bar */}
        <div
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-paper-solid)] border-t border-[var(--rule-strong)] px-3 pt-2.5 pb-safe"
          style={{ boxShadow: '0 -6px 20px rgba(84, 58, 44, 0.08)' }}
        >
          <div className="flex items-center gap-2 max-w-[720px] mx-auto">
            <button
              type="button"
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              aria-label="Câu trước"
              className="btn-cream min-w-[48px] px-3 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn-terracotta flex-1 text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Nộp bài
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => Math.min(examQs.length - 1, i + 1))}
              disabled={idx === examQs.length - 1}
              aria-label="Câu tiếp"
              className="btn-charcoal min-w-[48px] px-3 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Sheet Question Number Grid */}
        <AnimatePresence>
          {showSheet && (
            <motion.div
              className="fixed inset-0 z-50 flex items-end justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="absolute inset-0 bg-[#1F1916]/45" onClick={() => setShowSheet(false)} />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="relative z-10 w-full max-w-[720px] max-h-[76vh] bg-[var(--bg-paper-solid)] rounded-t-[24px] border-t border-[var(--rule)] p-5 pb-safe flex flex-col"
              >
                <div className="w-10 h-1 rounded-full bg-[var(--rule-strong)] mx-auto mb-3 shrink-0" />
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <h3 className="font-display text-xl font-semibold text-primary">
                    Phiếu trả lời ({answeredCount}/{examQs.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowSheet(false)}
                    aria-label="Đóng bảng câu"
                    className="min-w-[48px] min-h-[48px] flex items-center justify-center text-secondary cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted mb-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" /> Đã làm ({answeredCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-full bg-[var(--rule-strong)]" /> Chưa làm ({unansweredCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-full bg-[var(--beak)]" /> Đánh dấu ({flags.length})
                  </span>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 overflow-y-auto pr-1 pb-3">
                  {examQs.map((eq, i) => {
                    const done = picks[eq.id] !== undefined;
                    const fl = flags.includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => {
                          setIdx(i);
                          setShowSheet(false);
                        }}
                        className={`relative min-h-[48px] rounded-[10px] border text-[16px] font-semibold tabular-nums cursor-pointer ${
                          done
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                            : 'bg-[var(--bg-subtle)] border-[var(--rule)] text-primary'
                        } ${i === idx ? 'ring-2 ring-[var(--charcoal)]' : ''}`}
                      >
                        {i + 1}
                        {fl && (
                          <span
                            className="absolute top-1 right-1 w-2 h-2 rounded-full"
                            style={{ backgroundColor: 'var(--beak)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Confirm Submit Modal */}
        <ModalShell open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="max-w-sm">
          <div className="flex flex-col items-center text-center">
            <SwanMascot mood="idle" size={64} />
            <h3 className="font-display text-2xl font-semibold text-primary mt-2">
              Xác nhận nộp bài?
            </h3>
            <p className="text-[16px] text-secondary mt-2 leading-relaxed">
              {unansweredCount > 0 ? (
                <>
                  Bạn còn <strong className="text-[var(--accent)]">{unansweredCount} câu</strong> chưa chọn đáp án. Bạn vẫn muốn nộp ngay?
                </>
              ) : (
                'Bạn đã hoàn thành toàn bộ câu hỏi trong đề. Sẵn sàng xem kết quả nhé!'
              )}
            </p>
            <div className="grid grid-cols-1 gap-2.5 w-full mt-5">
              <button
                type="button"
                onClick={finishExamNow}
                className="btn-terracotta w-full text-[16px] cursor-pointer"
              >
                Nộp bài ngay
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="btn-cream w-full text-[16px] cursor-pointer"
              >
                Quay lại kiểm tra
              </button>
            </div>
          </div>
        </ModalShell>
      </div>
    );
  }

  // ================= RESULT SCREEN =================
  const rec = lastRecord!;
  return (
    <div className="max-w-[760px] mx-auto space-y-5 pb-16">
      <div className="studio-hero-terracotta p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="w-20 h-20 rounded-full bg-white/95 flex items-center justify-center shrink-0">
            <SwanMascot mood={rec.score10 >= 5 ? 'happy' : 'encourage'} size={62} />
          </div>
          <div>
            <h1 className="font-display text-[28px] sm:text-[32px] font-semibold text-white leading-tight">
              {rec.score10 >= 8.5
                ? 'Làm bài rất tốt!'
                : rec.score10 >= 6.5
                ? 'Kết quả khá ổn rồi'
                : 'Cố thêm chút nữa nhé'}
            </h1>
            <p className="text-[15px] text-white/90 mt-1 tabular-nums">
              {rec.scope} · Đúng {rec.correct}/{rec.total} câu · {formatTime(rec.durationSec)}
            </p>
          </div>
        </div>
        <div className="text-center shrink-0">
          <div className="font-dot text-[56px] leading-none text-white">
            <RollingNumber value={Math.round(rec.score10 * 10) / 10} reduceMotion={reduceMotion} />
          </div>
          <div className="text-xs text-white/80 mt-1">điểm / 10</div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2.5">
        {wrongExamQs.length > 0 && (
          <button
            type="button"
            onClick={() =>
              startWithQuestions(
                shuffle(wrongExamQs),
                `Làm lại câu sai (${wrongExamQs.length} câu)`,
                Math.max(5, Math.ceil(wrongExamQs.length * 0.6))
              )
            }
            className="btn-terracotta px-6 text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-none"
          >
            <RotateCcw className="w-4 h-4" />
            Làm lại câu sai ({wrongExamQs.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="btn-cream px-6 text-[16px] cursor-pointer flex-1 sm:flex-none"
        >
          Chọn đề khác
        </button>
      </div>

      {/* Weak chapters breakdown — liquid-column water tubes! */}
      <section className="lab-card p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-[22px] font-medium text-primary">
          Điểm từng chương (cột ống nước)
        </h2>

        <div className="flex items-end justify-around gap-3 h-[168px] pt-4 px-2">
          {chapterBreakdown.map((item, i) => {
            const pct = Math.max(8, Math.min(100, item.pct));
            const liquid =
              item.pct >= 80
                ? 'linear-gradient(180deg, #6CE0B0, #25855A)'
                : item.pct >= 50
                ? 'linear-gradient(180deg, #8AC2FF, #3F59A8)'
                : 'linear-gradient(180deg, #FFA794, #E06B58)';
            return (
              <div key={item.ch} className="flex flex-col items-center gap-1.5 flex-1 max-w-[54px] h-full justify-end">
                <span className="text-[12px] font-bold text-primary tabular-nums">{item.pct}%</span>
                <div className="w-7 flex-1 rounded-full bg-[var(--bg-mist)] border border-white/70 overflow-hidden flex items-end p-0.5">
                  <motion.div
                    className="w-full rounded-full"
                    style={{ background: liquid }}
                    initial={reduceMotion ? { height: `${pct}%` } : { height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: reduceMotion ? 0 : 0.75, delay: i * 0.06 }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-secondary tabular-nums">Ch.{item.ch}</span>
              </div>
            );
          })}
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[var(--rule)]">
          {chapterBreakdown.map((item) => (
            <div key={item.ch} className="flex items-baseline justify-between gap-2 text-[14.5px]">
              <span className="font-medium text-primary truncate">
                Chương {item.ch}
                {chapterTitles[item.ch] ? ` — ${chapterTitles[item.ch]}` : ''}
              </span>
              <span
                className="font-bold shrink-0 tabular-nums"
                style={{
                  color: item.pct >= 80 ? 'var(--ok-text)' : item.pct >= 50 ? 'var(--beak-text)' : 'var(--err-text)',
                }}
              >
                {item.correct}/{item.total} ({item.pct}%)
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Detailed answer review */}
      <section className="space-y-3">
        <h2 className="font-display text-[22px] font-semibold text-primary px-1">
          Xem lại chi tiết
        </h2>
        {examQs.map((q, i) => {
          const picked = picks[q.id];
          const isOk = picked === q.answerIndex;
          return (
            <article key={q.id} className="studio-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-[15px] font-semibold">
                  {isOk ? (
                    <span className="text-[var(--ok)] inline-flex items-center gap-1">
                      <Check className="w-4 h-4 stroke-[2.5]" /> Đúng
                    </span>
                  ) : (
                    <span className="text-[var(--err)] inline-flex items-center gap-1">
                      <X className="w-4 h-4 stroke-[2.5]" /> Sai
                    </span>
                  )}
                  <span className="text-muted">· Câu {i + 1} (Ch.{q.chapter})</span>
                </div>
                {(/^\d+\.\d+$/.test(q.section) || /^L[1-8]$/.test(q.section)) && (
                  <button
                    type="button"
                    onClick={() => onOpenTheory(q.section)}
                    className="text-sm text-[var(--accent)] font-medium hover:underline cursor-pointer"
                  >
                    Xem lý thuyết
                  </button>
                )}
              </div>
              <p className="text-[16px] font-medium text-primary leading-relaxed mb-2">
                {q.question}
              </p>
              <div className="text-[15px] space-y-1">
                {picked !== undefined && !isOk && (
                  <p className="text-[var(--err-text)]">
                    Bạn chọn: <strong>{LETTERS[picked]}.</strong> {q.options[picked]}
                  </p>
                )}
                {picked === undefined && (
                  <p className="text-[var(--beak-text)]">Bạn chưa chọn đáp án câu này.</p>
                )}
                <p className="text-[var(--ok-text)]">
                  Đáp án đúng: <strong>{LETTERS[q.answerIndex]}.</strong> {q.options[q.answerIndex]}
                </p>
                {q.explanation && (
                  <p className="text-[15px] text-secondary pt-1 leading-relaxed">{q.explanation}</p>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
