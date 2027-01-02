import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  RotateCcw,
  X,
} from 'lucide-react';
import { LETTERS, Question, StudyState } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { SwanMascot, SwanProgressTrack } from './SwanMascot';

export function PracticeView({
  subjectData,
  state,
  reduceMotion = false,
  onSelectAnswer,
  onToggleBookmark,
  onUpdateFilter,
  onOpenTheory,
}: {
  subjectData: LoadedSubjectData;
  state: StudyState;
  reduceMotion?: boolean;
  onSelectAnswer: (q: Question, selectedIndex: number) => void;
  onToggleBookmark: (qid: string) => void;
  onUpdateFilter: (patch: Partial<StudyState['lastVisited']>) => void;
  onOpenTheory: (sectionCode: string) => void;
}) {
  const { questions, decks, chapters, id: subject } = subjectData;
  const isLaw = subject === 'pldc';
  const { chapter, mode, questionId } = state.lastVisited;

  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [showSheet, setShowSheet] = useState(false);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [retryMode, setRetryMode] = useState(false);
  const [floatTick, setFloatTick] = useState(0);

  // Horizontal touch swipe tracking
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setSelectedDeckId('all');
    setShowSheet(false);
  }, [subject]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (chapter !== 'all' && q.chapter !== chapter) return false;
      if (selectedDeckId !== 'all' && q.deckId !== selectedDeckId) return false;
      if (mode === 'review_wrong') {
        const att = state.answers[q.id];
        if (!att || att.isCorrect) return false;
      }
      if (mode === 'bookmarks' && !state.bookmarks.includes(q.id)) return false;
      return true;
    });
  }, [questions, chapter, selectedDeckId, mode, state.answers, state.bookmarks]);

  const currentIdx = useMemo(() => {
    if (filtered.length === 0) return -1;
    const found = filtered.findIndex((q) => q.id === questionId);
    return found >= 0 ? found : 0;
  }, [filtered, questionId]);

  const currentQ = currentIdx >= 0 ? filtered[currentIdx] : null;
  const attempt = currentQ ? state.answers[currentQ.id] : undefined;
  const isRevealed = Boolean(attempt) && !retryMode;
  const isBookmarked = currentQ ? state.bookmarks.includes(currentQ.id) : false;

  const doneInFilter = useMemo(
    () => filtered.filter((q) => state.answers[q.id]).length,
    [filtered, state.answers]
  );
  const progressPct = filtered.length > 0 ? (doneInFilter / filtered.length) * 100 : 0;

  useEffect(() => {
    setPendingIndex(null);
    setRetryMode(false);
  }, [currentQ?.id]);

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= filtered.length) return;
    onUpdateFilter({ questionId: filtered[idx].id });
    setShowSheet(false);
  };

  const handleCheck = () => {
    if (!currentQ || isRevealed || pendingIndex === null) return;
    setRetryMode(false);
    if (pendingIndex === currentQ.answerIndex) {
      setFloatTick((t) => t + 1);
    }
    onSelectAnswer(currentQ, pendingIndex);
  };

  const handleRetry = () => {
    setPendingIndex(null);
    setRetryMode(true);
  };

  // Horizontal touch swipe to navigate prev/next question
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
      if (dx < 0 && currentIdx < filtered.length - 1) goTo(currentIdx + 1);
      else if (dx > 0 && currentIdx > 0) goTo(currentIdx - 1);
    }
  };

  // Optional desktop keyboard shortcuts (mobile never depends on them)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!currentQ || showSheet) return;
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
            handleCheck();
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
  }, [currentQ, currentIdx, isRevealed, pendingIndex, filtered.length, showSheet, onSelectAnswer, onToggleBookmark]);

  const canOpenTheory = (q: Question) =>
    isLaw ? /^L[1-8]$/.test(q.section) : /^\d+\.\d+$/.test(q.section) && Number(q.section[0]) >= 5;

  return (
    <div className="max-w-[720px] mx-auto pt-1 pb-[136px] md:pb-12">
      {/* Compact mobile-first chapter pills + filters */}
      <div className="space-y-2.5 pb-4">
        <div
          className="flex items-center sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Chọn chương"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chapter === 'all'}
            onClick={() => onUpdateFilter({ chapter: 'all', section: 'all' })}
            className={`min-h-[40px] md:min-h-[38px] px-4 rounded-full text-[15px] font-semibold whitespace-nowrap shrink-0 border transition cursor-pointer ${
              chapter === 'all'
                ? 'bg-[var(--btn-navy-bg)] border-transparent text-[var(--btn-navy-text)] shadow-sm'
                : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary hover:border-[var(--accent)]'
            }`}
          >
            Tất cả chương
          </button>
          {chapters.map((c) => {
            const active = chapter === c;
            return (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onUpdateFilter({ chapter: c, section: 'all' })}
                className={`min-h-[40px] md:min-h-[38px] px-4 rounded-full text-[15px] font-semibold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                  active
                    ? 'bg-[var(--btn-navy-bg)] border-transparent text-[var(--btn-navy-text)] shadow-sm'
                    : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary hover:border-[var(--accent)]'
                }`}
              >
                Chương {c}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc theo bộ đề"
            value={selectedDeckId}
            onChange={(e) => setSelectedDeckId(e.target.value)}
            className="studio-input flex-1 min-w-[160px] min-h-[44px] px-3 py-2 cursor-pointer leading-normal rounded-full"
          >
            <option value="all">Tất cả bộ đề ({questions.length})</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label} ({d.count})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onUpdateFilter({ mode: mode === 'review_wrong' ? 'practice' : 'review_wrong' })}
            className={`min-h-[44px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition whitespace-nowrap ${
              mode === 'review_wrong'
                ? 'bg-[var(--err-bg)] border-[var(--err)] text-[var(--err-text)] font-semibold'
                : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
            }`}
          >
            Ôn câu sai
          </button>

          <button
            type="button"
            onClick={() => onUpdateFilter({ mode: mode === 'bookmarks' ? 'practice' : 'bookmarks' })}
            className={`min-h-[44px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition whitespace-nowrap ${
              mode === 'bookmarks'
                ? 'bg-[var(--beak-soft)] border-[var(--beak)] text-[var(--beak-text)] font-semibold'
                : 'bg-[var(--bg-paper-solid)] border-[var(--rule-strong)] text-secondary'
            }`}
          >
            Đã lưu
          </button>
        </div>
      </div>

      {/* Swimming Swan Progress + open bottom-sheet button */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <SwanProgressTrack
              percent={progressPct}
              label={`Câu ${currentIdx + 1} / ${filtered.length}`}
              reduceMotion={reduceMotion}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowSheet(true)}
            aria-label="Mở bảng số câu"
            className="min-h-[48px] min-w-[48px] px-3 rounded-[12px] bg-[var(--bg-paper-solid)] border border-[var(--rule-strong)] text-primary inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <List className="w-5 h-5" />
            <span className="hidden sm:inline text-[15px] font-medium">Bảng câu</span>
          </button>
        </div>
      )}

      {/* Empty state */}
      {!currentQ ? (
        <div className="studio-card py-12 px-5 text-center flex flex-col items-center">
          <SwanMascot mood="empty" size={88} title="Thiên nga đang nghỉ ngơi" />
          <h2 className="font-display text-2xl font-semibold text-primary mt-4">
            {mode === 'review_wrong'
              ? 'Chưa có câu sai nào'
              : mode === 'bookmarks'
              ? 'Chưa có câu đã lưu'
              : 'Không tìm thấy câu phù hợp'}
          </h2>
          <p className="text-[16px] text-secondary mt-2 max-w-sm leading-relaxed">
            {mode === 'review_wrong'
              ? 'Mặt hồ rất êm. Bạn có thể chuyển lại luyện tất cả câu hỏi.'
              : mode === 'bookmarks'
              ? 'Chạm nút Lưu câu khi làm bài để cất lại những câu khó.'
              : 'Hãy thử chọn lại chương hoặc bộ đề khác.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDeckId('all');
              onUpdateFilter({ chapter: 'all', section: 'all', deck: 'all', mode: 'practice' });
            }}
            className="mt-6 btn-terracotta px-6 text-[16px] cursor-pointer"
          >
            Xem tất cả câu hỏi
          </button>
        </div>
      ) : (
        <motion.article
          key={currentQ.id}
          initial={reduceMotion ? false : { opacity: 0.4, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="studio-card p-5 sm:p-7"
        >
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--rule)]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-secondary">
              <span className="font-semibold text-primary">Chương {currentQ.chapter}</span>
              <span aria-hidden="true" className="text-muted">·</span>
              <span>{currentQ.deckLabel || currentQ.textbookRef || 'Đề ôn'}</span>
            </div>

            <div className="flex items-center gap-2">
              {canOpenTheory(currentQ) && (
                <button
                  type="button"
                  onClick={() => onOpenTheory(currentQ.section)}
                  aria-label="Mở lý thuyết"
                  className="min-w-[44px] min-h-[44px] px-2.5 text-[15px] text-[var(--accent)] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Lý thuyết</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleBookmark(currentQ.id)}
                className={`min-h-[44px] px-3 rounded-[10px] border text-[15px] inline-flex items-center gap-1.5 cursor-pointer transition ${
                  isBookmarked
                    ? 'bg-[var(--beak-soft)] border-[var(--beak)] text-[var(--beak-text)] font-semibold'
                    : 'bg-transparent border-[var(--rule-strong)] text-secondary'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isBookmarked ? 'var(--beak)' : 'none'}
                  color={isBookmarked ? 'var(--beak)' : 'currentColor'}
                />
                <span>{isBookmarked ? 'Đã lưu' : 'Lưu câu'}</span>
              </button>
            </div>
          </div>

          {/* Question stem — 18px legible text */}
          <h2 className="text-[18px] sm:text-[19px] font-medium text-primary leading-[1.65] mt-5 mb-5">
            {currentQ.question}
          </h2>

          {/* Large >= 52px option tiles, >= 16px text */}
          <div className="space-y-3" role="radiogroup" aria-label="Các phương án trả lời">
            {currentQ.options.map((opt, oi) => {
              const isCorrect = currentQ.answerIndex === oi;
              const isPending = !isRevealed && pendingIndex === oi;
              const isSubmittedPick = isRevealed && attempt?.selectedIndex === oi;

              let tileCls = 'option-tile';
              let keyCls = 'option-key';

              if (isRevealed) {
                if (isCorrect) {
                  tileCls = 'option-tile-correct';
                  keyCls = 'option-key-correct';
                } else if (isSubmittedPick && !isCorrect) {
                  tileCls = 'option-tile-wrong';
                  keyCls = 'option-key-wrong';
                } else {
                  tileCls = 'option-tile-muted';
                }
              } else if (isPending) {
                tileCls = 'option-tile-selected';
                keyCls = 'option-key-selected';
              }

              return (
                <button
                  key={oi}
                  type="button"
                  role="radio"
                  aria-checked={isRevealed ? isSubmittedPick : isPending}
                  disabled={isRevealed}
                  onClick={() => !isRevealed && setPendingIndex(oi)}
                  className={`w-full px-4 py-3.5 text-left flex items-start gap-3.5 ${
                    isRevealed ? 'cursor-default' : 'cursor-pointer'
                  } ${tileCls}`}
                >
                  <span
                    className={`w-8 h-8 rounded-[9px] border text-[15px] font-semibold flex items-center justify-center shrink-0 mt-0.5 ${keyCls}`}
                  >
                    {LETTERS[oi]}
                  </span>
                  <span className="text-[16px] leading-[1.58] flex-1">{opt}</span>

                  {isRevealed && isCorrect && (
                    <span
                      className="inline-flex items-center gap-1 text-[15px] font-semibold shrink-0 mt-1"
                      style={{ color: 'var(--ok-text)' }}
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                      <span className="hidden sm:inline">Đúng</span>
                    </span>
                  )}
                  {isRevealed && isSubmittedPick && !isCorrect && (
                    <span
                      className="inline-flex items-center gap-1 text-[15px] font-semibold shrink-0 mt-1"
                      style={{ color: 'var(--err-text)' }}
                    >
                      <X className="w-5 h-5 stroke-[2.5]" />
                      <span className="hidden sm:inline">Sai</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback + verbatim existing explanation + Swan reaction (never covers question!) */}
          {isRevealed && attempt && (
            <div
              role="status"
              className={`relative mt-5 p-4 sm:p-5 rounded-[16px] border flex items-start gap-3.5 ${
                attempt.isCorrect
                  ? 'bg-[var(--ok-bg)] border-[var(--ok-border)]'
                  : 'bg-[var(--err-bg)] border-[var(--err-border)]'
              }`}
            >
              {/* Floating +10 điểm celebration particle on right answer! */}
              {attempt.isCorrect && floatTick > 0 && !reduceMotion && (
                <motion.span
                  key={floatTick}
                  initial={{ opacity: 0, y: 8, scale: 0.8 }}
                  animate={{ opacity: [0, 1, 1, 0], y: -36, scale: [0.8, 1.12, 1] }}
                  transition={{ duration: 1.05, ease: 'easeOut' }}
                  className="pointer-events-none absolute -top-3 right-4 px-3 py-1 rounded-full bg-[var(--beak)] text-[#232A4D] font-bold text-[14px] shadow-md"
                >
                  +10 điểm
                </motion.span>
              )}
              <div className="shrink-0">
                <SwanMascot
                  mood={attempt.isCorrect ? 'happy' : 'encourage'}
                  size={52}
                  title={attempt.isCorrect ? 'Thiên nga vỗ cánh' : 'Thiên nga nghiêng đầu động viên'}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div
                  className="text-[16px] font-semibold flex items-center gap-1.5"
                  style={{ color: attempt.isCorrect ? 'var(--ok-text)' : 'var(--err-text)' }}
                >
                  <span>{attempt.isCorrect ? '✓' : '✕'}</span>
                  <span>
                    {attempt.isCorrect
                      ? `Chính xác — đáp án ${LETTERS[currentQ.answerIndex]}.`
                      : `Chưa đúng — đáp án là ${LETTERS[currentQ.answerIndex]}.`}
                  </span>
                </div>
                {currentQ.explanation && (
                  <p className="text-[16px] text-primary leading-[1.6]">{currentQ.explanation}</p>
                )}
                {currentQ.textbookRef && (
                  <p className="text-sm text-muted">{currentQ.textbookRef}</p>
                )}
              </div>
            </div>
          )}

          {/* Desktop action row (mobile uses fixed thumb bar at bottom) */}
          <div className="hidden md:flex items-center justify-between gap-3 mt-6 pt-5 border-t border-[var(--rule)]">
            <div className="flex items-center gap-2.5">
              {!isRevealed ? (
                <button
                  type="button"
                  onClick={handleCheck}
                  disabled={pendingIndex === null}
                  className="btn-terracotta px-8 text-[16px] cursor-pointer"
                >
                  Kiểm tra
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => goTo(currentIdx + 1)}
                    disabled={currentIdx >= filtered.length - 1}
                    className="btn-terracotta px-7 text-[16px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Câu tiếp
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="btn-cream px-5 text-[16px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Làm lại
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goTo(currentIdx - 1)}
                disabled={currentIdx <= 0}
                className="btn-cream px-4 text-[16px] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Trước
              </button>
              {!isRevealed && (
                <button
                  type="button"
                  onClick={() => goTo(currentIdx + 1)}
                  disabled={currentIdx >= filtered.length - 1}
                  className="btn-cream px-4 text-[16px] inline-flex items-center gap-1 cursor-pointer"
                >
                  Sau
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <p className="md:hidden text-center text-sm text-muted mt-4">
            Vuốt trái / phải để chuyển câu
          </p>
        </motion.article>
      )}

      {/* Mobile Fixed Bottom Thumb Action Bar (safe-area aware, hides bottom nav during practice!) */}
      {currentQ && (
        <div
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-paper-solid)] border-t border-[var(--rule-strong)] px-3 pt-2.5 pb-safe"
          style={{ boxShadow: '0 -6px 20px rgba(84, 58, 44, 0.08)' }}
        >
          <div className="flex items-center gap-2 max-w-[720px] mx-auto">
            <button
              type="button"
              onClick={() => goTo(currentIdx - 1)}
              disabled={currentIdx <= 0}
              aria-label="Câu trước"
              className="btn-cream min-w-[48px] px-3 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {!isRevealed ? (
              <button
                type="button"
                onClick={handleCheck}
                disabled={pendingIndex === null}
                className="btn-terracotta flex-1 text-[16px] px-4 cursor-pointer"
              >
                Kiểm tra
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleRetry}
                  aria-label="Làm lại câu này"
                  className="btn-cream min-w-[48px] px-3 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(currentIdx + 1)}
                  disabled={currentIdx >= filtered.length - 1}
                  className="btn-terracotta flex-1 text-[16px] px-4 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Câu tiếp
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {!isRevealed && (
              <button
                type="button"
                onClick={() => goTo(currentIdx + 1)}
                disabled={currentIdx >= filtered.length - 1}
                aria-label="Bỏ qua sang câu tiếp"
                className="btn-cream min-w-[48px] px-3 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Sheet Question Number Grid */}
      <AnimatePresence>
        {showSheet && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-[#1F1916]/40"
              onClick={() => setShowSheet(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-w-[720px] max-h-[75vh] bg-[var(--bg-paper-solid)] rounded-t-[24px] border-t border-[var(--rule)] p-5 pb-safe flex flex-col"
            >
              <div className="w-10 h-1 rounded-full bg-[var(--rule-strong)] mx-auto mb-3 shrink-0" />
              <div className="flex items-center justify-between mb-3 shrink-0">
                <h3 className="font-display text-xl font-semibold text-primary">
                  Bảng số câu ({filtered.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSheet(false)}
                  aria-label="Đóng bảng số câu"
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center text-secondary cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted mb-3 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-full bg-[var(--ok)]" /> Đúng
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-full bg-[var(--err)]" /> Sai
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-full bg-[var(--beak)]" /> Đã lưu
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 overflow-y-auto pr-1 pb-2">
                {filtered.map((q, idx) => {
                  const att = state.answers[q.id];
                  const bm = state.bookmarks.includes(q.id);
                  const isCur = idx === currentIdx;
                  let tileCls = 'bg-[var(--bg-subtle)] border-[var(--rule)] text-primary';
                  if (att?.isCorrect) tileCls = 'bg-[var(--ok-bg)] border-[var(--ok-border)] text-[var(--ok-text)]';
                  else if (att && !att.isCorrect) tileCls = 'bg-[var(--err-bg)] border-[var(--err-border)] text-[var(--err-text)]';
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goTo(idx)}
                      className={`relative min-h-[48px] rounded-[10px] border text-[16px] font-medium tabular-nums cursor-pointer ${tileCls} ${
                        isCur ? 'ring-2 ring-[var(--accent)] font-bold' : ''
                      }`}
                    >
                      {idx + 1}
                      {bm && (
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
    </div>
  );
}
