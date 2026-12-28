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
  Sparkles,
} from 'lucide-react';
import { CHAPTER_INFO, ChapterNumber, Question, StudyState } from '../types';
import { ProgressRing } from './GlassUI';

export function HomeView({
  questions,
  state,
  userName,
  onOpenChapter,
  onResume,
  onGoExam,
  onGoWrong,
  onGoBookmarks,
  onGoTheory,
}: {
  questions: Question[];
  state: StudyState;
  userName: string | null;
  onOpenChapter: (ch: ChapterNumber) => void;
  onResume: () => void;
  onGoExam: () => void;
  onGoWrong: () => void;
  onGoBookmarks: () => void;
  onGoTheory: () => void;
}) {
  const total = questions.length;
  const answered = Object.keys(state.answers).length;
  const correct = Object.values(state.answers).filter((a) => a.isCorrect).length;
  const wrongCount = answered - correct;
  const pct = total > 0 ? (answered / total) * 100 : 0;
  const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const bestScore = state.examHistory.reduce((mx, e) => Math.max(mx, e.score10), 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Glass Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="glass-card glass-specular p-6 md:p-8 overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-pill text-xs font-semibold text-sky-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nhập môn Chủ nghĩa Xã hội Khoa học • Chương 5 – 6 – 7</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-primary leading-[1.15] tracking-tight">
              {userName ? `Chào ${userName}, ` : ''}
              chinh phục <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400 bg-clip-text text-transparent">{total} câu trắc nghiệm</span> thật nhẹ nhàng
            </h1>

            <p className="text-sm sm:text-base text-secondary max-w-2xl leading-relaxed">
              Ôn tập trực quan theo từng chương, mục và 4 mức độ khó. Mỗi câu đều có giải thích chi tiết và trích dẫn số trang giáo trình đính kèm (tr. 46–81).
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={onResume}
                className="glass-btn-primary rounded-2xl px-5 py-3 text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {answered > 0 ? 'Tiếp tục làm bài' : 'Bắt đầu ôn tập ngay'}
              </button>
              <button
                onClick={onGoExam}
                className="glass-pill rounded-2xl px-5 py-3 text-sm font-semibold text-primary flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                Thi thử tính giờ
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center glass-pill rounded-3xl p-5 gap-3">
            <ProgressRing
              percent={pct}
              size={118}
              stroke={10}
              color="#38bdf8"
              label={`${answered}/${total}`}
              sublabel={`${Math.round(pct)}%`}
            />
            <div className="grid grid-cols-3 gap-2 w-full text-center pt-1">
              <div>
                <div className="text-base font-extrabold text-emerald-400 flex items-center justify-center gap-1">
                  <Target className="w-3.5 h-3.5" />
                  {acc}%
                </div>
                <div className="text-[10px] text-muted">Độ đúng</div>
              </div>
              <div>
                <div className="text-base font-extrabold text-amber-400 flex items-center justify-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  {state.streak.count}
                </div>
                <div className="text-[10px] text-muted">Ngày liên tiếp</div>
              </div>
              <div>
                <div className="text-base font-extrabold text-violet-400 flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  {bestScore > 0 ? bestScore.toFixed(1) : '--'}
                </div>
                <div className="text-[10px] text-muted">Điểm cao nhất</div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Quick Action Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={onGoWrong}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5 text-rose-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Ôn câu sai</div>
            <div className="text-xs text-muted">{wrongCount} câu cần xem lại</div>
          </div>
        </button>

        <button
          onClick={onGoBookmarks}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5 text-amber-400" />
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
          <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-sky-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Tóm tắt lý thuyết</div>
            <div className="text-xs text-muted">9 mục trọng tâm</div>
          </div>
        </button>

        <button
          onClick={onGoExam}
          className="glass-card p-4 text-left hover:scale-[1.015] transition cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate">Đề thi đã làm</div>
            <div className="text-xs text-muted">{state.examHistory.length} lượt thi</div>
          </div>
        </button>
      </div>

      {/* 3 Chapter Cards */}
      <div>
        <h2 className="text-lg font-extrabold text-primary mb-3 px-1">Chọn chương để bắt đầu ôn tập</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {([5, 6, 7] as ChapterNumber[]).map((chNum, i) => {
            const info = CHAPTER_INFO[chNum];
            const chQs = questions.filter((q) => q.chapter === chNum);
            const chDone = chQs.filter((q) => state.answers[q.id]).length;
            const chCorrect = chQs.filter((q) => state.answers[q.id]?.isCorrect).length;
            const chPct = chQs.length > 0 ? (chDone / chQs.length) * 100 : 0;

            return (
              <motion.button
                key={chNum}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.4 }}
                onClick={() => onOpenChapter(chNum)}
                className={`group glass-card glass-specular p-5 text-left flex flex-col justify-between bg-gradient-to-br ${info.gradient} hover:scale-[1.02] transition-all cursor-pointer`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/25 bg-white/10 text-ch-${chNum}`}
                      >
                        {info.short} • {info.pages}
                      </span>
                      <h3 className="text-base font-extrabold text-primary mt-2.5 leading-snug">
                        {info.title}
                      </h3>
                    </div>
                    <ProgressRing
                      percent={chPct}
                      size={60}
                      stroke={6}
                      color={info.accent}
                      label={`${Math.round(chPct)}%`}
                    />
                  </div>

                  <div className="space-y-1 mt-2">
                    {info.sections.map((s) => (
                      <div key={s.code} className="text-xs text-secondary truncate">
                        • {s.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                  <span className="text-secondary font-medium">
                    Đã làm <strong className="text-primary">{chDone}/{chQs.length}</strong> • Đúng{' '}
                    <strong className={`text-ch-${chNum}`}>{chCorrect}</strong>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold group-hover:translate-x-0.5 transition-transform text-ch-${chNum}`}
                  >
                    Vào học <ArrowRight className="w-3.5 h-3.5" />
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
