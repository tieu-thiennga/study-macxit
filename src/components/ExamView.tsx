import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Trophy,
  Play,
  Flag,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Send,
  BookOpen,
} from 'lucide-react';
import { CHAPTER_INFO, ChapterNumber, ExamRecord, LETTERS, Question } from '../types';
import { DifficultyBadge, ProgressRing } from './GlassUI';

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
  questions,
  autoStartCount,
  onClearAutoStart,
  onFinishExam,
  onOpenTheory,
}: {
  questions: Question[];
  autoStartCount?: number | null;
  onClearAutoStart?: () => void;
  onFinishExam: (rec: ExamRecord, detailAnswers: Record<string, number>) => void;
  onOpenTheory: (sectionCode: string) => void;
}) {
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [scope, setScope] = useState<'all' | ChapterNumber>('all');
  const [count, setCount] = useState<number>(50);
  const [minutes, setMinutes] = useState<number>(30);

  const [examQs, setExamQs] = useState<Question[]>([]);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [lastRecord, setLastRecord] = useState<ExamRecord | null>(null);

  const startExam = (useScope = scope, useCount = count, useMinutes = minutes) => {
    const pool = useScope === 'all' ? questions : questions.filter((q) => q.chapter === useScope);
    const chosen = shuffle(pool).slice(0, Math.min(useCount, pool.length));
    setExamQs(chosen);
    setPicks({});
    setFlags([]);
    setIdx(0);
    setTimeLeft(useMinutes * 60);
    setStartedAt(Date.now());
    setPhase('running');
  };

  useEffect(() => {
    if (autoStartCount && phase === 'setup') {
      startExam('all', autoStartCount, Math.round(autoStartCount * 0.6));
      onClearAutoStart?.();
    }
  }, [autoStartCount]);

  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const q = examQs[idx];
      if (!q) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowdown') {
        e.preventDefault();
        setPicks((prev) => ({ ...prev, [q.id]: prev[q.id] === undefined ? 0 : (prev[q.id] + 1) % 4 }));
      } else if (k === 'arrowup') {
        e.preventDefault();
        setPicks((prev) => ({ ...prev, [q.id]: prev[q.id] === undefined ? 3 : (prev[q.id] + 3) % 4 }));
      } else if (k === 'enter' || k === 'arrowright') {
        e.preventDefault();
        setIdx((i) => Math.min(examQs.length - 1, i + 1));
      } else if (k === 'arrowleft') {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (['1', '2', '3', '4'].includes(k)) {
        setPicks((prev) => ({ ...prev, [q.id]: Number(k) - 1 }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, examQs]);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, examQs, picks]);

  const handleSubmit = () => {
    if (examQs.length === 0) return;
    const correct = examQs.filter((q) => picks[q.id] === q.answerIndex).length;
    const score10 = Number(((correct / examQs.length) * 10).toFixed(2));
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const rec: ExamRecord = {
      id: `exam_${Date.now()}`,
      createdAt: new Date().toISOString(),
      scope: `${scope === 'all' ? 'Tổng hợp 5–6–7' : `Chương ${scope}`} (${examQs.length} câu)`,
      total: examQs.length,
      correct,
      score10,
      durationSec,
    };
    setLastRecord(rec);
    setPhase('result');
    onFinishExam(rec, picks);
  };

  if (phase === 'setup') {
    return (
      <div className="max-w-2xl mx-auto pb-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card glass-specular p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center border border-white/40 shadow-lg">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-primary">Phòng thi thử tính giờ</h2>
              <p className="text-sm text-secondary">Trộn đề ngẫu nhiên, chấm điểm thang 10 và xem lại từng câu sai</p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-2">1. Phạm vi đề thi</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['all', 5, 6, 7] as const).map((s) => (
                  <button
                    key={String(s)}
                    onClick={() => setScope(s)}
                    className={`rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-semibold cursor-pointer transition ${
                      scope === s ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
                    }`}
                  >
                    {s === 'all' ? 'Tổng hợp 5-6-7' : `Chương ${s}`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-2">2. Số lượng câu hỏi</label>
              <div className="grid grid-cols-4 gap-2">
                {[20, 40, 50, 60].map((c) => (
                  <button
                    key={c}
                    onClick={() => setCount(c)}
                    className={`rounded-2xl py-2.5 text-sm font-bold cursor-pointer transition ${
                      count === c ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
                    }`}
                  >
                    {c} câu
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-2">3. Thời gian làm bài</label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 30, 45].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMinutes(m)}
                    className={`rounded-2xl py-2.5 text-sm font-bold cursor-pointer transition ${
                      minutes === m ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
                    }`}
                  >
                    {m} phút
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => startExam()}
              className="w-full glass-btn-primary rounded-2xl py-3.5 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Bắt đầu làm bài thi ngay
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (phase === 'running') {
    const q = examQs[idx];
    const answeredCount = Object.keys(picks).length;
    const isFlagged = flags.includes(q.id);
    const lowTime = timeLeft <= 120;

    return (
      <div className="space-y-4 pb-32 lg:pb-8">
        {/* Top Exam Status Bar */}
        <div className="glass-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-extrabold text-sm border ${
                lowTime ? 'chip-err animate-pulse' : 'chip-info'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTime(timeLeft)}
            </div>
            <span className="text-xs sm:text-sm text-secondary">
              Đã chọn: <strong className="text-primary">{answeredCount}/{examQs.length}</strong>
            </span>
          </div>

          <button
            onClick={handleSubmit}
            className="glass-btn-primary rounded-full px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Nộp bài & chấm điểm
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 glass-card glass-specular p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border border-white/20 bg-white/10 text-ch-${q.chapter}`}
                >
                  Câu {idx + 1} / {examQs.length}
                </span>
                <DifficultyBadge difficulty={q.difficulty} />
              </div>
              <button
                onClick={() =>
                  setFlags((prev) =>
                    prev.includes(q.id) ? prev.filter((x) => x !== q.id) : [...prev, q.id]
                  )
                }
                className={`glass-pill rounded-full px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  isFlagged ? 'text-amber-400 border-amber-400/50 bg-amber-500/15' : 'text-secondary'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {isFlagged ? 'Đã gắn cờ' : 'Xem lại sau'}
              </button>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-primary leading-relaxed mb-5">
              {q.question}
            </h3>

            <div className="space-y-2.5">
              {q.options.map((opt, oi) => {
                const picked = picks[q.id] === oi;
                return (
                  <button
                    key={oi}
                    onClick={() => setPicks((prev) => ({ ...prev, [q.id]: oi }))}
                    className={`w-full text-left rounded-2xl p-3.5 sm:p-4 flex items-start gap-3 transition cursor-pointer ${
                      picked
                        ? 'option-selected text-primary'
                        : 'glass-pill text-primary hover:border-[#d9a399]/60'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                        picked
                          ? 'option-selected-badge'
                          : 'surface-pearl text-primary border-white/60'
                      }`}
                    >
                      {LETTERS[oi]}
                    </span>
                    <span className="text-sm sm:text-[15px] leading-relaxed font-medium">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/12">
              <button
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={idx === 0}
                className="glass-pill rounded-2xl px-4 py-2 text-sm font-semibold text-primary flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Trước
              </button>
              <button
                onClick={() => setIdx((i) => Math.min(examQs.length - 1, i + 1))}
                disabled={idx === examQs.length - 1}
                className="glass-btn-primary rounded-2xl px-4 py-2 text-sm font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                Tiếp <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <aside className="lg:col-span-4 glass-card p-4">
            <h4 className="text-sm font-bold text-primary mb-3">Phiếu trả lời ({answeredCount}/{examQs.length})</h4>
            <div className="grid grid-cols-6 gap-1.5">
              {examQs.map((eq, i) => {
                const picked = picks[eq.id] !== undefined;
                const fl = flags.includes(eq.id);
                let cls = 'surface-pearl border divider-soft text-secondary';
                if (picked) cls = 'chip-info border';
                if (i === idx) cls += ' ring-2 ring-[#c87492] text-primary font-extrabold';
                return (
                  <button
                    key={eq.id}
                    onClick={() => setIdx(i)}
                    className={`relative h-9 rounded-xl border text-xs font-bold cursor-pointer ${cls}`}
                  >
                    {i + 1}
                    {fl && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400" />}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Result view
  const rec = lastRecord!;
  const pct = (rec.correct / rec.total) * 100;
  return (
    <div className="space-y-5 pb-10">
      <div className="glass-card glass-specular p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6 justify-between">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <ProgressRing
            percent={pct}
            size={112}
            stroke={10}
            color={rec.score10 >= 8 ? '#34d399' : rec.score10 >= 5 ? '#38bdf8' : '#fb7185'}
            label={`${rec.score10.toFixed(1)}`}
            sublabel="điểm / 10"
          />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">Kết quả bài thi</span>
            <h2 className="text-2xl font-extrabold text-primary mt-0.5">
              {rec.score10 >= 9
                ? 'Xuất sắc! Phong độ thủ khoa 🏆'
                : rec.score10 >= 7.5
                ? 'Rất tốt! Cố thêm chút nữa lên 9+'
                : rec.score10 >= 5
                ? 'Đạt yêu cầu! Ôn lại các câu sai bên dưới'
                : 'Cần củng cố thêm kiến thức nhé!'}
            </h2>
            <p className="text-sm text-secondary mt-1">
              {rec.scope} • Đúng <strong className="text-emerald-400">{rec.correct}/{rec.total}</strong> câu • Thời gian:{' '}
              <strong className="text-primary">{formatTime(rec.durationSec)}</strong>
            </p>
          </div>
        </div>
        <button
          onClick={() => setPhase('setup')}
          className="glass-btn-primary rounded-2xl px-5 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Tạo đề thi mới
        </button>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-extrabold text-primary px-1">Xem lại chi tiết bài làm</h3>
        {examQs.map((q, i) => {
          const picked = picks[q.id];
          const isCorrect = picked === q.answerIndex;
          return (
            <div key={q.id} className="glass-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  )}
                  <span className="text-xs font-bold text-primary">
                    Câu {i + 1} (Ch.{q.chapter} • Mục {q.section})
                  </span>
                  <DifficultyBadge difficulty={q.difficulty} />
                </div>
                <button
                  onClick={() => onOpenTheory(q.section)}
                  className="text-xs font-semibold text-sky-400 flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Lý thuyết
                </button>
              </div>
              <p className="text-sm font-bold text-primary leading-relaxed mb-2">{q.question}</p>
              <div className="text-xs sm:text-sm space-y-1">
                {picked !== undefined && !isCorrect && (
                  <p className="text-rose-400">
                    Bạn chọn: <strong>{LETTERS[picked]}.</strong> {q.options[picked]}
                  </p>
                )}
                {picked === undefined && <p className="text-amber-400">Bạn chưa chọn đáp án câu này.</p>}
                <p className="text-emerald-400">
                  Đáp án đúng: <strong>{LETTERS[q.answerIndex]}.</strong> {q.options[q.answerIndex]}
                </p>
                <p className="text-xs text-secondary italic pt-1">
                  → {q.explanation} ({q.textbookRef})
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
