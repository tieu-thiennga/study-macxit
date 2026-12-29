import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  FolderOpen,
  FileText,
  Landmark,
  Layers,
  CornerDownLeft,
  Sparkles,
} from 'lucide-react';
import { ChapterNumber, ExamRecord, LAW_DECK_LABELS, LETTERS, LawDeck, Question, SOURCE_META, SUBJECTS, SubjectId } from '../types';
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
  subject,
  questions,
  updatedQuestions = [],
  autoStartCount,
  onClearAutoStart,
  onFinishExam,
  onOpenTheory,
}: {
  subject: SubjectId;
  questions: Question[];
  updatedQuestions?: Question[];
  autoStartCount?: number | null;
  onClearAutoStart?: () => void;
  onFinishExam: (rec: ExamRecord, detailAnswers: Record<string, number>) => void;
  onOpenTheory: (sectionCode: string) => void;
}) {
  const meta = SUBJECTS[subject];
  const isLaw = subject === 'pldc';
  const [phase, setPhase] = useState<'setup' | 'running' | 'practice_update' | 'result'>('setup');
  const [scope, setScope] = useState<'all' | ChapterNumber>('all');
  const [count, setCount] = useState<number>(50);
  const [minutes, setMinutes] = useState<number>(30);

  const [folderOpen, setFolderOpen] = useState(true);
  const [examTitle, setExamTitle] = useState('');
  const [examQs, setExamQs] = useState<Question[]>([]);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [lastRecord, setLastRecord] = useState<ExamRecord | null>(null);

  // Reset to setup whenever switching subject
  useEffect(() => {
    setPhase('setup');
    setScope('all');
    setFolderOpen(true);
  }, [subject]);

  const pdfQs = updatedQuestions.filter((q) => q.source === 'pdf');
  const docxQs = updatedQuestions.filter((q) => q.source === 'docx');
  const coreUpdateQs = [...pdfQs, ...docxQs];
  const olympicQs = updatedQuestions.filter((q) => q.source === 'olympic');
  const tonghopQs = updatedQuestions.filter((q) => q.source === 'tonghop50');
  const ch5BkQs = updatedQuestions.filter((q) => q.source === 'ch5_bk');

  const startExam = (useScope = scope, useCount = count, useMinutes = minutes) => {
    const pool = useScope === 'all' ? questions : questions.filter((q) => q.chapter === useScope);
    const chosen = shuffle(pool).slice(0, Math.min(useCount, pool.length));
    const scopeLabel = useScope === 'all' ? `Tổng hợp ${meta.shortName}` : `Chương ${useScope}`;
    const label = `${scopeLabel} (${chosen.length} câu)`;
    setExamTitle(label);
    setExamQs(chosen);
    setPicks({});
    setSubmittedIds({});
    setFlags([]);
    setIdx(0);
    setTimeLeft(useMinutes * 60);
    setStartedAt(Date.now());
    setPhase('running');
  };

  const startUpdateDeck = (deckQs: Question[], title: string, mode: 'timed' | 'submit') => {
    if (deckQs.length === 0) return;
    const chosen = mode === 'timed' ? shuffle(deckQs) : [...deckQs];
    setExamTitle(title);
    setExamQs(chosen);
    setPicks({});
    setSubmittedIds({});
    setFlags([]);
    setIdx(0);
    setTimeLeft(Math.max(10, Math.ceil(chosen.length * 0.6)) * 60);
    setStartedAt(Date.now());
    setPhase(mode === 'timed' ? 'running' : 'practice_update');
  };

  useEffect(() => {
    if (autoStartCount && phase === 'setup') {
      startExam('all', autoStartCount, Math.round(autoStartCount * 0.6));
      onClearAutoStart?.();
    }
  }, [autoStartCount]);

  // Keyboard control: ↑ / ↓ pick option, Enter submit/next, ← / → navigate, 1..N direct pick
  useEffect(() => {
    if (phase !== 'running' && phase !== 'practice_update') return;
    const onKey = (e: KeyboardEvent) => {
      const q = examQs[idx];
      if (!q) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      const maxOpts = q.options.length;
      const isSubmitted = phase === 'practice_update' && Boolean(submittedIds[q.id]);

      if (k === 'arrowdown') {
        e.preventDefault();
        if (!isSubmitted) {
          (document.activeElement as HTMLElement | null)?.blur();
          setPicks((prev) => ({ ...prev, [q.id]: prev[q.id] === undefined ? 0 : (prev[q.id] + 1) % maxOpts }));
        }
      } else if (k === 'arrowup') {
        e.preventDefault();
        if (!isSubmitted) {
          (document.activeElement as HTMLElement | null)?.blur();
          setPicks((prev) => ({
            ...prev,
            [q.id]: prev[q.id] === undefined ? maxOpts - 1 : (prev[q.id] + maxOpts - 1) % maxOpts,
          }));
        }
      } else if (k === 'enter') {
        e.preventDefault();
        if (phase === 'practice_update') {
          if (!isSubmitted) {
            if (picks[q.id] !== undefined) {
              setSubmittedIds((prev) => ({ ...prev, [q.id]: true }));
            }
          } else if (idx < examQs.length - 1) {
            setIdx((i) => i + 1);
          }
        } else {
          setIdx((i) => Math.min(examQs.length - 1, i + 1));
        }
      } else if (k === 'arrowright') {
        e.preventDefault();
        setIdx((i) => Math.min(examQs.length - 1, i + 1));
      } else if (k === 'arrowleft') {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (/^[1-4]$/.test(k) && !isSubmitted) {
        const num = Number(k) - 1;
        if (num < maxOpts) {
          setPicks((prev) => ({ ...prev, [q.id]: num }));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, idx, examQs, picks, submittedIds]);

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
      scope: examTitle || `Tổng hợp (${examQs.length} câu)`,
      total: examQs.length,
      correct,
      score10,
      durationSec,
    };
    setLastRecord(rec);
    setPhase('result');
    onFinishExam(rec, picks);
  };

  const canOpenTheory = (sec: string) => /^\d+\.\d+$/.test(sec) || /^L[1-8]$/.test(sec);

  if (phase === 'setup') {
    const updateDecks = isLaw
      ? (['dm1', 'dm2', 's40'] as LawDeck[]).map((dk, i) => {
          const dkQs = questions.filter((q) => q.deck === dk);
          const lbl = LAW_DECK_LABELS[dk];
          return {
            id: `law-${dk}`,
            title: lbl.title,
            subtitle: lbl.desc,
            badge: lbl.badge,
            qs: dkQs,
            cardCls: i === 0 ? 'ch-card-1' : i === 1 ? 'ch-card-2' : 'ch-card-3',
            accentCls: i === 0 ? 'text-ch-1' : i === 1 ? 'text-ch-2' : 'text-ch-3',
            icon: i === 2 ? Layers : FileText,
          };
        })
      : [
          {
            id: 'upd-all',
            title: 'PDF & Văn kiện XIV',
            subtitle: `${pdfQs.length} câu Đề thi PDF + ${docxQs.length} câu Văn kiện Đại hội XIV`,
            badge: 'Tổng hợp cũ',
            qs: coreUpdateQs,
            cardCls: 'ch-card-6',
            accentCls: 'text-ch-6',
            icon: Layers,
          },
          {
            id: 'upd-pdf',
            title: 'Đề thi PDF',
            subtitle: `Ch.5: ${pdfQs.filter((q) => q.chapter === 5).length} • Ch.6: ${pdfQs.filter((q) => q.chapter === 6).length} • Ch.7: ${pdfQs.filter((q) => q.chapter === 7).length} (có câu Đúng/Sai)`,
            badge: 'Nguồn: PDF',
            qs: pdfQs,
            cardCls: 'ch-card-5',
            accentCls: 'text-ch-5',
            icon: FileText,
          },
          {
            id: 'upd-docx',
            title: 'Từ Văn kiện Đại hội XIV',
            subtitle: `Ch.5: ${docxQs.filter((q) => q.chapter === 5).length} • Ch.6: ${docxQs.filter((q) => q.chapter === 6).length} • Ch.7: ${docxQs.filter((q) => q.chapter === 7).length}`,
            badge: 'Nguồn: Văn kiện',
            qs: docxQs,
            cardCls: 'ch-card-7',
            accentCls: 'text-ch-7',
            icon: Landmark,
          },
          {
            id: 'upd-olympic',
            title: 'Olympic Bộ GD&ĐT',
            subtitle: '215 câu ngân hàng Olympic CNXHKH, khớp 100% bảng đáp án gốc (Ch.1–7).',
            badge: 'Mới thêm • Olympic',
            qs: olympicQs,
            cardCls: 'ch-card-1',
            accentCls: 'text-ch-1',
            icon: Trophy,
          },
          {
            id: 'upd-tonghop',
            title: 'Đề tổng hợp CNXHKH',
            subtitle: '50 câu trắc nghiệm tổng hợp trọng tâm ôn thi cuối kỳ (đầy đủ 7 chương).',
            badge: 'Mới thêm • 50 câu',
            qs: tonghopQs,
            cardCls: 'ch-card-2',
            accentCls: 'text-ch-2',
            icon: FileText,
          },
          {
            id: 'upd-ch5bk',
            title: 'Chương 5 — ĐHBK TP.HCM',
            subtitle: '52 câu chuyên sâu Cơ cấu XH-GC & Liên minh giai cấp, tầng lớp (HK223).',
            badge: 'Mới thêm • Ch.5',
            qs: ch5BkQs,
            cardCls: 'ch-card-3',
            accentCls: 'text-ch-3',
            icon: Layers,
          },
        ];

    const hasFolder = isLaw || updatedQuestions.length > 0;

    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-10">
        {/* DEDICATED FOLDER: CNXHKH Đề thi update OR PLĐC Bộ đề thi mẫu */}
        {hasFolder && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card glass-specular p-5 sm:p-7"
          >
            <button
              type="button"
              onClick={() => setFolderOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-12 h-12 rounded-2xl border divider-soft flex items-center justify-center shrink-0 shadow-sm ${isLaw ? 'surface-indigo' : 'surface-peach'}`}>
                  <FolderOpen className={`w-6 h-6 ${isLaw ? 'text-ch-1' : 'text-ch-5'}`} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-primary">
                      {isLaw ? 'Bộ đề thi mẫu PLĐC' : 'Đề thi update'}
                    </h2>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${isLaw ? 'chip-info' : 'chip-warn'}`}>
                      <Sparkles className="w-3 h-3" />{' '}
                      {isLaw ? '3 bộ đề gốc' : `${updatedQuestions.length} câu mới`}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-secondary mt-0.5">
                    {isLaw ? (
                      <>
                        Tổng hợp nguyên bản từ tài liệu VnDoc &amp; SinhVienThamDinh: <strong>Đề mẫu 1</strong> (50), <strong>Đề mẫu 2</strong> (50) &amp; <strong>Bộ 40 câu</strong>
                      </>
                    ) : (
                      <>
                        Gồm <strong>PDF &amp; Văn kiện XIV</strong> ({coreUpdateQs.length}) + <strong>Olympic Bộ GD&amp;ĐT</strong> ({olympicQs.length}) + <strong>Đề tổng hợp</strong> ({tonghopQs.length}) + <strong>Ch.5 ĐHBK</strong> ({ch5BkQs.length})
                      </>
                    )}
                  </p>
                </div>
              </div>
              <span className="glass-pill rounded-full px-3 py-1.5 text-xs font-bold text-secondary shrink-0">
                {folderOpen ? 'Thu gọn' : 'Mở thư mục'}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {folderOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-4 border-t divider-soft">
                    {updateDecks.map((deck) => {
                      const Icon = deck.icon;
                      return (
                        <div
                          key={deck.id}
                          className={`rounded-3xl p-4 sm:p-5 border border-white/70 shadow-sm flex flex-col justify-between ${deck.cardCls}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full surface-pearl border divider-soft ${deck.accentCls}`}>
                                <Icon className="w-3 h-3" />
                                {deck.badge}
                              </span>
                              <span className={`text-sm font-extrabold ${deck.accentCls}`}>
                                {deck.qs.length} câu
                              </span>
                            </div>
                            <h3 className="text-base font-extrabold text-primary leading-snug">
                              {deck.title}
                            </h3>
                            <p className="text-xs text-secondary mt-1.5 leading-relaxed">
                              {deck.subtitle}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 gap-2 mt-4">
                            <button
                              type="button"
                              onClick={() => startUpdateDeck(deck.qs, `${deck.title} (${deck.qs.length} câu)`, 'submit')}
                              className="glass-btn-primary rounded-2xl py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Luyện có Submit &amp; giải thích
                            </button>
                            <button
                              type="button"
                              onClick={() => startUpdateDeck(deck.qs, `Thi ${deck.title} (${deck.qs.length} câu)`, 'timed')}
                              className="glass-pill rounded-2xl py-2 px-3 text-xs font-bold text-primary flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5 text-ch-6" />
                              Thi tính giờ ({Math.max(10, Math.ceil(deck.qs.length * 0.6))} phút)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        )}

        {/* Original Timed Mock Exam Generator (521 textbook questions) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card glass-specular p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isLaw ? 'clay-sphere-indigo' : 'clay-sphere-peach'}`}>
              <Trophy className={`w-6 h-6 ${isLaw ? 'text-[#2f45a8]' : 'text-[#9a4722]'}`} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-primary">
                Phòng thi thử tính giờ ({questions.length} câu)
              </h2>
              <p className="text-sm text-secondary">
                {isLaw
                  ? 'Trộn đề ngẫu nhiên từ toàn bộ 8 chương PLĐC, chấm điểm thang 10'
                  : 'Trộn đề ngẫu nhiên từ giáo trình Chương 5 – 6 – 7, chấm điểm thang 10'}
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-2">1. Phạm vi đề thi</label>
              <div className={`grid gap-2 ${isLaw ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
                <button
                  onClick={() => setScope('all')}
                  className={`rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-semibold cursor-pointer transition ${
                    scope === 'all' ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
                  }`}
                >
                  {isLaw ? 'Tất cả 8 ch.' : 'Tổng hợp 5-6-7'}
                </button>
                {meta.chapters.map((s) => (
                  <button
                    key={s}
                    onClick={() => setScope(s)}
                    className={`rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-semibold cursor-pointer transition ${
                      scope === s ? 'glass-btn-primary' : 'glass-pill text-secondary hover:text-primary'
                    }`}
                  >
                    Chương {s}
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

  // PRACTICE UPDATE MODE (Submit-before-reveal + ↑/↓ + Enter)
  if (phase === 'practice_update') {
    const q = examQs[idx];
    const picked = picks[q.id];
    const isSubmitted = Boolean(submittedIds[q.id]);
    const isCorrect = isSubmitted && picked === q.answerIndex;
    const submittedCount = Object.keys(submittedIds).length;

    return (
      <div className="space-y-4 pb-32 lg:pb-8">
        <div className="glass-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setPhase('setup')}
              className="glass-pill rounded-full px-3 py-1.5 text-xs font-bold text-primary flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> {isLaw ? 'Bộ đề thi mẫu' : 'Thư mục Đề thi update'}
            </button>
            <span className="text-xs sm:text-sm font-bold text-primary">{examTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-secondary">
              Đã chấm: <strong className="text-primary">{submittedCount}/{examQs.length}</strong>
            </span>
            <button
              onClick={handleSubmit}
              className="glass-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer"
            >
              Tổng kết điểm
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 glass-card glass-specular p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border chip-info text-ch-${q.chapter}`}>
                Câu {idx + 1} / {examQs.length} • Ch.{q.chapter}
              </span>
              {q.deck ? (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border chip-ok">
                  {LAW_DECK_LABELS[q.deck].short}
                </span>
              ) : q.source ? (
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SOURCE_META[q.source].chipCls}`}>
                  {SOURCE_META[q.source].label}
                </span>
              ) : null}
              <DifficultyBadge difficulty={q.difficulty} />
            </div>

            <h3 className="text-base sm:text-lg font-bold text-primary leading-relaxed mb-5">
              {q.question}
            </h3>

            <div className="space-y-2.5">
              {q.options.map((opt, oi) => {
                const isRight = q.answerIndex === oi;
                const isSel = picked === oi;
                let cls = 'glass-pill text-primary border border-transparent hover:border-[#d9a399]/60';
                let badgeCls = 'surface-pearl text-primary border border-white/60';

                if (isSubmitted) {
                  if (isRight) {
                    cls = 'chip-ok border-2 shadow-sm';
                    badgeCls = 'bg-[#2f947e] text-white border-transparent';
                  } else if (isSel && !isRight) {
                    cls = 'chip-err border-2';
                    badgeCls = 'bg-[#c94b6b] text-white border-transparent';
                  } else {
                    cls = 'bg-white/30 border border-white/25 text-secondary opacity-70';
                  }
                } else if (isSel) {
                  cls = 'option-selected text-primary';
                  badgeCls = 'option-selected-badge';
                }

                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => setPicks((prev) => ({ ...prev, [q.id]: oi }))}
                    className={`w-full text-left rounded-2xl p-3.5 sm:p-4 flex items-start gap-3 transition-all ${
                      isSubmitted ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <span className={`w-7 h-7 rounded-xl border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${badgeCls}`}>
                      {LETTERS[oi]}
                    </span>
                    <span className="text-sm sm:text-[15px] leading-relaxed flex-1 font-medium">{opt}</span>
                    {!isSubmitted && isSel && (
                      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold chip-warn border shrink-0 mt-0.5">
                        Đã chọn
                      </span>
                    )}
                    {isSubmitted && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
                    {isSubmitted && isSel && !isRight && <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {!isSubmitted ? (
                <div className="flex flex-wrap items-center gap-3 w-full">
                  <button
                    type="button"
                    disabled={picked === undefined}
                    onClick={() => setSubmittedIds((prev) => ({ ...prev, [q.id]: true }))}
                    className="glass-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-none"
                  >
                    <Send className="w-4 h-4" />
                    Xác nhận đáp án (Submit)
                    <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] opacity-85 ml-1 px-1.5 py-0.5 rounded-md bg-white/20">
                      <CornerDownLeft className="w-3 h-3" /> Enter
                    </span>
                  </button>
                  <span className="text-xs text-muted">
                    {picked === undefined
                      ? 'Dùng ↑ / ↓ hoặc nhấp chuột để chọn đáp án'
                      : `Đang chọn ${LETTERS[picked]} — nhấn Enter hoặc Submit để chấm`}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedIds((prev) => {
                        const n = { ...prev };
                        delete n[q.id];
                        return n;
                      });
                      setPicks((prev) => {
                        const n = { ...prev };
                        delete n[q.id];
                        return n;
                      });
                    }}
                    className="glass-pill rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-secondary hover:text-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Làm lại câu này
                  </button>
                  <button
                    type="button"
                    disabled={idx >= examQs.length - 1}
                    onClick={() => setIdx((i) => Math.min(examQs.length - 1, i + 1))}
                    className="glass-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer"
                  >
                    Câu tiếp theo <ChevronRight className="w-4 h-4" />
                    <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] opacity-85 px-1.5 py-0.5 rounded-md bg-white/20">
                      <CornerDownLeft className="w-3 h-3" /> Enter
                    </span>
                  </button>
                </div>
              )}
            </div>

            <AnimatePresence>
              {isSubmitted && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className={`mt-5 rounded-2xl p-4 border ${isCorrect ? 'chip-ok' : 'chip-err'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-extrabold uppercase tracking-wider">
                        {isCorrect
                          ? `Chính xác! Đáp án đúng: ${LETTERS[q.answerIndex]}`
                          : `Chưa chính xác • Đáp án đúng là ${LETTERS[q.answerIndex]}`}
                      </span>
                      <span className="text-[11px] font-bold">{q.textbookRef}</span>
                    </div>
                    <p className="text-sm text-primary leading-relaxed">{q.explanation}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="hidden sm:flex items-center justify-between mt-6 pt-4 border-t divider-soft">
              <button
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={idx === 0}
                className="glass-pill rounded-2xl px-4 py-2 text-xs font-semibold text-primary flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Trước
              </button>
              <span className="text-[11px] text-muted">
                <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">↑/↓</kbd> chọn •{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">Enter</kbd> xác nhận / tiếp •{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">←/→</kbd> đổi câu
              </span>
              <button
                onClick={() => setIdx((i) => Math.min(examQs.length - 1, i + 1))}
                disabled={idx === examQs.length - 1}
                className="glass-pill rounded-2xl px-4 py-2 text-xs font-semibold text-primary flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                Tiếp <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <aside className="lg:col-span-4 glass-card p-4">
            <h4 className="text-sm font-bold text-primary mb-3">Danh sách câu ({submittedCount}/{examQs.length})</h4>
            <div className="grid grid-cols-6 gap-1.5">
              {examQs.map((eq, i) => {
                const sub = Boolean(submittedIds[eq.id]);
                const ok = sub && picks[eq.id] === eq.answerIndex;
                let cls = 'surface-pearl border divider-soft text-secondary';
                if (sub && ok) cls = 'chip-ok border';
                else if (sub && !ok) cls = 'chip-err border';
                else if (picks[eq.id] !== undefined) cls = 'chip-warn border';
                if (i === idx) cls += ' ring-2 ring-active-q text-primary font-extrabold';
                return (
                  <button
                    key={eq.id}
                    onClick={() => setIdx(i)}
                    className={`h-9 rounded-xl text-xs font-bold cursor-pointer ${cls}`}
                    title={`Ch.${eq.chapter}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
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
        <div className="glass-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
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
            Nộp bài &amp; chấm điểm
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 glass-card glass-specular p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border border-white/20 bg-white/10 text-ch-${q.chapter}`}>
                  Câu {idx + 1} / {examQs.length}
                </span>
                {q.source && (
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${SOURCE_META[q.source].chipCls}`}>
                    {SOURCE_META[q.source].short}
                  </span>
                )}
                <DifficultyBadge difficulty={q.difficulty} />
              </div>
              <button
                onClick={() =>
                  setFlags((prev) =>
                    prev.includes(q.id) ? prev.filter((x) => x !== q.id) : [...prev, q.id]
                  )
                }
                className={`glass-pill rounded-full px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  isFlagged ? 'chip-warn border' : 'text-secondary'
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

            <div className="flex items-center justify-between mt-6 pt-4 border-t divider-soft">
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
                    {fl && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#e0936d]" />}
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
            color={rec.score10 >= 8 ? '#4ea398' : rec.score10 >= 5 ? '#c87492' : '#d06c88'}
            label={`${rec.score10.toFixed(1)}`}
            sublabel="điểm / 10"
          />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ch-6">Kết quả bài thi</span>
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
          Quay lại phòng thi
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
                <div className="flex flex-wrap items-center gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  )}
                  <span className="text-xs font-bold text-primary">
                    Câu {i + 1} (Ch.{q.chapter} • {q.section})
                  </span>
                  <DifficultyBadge difficulty={q.difficulty} />
                </div>
                {canOpenTheory(q.section) && (
                  <button
                    onClick={() => onOpenTheory(q.section)}
                    className="text-xs font-semibold text-ch-6 flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Lý thuyết
                  </button>
                )}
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
