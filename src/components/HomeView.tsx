import React from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Trophy,
  RotateCcw,
  Bookmark,
  BookOpen,
  Flame,
  Target,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Scale,
} from 'lucide-react';
import { ChapterNumber, Question, SUBJECTS, StudyState, SubjectId } from '../types';
import { ProgressRing } from './GlassUI';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'Chào buổi sáng';
  if (h >= 11 && h < 14) return 'Chào buổi trưa';
  if (h >= 14 && h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function HomeView({
  subject,
  questions,
  state,
  userName,
  onBackHub,
  onOpenChapter,
  onResume,
  onGoExam,
  onGoWrong,
  onGoBookmarks,
  onGoTheory,
}: {
  subject: SubjectId;
  questions: Question[];
  state: StudyState;
  userName: string | null;
  onBackHub: () => void;
  onOpenChapter: (ch: ChapterNumber) => void;
  onResume: () => void;
  onGoExam: () => void;
  onGoWrong: () => void;
  onGoBookmarks: () => void;
  onGoTheory: () => void;
}) {
  const meta = SUBJECTS[subject];
  const isLaw = subject === 'pldc';
  const total = questions.length;
  const answered = questions.filter((q) => state.answers[q.id]).length;
  const correct = questions.filter((q) => state.answers[q.id]?.isCorrect).length;
  const wrongCount = answered - correct;
  const pct = total > 0 ? (answered / total) * 100 : 0;
  const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const bestScore = state.examHistory.reduce((mx, e) => Math.max(mx, e.score10), 0);

  const theoryCount = meta.chapters.reduce((s, c) => s + meta.chapterInfo[c].sections.length, 0);

  const sphereFor = (chNum: number) => {
    if (isLaw) {
      if (chNum % 3 === 1) return 'clay-sphere-indigo';
      if (chNum % 3 === 2) return 'clay-sphere-lilac';
      return 'clay-sphere-mint';
    }
    if (chNum === 5) return 'clay-sphere-peach';
    if (chNum === 6) return 'clay-sphere-lilac';
    return 'clay-sphere-mint';
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Back to Hub pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <button
          onClick={onBackHub}
          className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-bold text-secondary hover:text-primary inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Về trang chủ 2 môn
        </button>
        <span className={`text-xs font-bold px-3 py-1 rounded-full border whitespace-nowrap ${isLaw ? 'chip-info' : 'chip-warn'}`}>
          <span className="sm:hidden">{meta.shortName} • {meta.chapters.length} chương</span>
          <span className="hidden sm:inline">{meta.shortName} • {meta.subtitle}</span>
        </span>
      </div>

      {/* Hero Bento Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42 }}
        className="glass-card glass-specular p-6 md:p-8 overflow-hidden relative"
      >
        <div
          className={`hidden md:block absolute -right-6 -top-8 w-28 h-28 opacity-55 pointer-events-none ${
            isLaw ? 'clay-sphere-indigo' : 'clay-sphere-peach'
          }`}
        />
        <div
          className={`hidden md:block absolute right-24 -bottom-10 w-24 h-24 opacity-50 pointer-events-none ${
            isLaw ? 'clay-sphere-mint' : 'clay-sphere-lilac'
          }`}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className={`inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold ${isLaw ? 'chip-info' : 'chip-warn'}`}>
              {isLaw ? <Scale className="w-3.5 h-3.5 shrink-0" /> : <Sparkles className="w-3.5 h-3.5 shrink-0" />}
              <span>{meta.name} • {meta.subtitle}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary leading-[1.18] tracking-tight">
              {getTimeGreeting()}, sẵn sàng ôn{' '}
              <span
                className={`bg-clip-text text-transparent bg-gradient-to-r ${
                  isLaw
                    ? 'from-[#415ac2] via-[#5b63c8] to-[#23786d]'
                    : 'from-[#d4765b] via-[#be6a8e] to-[#7f5fb8]'
                }`}
              >
                {meta.shortName}
              </span>{' '}
              cùng Tiểu Thiên Nga
            </h1>

            <p className="text-sm sm:text-base text-secondary max-w-2xl leading-relaxed">
              {userName ? `Xin chào ${userName}! ` : ''}
              Ôn tập <strong>{total} câu trắc nghiệm</strong> theo kiểu chọn đáp án → bấm <strong>Submit</strong> (hoặc phím <strong>Enter</strong>) mới hiện đúng/sai &amp; giải thích chi tiết. Hỗ trợ phím <strong>↑ / ↓</strong> chọn nhanh đáp án.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={onResume}
                className="glass-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {answered > 0 ? 'Tiếp tục làm bài' : 'Bắt đầu ôn tập ngay'}
              </button>
              <button
                onClick={onGoExam}
                className="glass-pill rounded-2xl px-5 py-3 text-sm font-bold text-primary flex items-center gap-2 cursor-pointer"
              >
                <Trophy className={`w-4 h-4 ${isLaw ? 'text-ch-1' : 'text-ch-5'}`} />
                {isLaw ? 'Bộ đề thi mẫu' : 'Thi thử tính giờ'}
                <span className={`ml-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${isLaw ? 'chip-ok' : 'chip-warn'}`}>
                  {meta.extraTag}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center surface-pearl rounded-3xl p-5 gap-3 border divider-soft shadow-sm">
            <ProgressRing
              percent={pct}
              size={118}
              stroke={10}
              color={isLaw ? '#4d67d6' : '#c86d91'}
              label={`${answered}/${total}`}
              sublabel={`${Math.round(pct)}%`}
            />
            <div className="grid grid-cols-3 gap-2 w-full text-center pt-1">
              <div>
                <div className={`text-base font-extrabold flex items-center justify-center gap-1 ${isLaw ? 'text-ch-3' : 'text-ch-7'}`}>
                  <Target className="w-3.5 h-3.5" />
                  {acc}%
                </div>
                <div className="text-[10px] text-muted">Độ đúng</div>
              </div>
              <div>
                <div className={`text-base font-extrabold flex items-center justify-center gap-1 ${isLaw ? 'text-ch-1' : 'text-ch-5'}`}>
                  <Flame className="w-3.5 h-3.5" />
                  {state.streak.count}
                </div>
                <div className="text-[10px] text-muted">Chuỗi ngày</div>
              </div>
              <div>
                <div className={`text-base font-extrabold flex items-center justify-center gap-1 ${isLaw ? 'text-ch-2' : 'text-ch-6'}`}>
                  <Trophy className="w-3.5 h-3.5" />
                  {bestScore > 0 ? bestScore.toFixed(1) : '--'}
                </div>
                <div className="text-[10px] text-muted">Cao nhất</div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Quick Action Pastel Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          onClick={onGoWrong}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-2xl chip-err border flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Ôn câu sai</div>
            <div className="text-xs text-muted">{wrongCount} câu cần xem</div>
          </div>
        </button>

        <button
          onClick={onGoBookmarks}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-2xl chip-warn border flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Đã đánh dấu</div>
            <div className="text-xs text-muted">{state.bookmarks.length} câu đã lưu</div>
          </div>
        </button>

        <button
          onClick={onGoTheory}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-2xl chip-info border flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Tóm tắt lý thuyết</div>
            <div className="text-xs text-muted">{theoryCount} mục trọng tâm</div>
          </div>
        </button>

        <button
          onClick={onGoExam}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-2xl chip-ok border flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Lượt thi thử</div>
            <div className="text-xs text-muted">{state.examHistory.length} đề đã làm</div>
          </div>
        </button>
      </div>

      {/* Chapter Bento Cards */}
      <div>
        <h2 className="text-lg font-extrabold text-primary mb-3 px-1">
          Chọn chương để bắt đầu ôn tập ({meta.chapters.length} chương)
        </h2>
        <div
          className={`grid grid-cols-1 gap-4 ${
            isLaw ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
          }`}
        >
          {meta.chapters.map((chNum, i) => {
            const info = meta.chapterInfo[chNum];
            const chQs = questions.filter((q) => q.chapter === chNum);
            const chDone = chQs.filter((q) => state.answers[q.id]).length;
            const chCorrect = chQs.filter((q) => state.answers[q.id]?.isCorrect).length;
            const chPct = chQs.length > 0 ? (chDone / chQs.length) * 100 : 0;

            return (
              <motion.button
                key={chNum}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.04 * i, duration: 0.36 }}
                onClick={() => onOpenChapter(chNum)}
                className={`group glass-card glass-specular p-5 text-left flex flex-col justify-between overflow-hidden ${info.gradient} hover:scale-[1.02] transition-all cursor-pointer`}
              >
                <div className={`absolute -right-5 -bottom-6 w-18 h-18 opacity-40 pointer-events-none ${sphereFor(chNum)}`} />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-2.5 mb-2.5">
                    <div className="min-w-0">
                      <span
                        className={`inline-block text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full surface-pearl border divider-soft text-ch-${chNum}`}
                      >
                        {info.short}
                      </span>
                      <h3 className="text-sm sm:text-[15px] font-extrabold text-primary mt-2 leading-snug">
                        {info.title}
                      </h3>
                    </div>
                    <ProgressRing
                      percent={chPct}
                      size={50}
                      stroke={5}
                      color={info.accent}
                      label={`${Math.round(chPct)}%`}
                    />
                  </div>

                  {!isLaw ? (
                    <div className="space-y-1 mt-2">
                      {info.sections.map((s) => (
                        <div key={s.code} className="text-xs text-secondary truncate">
                          • {s.label}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-secondary mt-1 line-clamp-2 leading-relaxed">
                      {info.sections[0]?.label || info.pages}
                    </p>
                  )}
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t divider-soft flex items-center justify-between text-xs gap-2">
                  <span className="text-secondary font-medium truncate">
                    <strong className="text-primary">{chDone}/{chQs.length}</strong> • Đúng{' '}
                    <strong className={`text-ch-${chNum}`}>{chCorrect}</strong>
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 font-bold group-hover:translate-x-0.5 transition-transform shrink-0 text-ch-${chNum}`}
                  >
                    Học <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
