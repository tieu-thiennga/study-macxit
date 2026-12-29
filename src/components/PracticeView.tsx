import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
  CheckCircle2,
  XCircle,
  Grid,
  Filter,
  RotateCcw,
  Send,
  CornerDownLeft,
} from 'lucide-react';
import {
  DIFFICULTIES,
  Difficulty,
  LAW_DECK_LABELS,
  LETTERS,
  LawDeck,
  Question,
  SUBJECTS,
  StudyState,
  SubjectId,
} from '../types';
import { DifficultyBadge } from './GlassUI';

export function PracticeView({
  subject,
  questions,
  state,
  onSelectAnswer,
  onToggleBookmark,
  onUpdateFilter,
  onOpenTheory,
}: {
  subject: SubjectId;
  questions: Question[];
  state: StudyState;
  onSelectAnswer: (q: Question, selectedIndex: number) => void;
  onToggleBookmark: (qid: string) => void;
  onUpdateFilter: (patch: Partial<StudyState['lastVisited']>) => void;
  onOpenTheory: (sectionCode: string) => void;
}) {
  const meta = SUBJECTS[subject];
  const isLaw = subject === 'pldc';
  const { chapter, section, difficulty, mode, questionId, deck = 'all' } = state.lastVisited;
  const [search, setSearch] = useState('');
  const [showMobileGrid, setShowMobileGrid] = useState(false);

  // Local pending selection (NOT revealed until Submit!)
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  // Allow user to click "Làm lại câu này" on an already-answered question
  const [retryMode, setRetryMode] = useState(false);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (chapter !== 'all' && q.chapter !== chapter) return false;
      if (section !== 'all' && q.section !== section) return false;
      if (isLaw && deck !== 'all' && q.deck !== deck) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      if (mode === 'review_wrong') {
        const att = state.answers[q.id];
        if (!att || att.isCorrect) return false;
      }
      if (mode === 'bookmarks' && !state.bookmarks.includes(q.id)) return false;
      if (kw) {
        const hay = `${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [questions, chapter, section, isLaw, deck, difficulty, mode, search, state.answers, state.bookmarks]);

  const currentIdx = useMemo(() => {
    if (filtered.length === 0) return -1;
    const found = filtered.findIndex((q) => q.id === questionId);
    return found >= 0 ? found : 0;
  }, [filtered, questionId]);

  const currentQ = currentIdx >= 0 ? filtered[currentIdx] : null;
  const attempt = currentQ ? state.answers[currentQ.id] : undefined;
  const isRevealed = Boolean(attempt) && !retryMode;
  const isBookmarked = currentQ ? state.bookmarks.includes(currentQ.id) : false;

  // Reset pending choice whenever navigating to a different question
  useEffect(() => {
    setPendingIndex(null);
    setRetryMode(false);
  }, [currentQ?.id]);

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= filtered.length) return;
    onUpdateFilter({ questionId: filtered[idx].id });
    setShowMobileGrid(false);
  };

  const handleSubmit = () => {
    if (!currentQ || isRevealed || pendingIndex === null) return;
    setRetryMode(false);
    onSelectAnswer(currentQ, pendingIndex);
  };

  const handleRetry = () => {
    setPendingIndex(null);
    setRetryMode(true);
  };

  const handlePickOption = (oi: number) => {
    if (isRevealed) return; // Require clicking "Làm lại" to change a submitted answer
    setPendingIndex(oi);
  };

  // Full keyboard control:
  // ↑ / ↓: cycle options A-D (before submit)
  // Enter: submit selected option OR go to next question (after submit)
  // ← / →: previous / next question
  // 1-4: select option directly
  // B: toggle bookmark
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!currentQ) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();

      const maxOpts = currentQ.options.length;
      if (k === 'arrowdown') {
        e.preventDefault();
        if (!isRevealed) {
          (document.activeElement as HTMLElement | null)?.blur();
          setPendingIndex((prev) => (prev === null ? 0 : (prev + 1) % maxOpts));
        }
      } else if (k === 'arrowup') {
        e.preventDefault();
        if (!isRevealed) {
          (document.activeElement as HTMLElement | null)?.blur();
          setPendingIndex((prev) => (prev === null ? maxOpts - 1 : (prev + maxOpts - 1) % maxOpts));
        }
      } else if (k === 'enter') {
        e.preventDefault();
        if (!isRevealed) {
          if (pendingIndex !== null) {
            setRetryMode(false);
            onSelectAnswer(currentQ, pendingIndex);
          }
        } else if (currentIdx < filtered.length - 1) {
          goTo(currentIdx + 1);
        }
      } else if (k === 'arrowright') {
        e.preventDefault();
        goTo(currentIdx + 1);
      } else if (k === 'arrowleft') {
        e.preventDefault();
        goTo(currentIdx - 1);
      } else if (k === 'b') {
        e.preventDefault();
        onToggleBookmark(currentQ.id);
      } else if (/^[1-4]$/.test(k) && !isRevealed) {
        const num = Number(k) - 1;
        if (num < maxOpts) {
          e.preventDefault();
          setPendingIndex(num);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentQ, currentIdx, isRevealed, pendingIndex, filtered.length]);

  const availableSections = useMemo(() => {
    if (chapter === 'all' || isLaw) return [];
    return meta.chapterInfo[chapter]?.sections || [];
  }, [chapter, isLaw, meta]);

  return (
    <div className="space-y-4 pb-36 lg:pb-8">
      {/* Filter Bar */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary mr-1">
            <Filter className="w-3.5 h-3.5 text-ch-6" />
            Bộ lọc:
          </span>

          <button
            onClick={() => onUpdateFilter({ chapter: 'all', section: 'all' })}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              chapter === 'all'
                ? 'glass-btn-primary'
                : 'glass-pill text-secondary hover:text-primary'
            }`}
          >
            Tất cả chương
          </button>
          {meta.chapters.map((ch) => (
            <button
              key={ch}
              onClick={() => onUpdateFilter({ chapter: ch, section: 'all' })}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                chapter === ch
                  ? 'glass-btn-primary'
                  : 'glass-pill text-secondary hover:text-primary'
              }`}
            >
              {isLaw ? `Ch.${ch}` : `Chương ${ch}`}
            </button>
          ))}

          {isLaw && (
            <select
              value={deck}
              onChange={(e) => onUpdateFilter({ deck: e.target.value as LawDeck | 'all' })}
              className="glass-input rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <option value="all" className="text-slate-900">Tất cả bộ đề</option>
              {(['dm1', 'dm2', 's40', 'bank'] as LawDeck[]).map((dk) => (
                <option key={dk} value={dk} className="text-slate-900">
                  {LAW_DECK_LABELS[dk].short}
                </option>
              ))}
            </select>
          )}

          {availableSections.length > 0 && (
            <select
              value={section}
              onChange={(e) => onUpdateFilter({ section: e.target.value })}
              className="glass-input rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <option value="all" className="text-slate-900">Tất cả mục</option>
              {availableSections.map((s) => (
                <option key={s.code} value={s.code} className="text-slate-900">
                  {s.label}
                </option>
              ))}
            </select>
          )}

          <select
            value={difficulty}
            onChange={(e) => onUpdateFilter({ difficulty: e.target.value as Difficulty | 'all' })}
            className="glass-input rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <option value="all" className="text-slate-900">Mọi độ khó</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d} className="text-slate-900">{d}</option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5 ml-auto">
            {([
              ['practice', 'Tất cả'],
              ['review_wrong', 'Câu sai'],
              ['bookmarks', 'Đã lưu'],
            ] as const).map(([m, label]) => (
              <button
                key={m}
                onClick={() => onUpdateFilter({ mode: m })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  mode === m
                    ? 'chip-warn border'
                    : 'glass-pill text-secondary hover:text-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isLaw
                  ? 'Tìm kiếm từ khóa (VD: pháp nhân, đại xá, thừa kế, Quốc hội, hành chính...)'
                  : 'Tìm kiếm từ khóa (VD: bài đơn ca ai điếu, 54 dân tộc, 31,4%...)'
              }
              className="glass-input w-full rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm"
            />
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2 text-xs text-secondary px-1">
            <span>
              Hiển thị <strong className="text-primary">{filtered.length}</strong> câu
            </span>
            {(chapter !== 'all' || section !== 'all' || deck !== 'all' || difficulty !== 'all' || mode !== 'practice' || search) && (
              <button
                onClick={() => {
                  setSearch('');
                  onUpdateFilter({ chapter: 'all', section: 'all', deck: 'all', difficulty: 'all', mode: 'practice' });
                }}
                className="text-ch-6 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Đặt lại
              </button>
            )}
            <button
              onClick={() => setShowMobileGrid(true)}
              className="lg:hidden glass-pill rounded-full px-3 py-1.5 font-semibold text-primary flex items-center gap-1.5 cursor-pointer"
            >
              <Grid className="w-3.5 h-3.5 text-ch-6" />
              Danh sách
            </button>
          </div>
        </div>
      </div>

      {!currentQ ? (
        <div className="glass-card p-10 text-center">
          <p className="text-base font-bold text-primary">Không có câu hỏi nào khớp bộ lọc</p>
          <p className="text-sm text-secondary mt-1.5">
            {mode === 'review_wrong'
              ? 'Tuyệt vời! Bạn chưa có câu sai nào trong phạm vi này.'
              : mode === 'bookmarks'
              ? 'Bạn chưa đánh dấu câu hỏi nào. Nhấn biểu tượng Bookmark khi làm bài để lưu lại.'
              : 'Hãy thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Workspace */}
          <div className="lg:col-span-8 space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQ.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="glass-card glass-specular p-5 sm:p-7"
              >
                {/* Meta header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full border chip-info text-ch-${currentQ.chapter}`}
                    >
                      Ch.{currentQ.chapter} • Câu {currentQ.number}
                    </span>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full glass-pill text-secondary">
                      {isLaw && currentQ.deck
                        ? LAW_DECK_LABELS[currentQ.deck].short
                        : `Mục ${currentQ.section}`}
                    </span>
                    <DifficultyBadge difficulty={currentQ.difficulty} />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenTheory(currentQ.section)}
                      className="glass-pill rounded-full px-3 py-1.5 text-xs font-semibold text-ch-6 flex items-center gap-1.5 cursor-pointer"
                      title="Xem lý thuyết giáo trình"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Lý thuyết</span>
                    </button>
                    <button
                      onClick={() => onToggleBookmark(currentQ.id)}
                      className={`glass-pill rounded-full p-2 cursor-pointer ${
                        isBookmarked ? 'chip-warn border' : 'text-secondary'
                      }`}
                      title="Đánh dấu câu hỏi (Phím B)"
                    >
                      {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Stem */}
                <h3 className="text-base sm:text-lg font-bold text-primary leading-relaxed mb-5">
                  {currentQ.question}
                </h3>

                {/* Options */}
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, oi) => {
                    const isCorrect = currentQ.answerIndex === oi;
                    const isPending = !isRevealed && pendingIndex === oi;
                    const isSubmittedPick = isRevealed && attempt?.selectedIndex === oi;

                    let cls = 'glass-pill text-primary border border-transparent hover:border-[#d9a399]/60';
                    let badgeCls = 'surface-pearl text-primary border border-white/60';

                    if (isRevealed) {
                      if (isCorrect) {
                        cls = 'chip-ok border-2 shadow-sm';
                        badgeCls = 'bg-[#2f947e] text-white border-transparent';
                      } else if (isSubmittedPick && !isCorrect) {
                        cls = 'chip-err border-2';
                        badgeCls = 'bg-[#c94b6b] text-white border-transparent';
                      } else {
                        cls = 'bg-white/30 border border-white/25 text-secondary opacity-70';
                      }
                    } else if (isPending) {
                      cls = 'option-selected text-primary';
                      badgeCls = 'option-selected-badge';
                    }

                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => handlePickOption(oi)}
                        disabled={isRevealed}
                        className={`w-full text-left rounded-2xl p-3.5 sm:p-4 flex items-start gap-3 transition-all ${
                          isRevealed ? 'cursor-default' : 'cursor-pointer'
                        } ${cls}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-xl border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${badgeCls}`}
                        >
                          {LETTERS[oi]}
                        </span>
                        <span className="text-sm sm:text-[15px] leading-relaxed flex-1 font-medium">
                          {opt}
                        </span>
                        {!isRevealed && isPending && (
                          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold chip-warn border shrink-0 mt-0.5">
                            Đã chọn
                          </span>
                        )}
                        {isRevealed && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        )}
                        {isRevealed && isSubmittedPick && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Primary Action Row: Submit (before reveal) OR Retry + Next (after reveal) */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  {!isRevealed ? (
                    <div className="flex flex-wrap items-center gap-3 w-full">
                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={pendingIndex === null}
                        className="glass-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-none"
                      >
                        <Send className="w-4 h-4" />
                        Xác nhận đáp án (Submit)
                        <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] opacity-85 ml-1 px-1.5 py-0.5 rounded-md bg-white/20">
                          <CornerDownLeft className="w-3 h-3" /> Enter
                        </span>
                      </button>
                      <span className="text-xs text-muted">
                        {pendingIndex === null
                          ? 'Dùng ↑ / ↓ hoặc nhấp chuột để chọn 1 phương án'
                          : `Đang chọn ${LETTERS[pendingIndex]} — nhấn Enter hoặc Submit để chấm`}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5 w-full justify-between">
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="glass-pill rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-secondary hover:text-primary flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Làm lại câu này
                      </button>

                      <button
                        type="button"
                        onClick={() => goTo(currentIdx + 1)}
                        disabled={currentIdx >= filtered.length - 1}
                        className="glass-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer"
                      >
                        Câu tiếp theo
                        <ChevronRight className="w-4 h-4" />
                        <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] opacity-85 px-1.5 py-0.5 rounded-md bg-white/20">
                          <CornerDownLeft className="w-3 h-3" /> Enter
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Explanation (only shown AFTER Submit!) */}
                <AnimatePresence>
                  {isRevealed && attempt && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`mt-5 rounded-2xl p-4 border ${
                          attempt.isCorrect ? 'chip-ok' : 'chip-err'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-extrabold uppercase tracking-wider">
                            {attempt.isCorrect
                              ? `Chính xác! Đáp án đúng: ${LETTERS[currentQ.answerIndex]}`
                              : `Chưa chính xác • Đáp án đúng là ${LETTERS[currentQ.answerIndex]}`}
                          </span>
                          <span className="text-[11px] font-bold opacity-90">
                            {currentQ.textbookRef}
                          </span>
                        </div>
                        <p className="text-sm text-primary leading-relaxed">
                          {currentQ.explanation}
                        </p>
                        <button
                          onClick={() => onOpenTheory(currentQ.section)}
                          className="mt-2.5 text-xs font-bold text-ch-6 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Mở thẻ lý thuyết {isLaw ? `Chương ${currentQ.chapter}` : `Mục ${currentQ.section}`}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Navigation row (desktop) */}
                <div className="hidden sm:flex items-center justify-between gap-3 mt-6 pt-4 border-t divider-soft">
                  <button
                    onClick={() => goTo(currentIdx - 1)}
                    disabled={currentIdx <= 0}
                    className="glass-pill rounded-2xl px-4 py-2 text-xs font-semibold text-primary flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Câu trước
                  </button>
                  <div className="text-[11px] text-muted text-center">
                    <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">↑/↓</kbd> chọn đáp án •{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">Enter</kbd> xác nhận / tiếp •{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">←/→</kbd> đổi câu •{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-white/40 border divider-soft font-semibold text-primary">B</kbd> lưu
                  </div>
                  <button
                    onClick={() => goTo(currentIdx + 1)}
                    disabled={currentIdx >= filtered.length - 1}
                    className="glass-pill rounded-2xl px-4 py-2 text-xs font-semibold text-primary flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    Câu tiếp <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Question Grid Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 glass-card p-4 sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-primary flex items-center gap-1.5">
                <Grid className="w-4 h-4 text-ch-6" />
                Bảng câu hỏi ({filtered.length})
              </h4>
              <div className="flex items-center gap-2 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#4ea390]" />Đúng</span>
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#d86c88]" />Sai</span>
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#e0936d]" />Lưu</span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {filtered.map((q, idx) => {
                const att = state.answers[q.id];
                const bm = state.bookmarks.includes(q.id);
                const isCur = idx === currentIdx;
                let cls = 'surface-pearl border divider-soft text-secondary hover:opacity-90';
                if (att?.isCorrect) cls = 'chip-ok border';
                else if (att && !att.isCorrect) cls = 'chip-err border';
                if (isCur) cls += ' ring-2 ring-active-q text-primary font-extrabold';
                return (
                  <button
                    key={q.id}
                    onClick={() => goTo(idx)}
                    className={`relative h-9 rounded-xl text-xs font-semibold transition cursor-pointer ${cls}`}
                    title={
                      isLaw && q.deck
                        ? `${LAW_DECK_LABELS[q.deck].short} • Câu ${q.number} (Ch.${q.chapter} • ${q.difficulty})`
                        : `Ch.${q.chapter} Câu ${q.number} (${q.difficulty})`
                    }
                  >
                    {isLaw && deck === 'all' ? idx + 1 : q.number}
                    {bm && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#e0936d]" />}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Mobile sticky bottom navigation bar */}
          <div className="sm:hidden fixed bottom-[76px] left-3 right-3 z-30 glass-nav-mobile rounded-2xl p-2 flex items-center justify-between gap-2">
            <button
              onClick={() => goTo(currentIdx - 1)}
              disabled={currentIdx <= 0}
              className="glass-pill rounded-xl px-3 py-2 text-xs font-bold text-primary flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Trước
            </button>
            <button
              onClick={() => setShowMobileGrid(true)}
              className="text-xs font-bold text-primary px-3 py-1.5 rounded-xl surface-lilac"
            >
              {currentIdx + 1} / {filtered.length}
            </button>
            {!isRevealed && pendingIndex !== null ? (
              <button
                onClick={handleSubmit}
                className="glass-btn-primary rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Submit
              </button>
            ) : (
              <button
                onClick={() => goTo(currentIdx + 1)}
                disabled={currentIdx >= filtered.length - 1}
                className="glass-btn-primary rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-1 disabled:opacity-40"
              >
                Tiếp <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Grid Modal */}
      <AnimatePresence>
        {showMobileGrid && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-[#2d2440]/35 backdrop-blur-sm" onClick={() => setShowMobileGrid(false)} />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-h-[75vh] glass-card-strong rounded-b-none rounded-t-[28px] p-5 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-primary">Chọn nhanh câu hỏi ({filtered.length})</h4>
                <button
                  onClick={() => setShowMobileGrid(false)}
                  className="glass-pill rounded-full px-3 py-1 text-xs font-semibold text-secondary"
                >
                  Đóng
                </button>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {filtered.map((q, idx) => {
                  const att = state.answers[q.id];
                  const isCur = idx === currentIdx;
                  let cls = 'surface-pearl border divider-soft text-secondary';
                  if (att?.isCorrect) cls = 'chip-ok border';
                  else if (att && !att.isCorrect) cls = 'chip-err border';
                  if (isCur) cls += ' ring-2 ring-active-q text-primary font-extrabold';
                  return (
                    <button
                      key={q.id}
                      onClick={() => goTo(idx)}
                      className={`h-10 rounded-xl text-xs font-bold ${cls}`}
                    >
                      {isLaw && deck === 'all' ? idx + 1 : q.number}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
