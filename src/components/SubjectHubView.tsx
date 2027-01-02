import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  Flame,
  GraduationCap,
  History,
  PenLine,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Question, StudyState, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { todayISO } from '../lib/storage';
import { RollingNumber } from './RollingNumber';
import { SwanMascot, SwanProgressTrack } from './SwanMascot';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'Chào buổi sáng';
  if (h >= 11 && h < 14) return 'Chào buổi trưa';
  if (h >= 14 && h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function isoOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayInfo() {
  const d = new Date();
  const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const fullDate = `${weekdays[d.getDay()]}, ngày ${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
  // Week Mon -> Sun around today
  const dow = d.getDay(); // 0=Sun..6=Sat
  const offsetToMon = dow === 0 ? -6 : 1 - dow;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(d);
    dt.setDate(d.getDate() + offsetToMon + i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return {
      key,
      short: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i],
      date: dt.getDate(),
      isToday: key === todayISO(),
    };
  });

  return {
    dayNum: String(d.getDate()).padStart(2, '0'),
    weekday: weekdays[d.getDay()],
    monthYear: `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`,
    fullDate,
    weekDays,
  };
}

/**
 * Tiny clean SVG sparkline drawn strictly from real user data.
 * Renders NOTHING (empty space) when there is no real data yet.
 */
function MiniSparkline({
  values,
  stroke = 'var(--coral)',
}: {
  values: number[];
  stroke?: string;
}) {
  const hasRealData = values.some((v) => v > 0);
  if (!hasRealData || values.length < 2) {
    return <div className="h-[26px]" aria-hidden="true" />;
  }

  const w = 120;
  const h = 26;
  const padY = 4;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);

  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - padY - ((v - min) / span) * (h - padY * 2);
    return { x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-[26px] overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="2.6" fill={stroke} />
    </svg>
  );
}

/**
 * Self-drawing circular progress ring with the white line-art swan
 * swimming along the ring circumference (never overlapping the % number).
 */
function HeroSwanRing({
  percent,
  reduceMotion,
}: {
  percent: number;
  reduceMotion: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const size = 158;
  const cx = size / 2;
  const cy = size / 2;
  const r = 55;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (clamped / 100) * circ;

  // Position along arc starting from top (-90 deg)
  const angleRad = ((-90 + (clamped / 100) * 360) * Math.PI) / 180;
  const swanX = cx + r * Math.cos(angleRad);
  const swanY = cy + r * Math.sin(angleRad);

  return (
    <div className="relative w-[158px] h-[158px] shrink-0 flex items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="8"
        />
        <motion.circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={reduceMotion ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circ }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: reduceMotion ? 0 : 0.78, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      {/* Center percentage label — guaranteed clear of the swan */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white pointer-events-none">
        <span className="text-[30px] font-bold leading-none tracking-tight">
          <RollingNumber value={Math.round(clamped)} suffix="%" reduceMotion={reduceMotion} />
        </span>
        <span className="text-[12px] text-white/85 mt-1 font-medium">Tiến độ</span>
      </div>

      {/* White swan swimming smoothly on the outer ring circumference */}
      <motion.div
        className="absolute pointer-events-none w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-md border border-[#F3E6DF]"
        style={{
          left: swanX - 18,
          top: swanY - 18,
        }}
        initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: reduceMotion ? 0 : 0.45, duration: reduceMotion ? 0 : 0.3 }}
      >
        <SwanMascot mood="logo" size={24} />
      </motion.div>
    </div>
  );
}

export function SubjectHubView({
  cnxhData,
  pldcData,
  states,
  reduceMotion,
  userName,
  dailyGoal,
  onContinueLast,
  onOpenWrongReview,
  onOpenHistory,
  onQuickExam,
  onSelectSubject,
}: {
  cnxhData: LoadedSubjectData;
  pldcData: LoadedSubjectData;
  states: Record<SubjectId, StudyState>;
  reduceMotion: boolean;
  userName: string | null;
  dailyGoal: number;
  onContinueLast: () => void;
  onOpenWrongReview: (subject: SubjectId) => void;
  onOpenHistory: () => void;
  onQuickExam: (subject: SubjectId) => void;
  onSelectSubject: (subject: SubjectId, tab: 'practice' | 'exam' | 'theory' | 'lecture') => void;
}) {
  const today = useMemo(() => getTodayInfo(), []);
  const todayKey = todayISO();

  const cnxhDone = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]).length;
  const cnxhCorrect = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length;
  const cnxhWrong = cnxhDone - cnxhCorrect;
  const cnxhPct = cnxhData.questions.length > 0 ? (cnxhDone / cnxhData.questions.length) * 100 : 0;
  const cnxhAcc = cnxhDone > 0 ? Math.round((cnxhCorrect / cnxhDone) * 100) : null;

  const pldcDone = pldcData.questions.filter((q) => states.pldc.answers[q.id]).length;
  const pldcCorrect = pldcData.questions.filter((q) => states.pldc.answers[q.id]?.isCorrect).length;
  const pldcWrong = pldcDone - pldcCorrect;
  const pldcPct = pldcData.questions.length > 0 ? (pldcDone / pldcData.questions.length) * 100 : 0;
  const pldcAcc = pldcDone > 0 ? Math.round((pldcCorrect / pldcDone) * 100) : null;

  const totalDone = cnxhDone + pldcDone;
  const totalCorrect = cnxhCorrect + pldcCorrect;
  const totalWrong = cnxhWrong + pldcWrong;
  const totalAll = cnxhData.questions.length + pldcData.questions.length;
  const overallAcc = totalDone > 0 ? Math.round((totalCorrect / totalDone) * 100) : 0;
  const streakMax = Math.max(states.cnxh.streak.count, states.pldc.streak.count);
  const totalExams = states.cnxh.examHistory.length + states.pldc.examHistory.length;

  // Determine active in-progress subject & chapter for the Coral Hero card
  const activeSubject: SubjectId =
    states.pldc.updatedAt > states.cnxh.updatedAt && pldcDone > 0 ? 'pldc' : 'cnxh';
  const activeData = activeSubject === 'pldc' ? pldcData : cnxhData;
  const activeState = states[activeSubject];
  const activeDone = activeSubject === 'pldc' ? pldcDone : cnxhDone;
  const activePct = activeSubject === 'pldc' ? pldcPct : cnxhPct;
  const activeWrong = activeSubject === 'pldc' ? pldcWrong : cnxhWrong;

  const lastQ: Question | undefined = activeData.questions.find(
    (q) => q.id === activeState.lastVisited.questionId
  );
  const currentChapter =
    typeof activeState.lastVisited.chapter === 'number'
      ? activeState.lastVisited.chapter
      : lastQ?.chapter ?? activeData.chapters[0];
  const currentChapterTitle = activeData.chapterTitles[currentChapter] || `Chương ${currentChapter}`;

  // Real today's goal count (sum across both subjects)
  const answeredToday =
    (states.cnxh.dailyAnswered[todayKey] || 0) + (states.pldc.dailyAnswered[todayKey] || 0);
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((answeredToday / dailyGoal) * 100)) : 0;

  // Real 7-day sparklines (empty when no real data exists)
  const last7Keys = useMemo(() => Array.from({ length: 7 }, (_, i) => isoOffset(6 - i)), []);
  const answeredSeries = useMemo(
    () =>
      last7Keys.map(
        (k) => (states.cnxh.dailyAnswered[k] || 0) + (states.pldc.dailyAnswered[k] || 0)
      ),
    [last7Keys, states.cnxh.dailyAnswered, states.pldc.dailyAnswered]
  );

  // Exam scores sparkline from real history (chronological oldest -> newest)
  const examScoreSeries = useMemo(() => {
    const merged = [...states.cnxh.examHistory, ...states.pldc.examHistory]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(-7)
      .map((e) => e.score10);
    return merged.length >= 2 ? merged : [];
  }, [states.cnxh.examHistory, states.pldc.examHistory]);

  // Streak active days series (1 if studied that day else 0) — empty if streak is 0
  const streakSeries = useMemo(() => {
    if (streakMax === 0) return [];
    return answeredSeries.map((c) => (c > 0 ? 1 : 0));
  }, [streakMax, answeredSeries]);

  const accuracySeries = useMemo(() => {
    if (totalDone === 0) return [];
    return examScoreSeries.map((s) => s * 10);
  }, [totalDone, examScoreSeries]);

  const stagger = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.34, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="space-y-4 sm:space-y-5 pb-4">
      {/* ================= TOP HEADER ================= */}
      <motion.header
        {...stagger(0)}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex w-12 h-12 rounded-full bg-white/85 border border-white items-center justify-center shrink-0 shadow-sm">
            <SwanMascot mood="idle" size={34} title="Linh vật thiên nga trắng" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[24px] sm:text-[28px] font-bold text-primary leading-tight tracking-tight">
              {getTimeGreeting()}, {userName || 'Tiểu Thiên Nga'}
            </h1>
            <p className="text-[15px] text-secondary mt-0.5 leading-snug">
              {today.fullDate}
              {' · '}
              <span className={totalWrong > 0 ? 'font-semibold text-[var(--coral-text)]' : 'text-secondary'}>
                {totalWrong > 0 ? `${totalWrong} câu cần ôn` : 'Chưa có câu sai'}
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHistory}
            className="btn-glass-white px-4 text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <History className="w-4 h-4 shrink-0" />
            <span>Lịch sử</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickExam(activeSubject)}
            className="btn-dark px-5 text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Thi thử ngay</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </motion.header>

      {/* ================= HERO ROW (Coral Hero + Weekly Calendar) ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Large Coral Card (#D9493C) */}
        <motion.div
          {...stagger(0.06)}
          className="lg:col-span-8 coral-hero-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 overflow-hidden"
        >
          <div className="space-y-3 min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 text-[13px] sm:text-[14px] font-medium text-white/90">
              <span>{activeData.shortName}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">Chương {currentChapter}</span>
            </div>

            <h2 className="text-[26px] sm:text-[34px] font-semibold leading-[1.16] text-white tracking-tight">
              Tiếp tục <span className="font-hero-accent text-[30px] sm:text-[40px]">hành trình</span>{' '}
              ôn thi hôm nay
            </h2>

            <p className="text-[15px] sm:text-[16px] text-white/90 leading-relaxed max-w-md line-clamp-2">
              {currentChapterTitle}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onContinueLast}
                className="min-h-[48px] px-6 rounded-full bg-white text-[#1C1514] font-semibold text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#FFF8F4] transition shadow-sm"
              >
                <span>Học tiếp</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onOpenWrongReview(activeSubject)}
                className="min-h-[48px] px-5 rounded-full bg-white/14 border border-white/70 text-white font-semibold text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-white/24 transition"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>
                  Ôn câu sai{activeWrong > 0 ? ` (${activeWrong})` : ''}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 shrink-0 self-center">
            <HeroSwanRing percent={activePct} reduceMotion={reduceMotion} />
            <span className="text-[13px] text-white/85 tabular-nums">
              {activeDone}/{activeData.questions.length} câu {activeData.shortName}
            </span>
          </div>
        </motion.div>

        {/* Weekly Calendar, Streak & Today's Goal Card */}
        <motion.aside
          {...stagger(0.11)}
          className="lg:col-span-4 warm-card p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[36px] font-bold text-[var(--coral)] leading-none tabular-nums">
                {today.dayNum}
              </span>
              <div className="leading-tight">
                <div className="text-[16px] font-semibold text-primary">{today.weekday}</div>
                <div className="text-[13px] text-muted">{today.monthYear}</div>
              </div>
            </div>
            <Calendar className="w-5 h-5 text-muted shrink-0 mt-1" />
          </div>

          {/* 7-day strip Mon -> Sun */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {today.weekDays.map((wd) => {
              const studied =
                (states.cnxh.dailyAnswered[wd.key] || 0) + (states.pldc.dailyAnswered[wd.key] || 0) > 0;
              return (
                <div
                  key={wd.key}
                  className={`rounded-[12px] py-2 text-xs leading-tight flex flex-col items-center gap-0.5 ${
                    wd.isToday
                      ? 'bg-[var(--coral)] text-white font-semibold shadow-sm'
                      : 'text-secondary'
                  }`}
                >
                  <span className={wd.isToday ? 'text-white/85 text-[11px]' : 'text-muted text-[11px]'}>
                    {wd.short}
                  </span>
                  <span className="text-[14px] tabular-nums">{wd.date}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      studied
                        ? wd.isToday
                          ? 'bg-white'
                          : 'bg-[var(--ok)]'
                        : 'bg-transparent'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Streak & Today's Goal */}
          <div className="space-y-3 pt-3 border-t border-[var(--rule)]">
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-secondary inline-flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[var(--coral)]" />
                Chuỗi ngày học
              </span>
              <span className="font-semibold text-primary tabular-nums">
                <RollingNumber value={streakMax} suffix=" ngày" reduceMotion={reduceMotion} />
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-secondary inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[var(--ok)]" />
                  Mục tiêu hôm nay
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  {answeredToday}/{dailyGoal} câu
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[var(--ok)]"
                  initial={reduceMotion ? { width: `${goalPct}%` } : { width: 0 }}
                  animate={{ width: `${goalPct}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </div>
        </motion.aside>
      </section>

      {/* ================= 4 KPI STAT CARDS (2x2 mobile, 4-col desktop) ================= */}
      <section aria-label="Thống kê nhanh" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <motion.div {...stagger(0.15)} className="warm-card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] text-secondary font-medium">Câu đã làm</span>
            <CheckCircle2 className="w-4 h-4 text-[var(--ok)] shrink-0" />
          </div>
          <div className="text-[26px] sm:text-[30px] font-bold text-primary leading-none">
            <RollingNumber value={totalDone} reduceMotion={reduceMotion} />
          </div>
          <MiniSparkline values={answeredSeries} stroke="var(--ok)" />
          <div className="text-[13px] text-muted tabular-nums">
            Trên {totalAll.toLocaleString('vi-VN')} câu
          </div>
        </motion.div>

        <motion.div {...stagger(0.19)} className="warm-card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] text-secondary font-medium">Tỷ lệ đúng</span>
            <Target className="w-4 h-4 text-[var(--coral)] shrink-0" />
          </div>
          <div className="text-[26px] sm:text-[30px] font-bold text-primary leading-none">
            {totalDone > 0 ? (
              <RollingNumber value={overallAcc} suffix="%" reduceMotion={reduceMotion} />
            ) : (
              <span className="text-muted text-[22px]">Chưa có</span>
            )}
          </div>
          <MiniSparkline values={accuracySeries} stroke="var(--coral)" />
          <div className="text-[13px] text-muted tabular-nums">
            {totalDone > 0 ? `${totalCorrect} đúng · ${totalWrong} sai` : 'Làm câu đầu tiên'}
          </div>
        </motion.div>

        <motion.div {...stagger(0.23)} className="warm-card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] text-secondary font-medium">Chuỗi ngày</span>
            <Flame className="w-4 h-4 text-[var(--beak)] shrink-0" />
          </div>
          <div className="text-[26px] sm:text-[30px] font-bold text-primary leading-none">
            <RollingNumber value={streakMax} reduceMotion={reduceMotion} />
          </div>
          <MiniSparkline values={streakSeries} stroke="var(--beak)" />
          <div className="text-[13px] text-muted">
            {streakMax > 0 ? 'Ngày liên tiếp' : 'Bắt đầu hôm nay'}
          </div>
        </motion.div>

        <motion.div {...stagger(0.27)} className="warm-card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] text-secondary font-medium">Lượt thi</span>
            <Award className="w-4 h-4 text-[var(--coral)] shrink-0" />
          </div>
          <div className="text-[26px] sm:text-[30px] font-bold text-primary leading-none">
            <RollingNumber value={totalExams} reduceMotion={reduceMotion} />
          </div>
          <MiniSparkline values={examScoreSeries} stroke="var(--coral)" />
          <div className="text-[13px] text-muted">
            {totalExams > 0 ? 'Bài đã nộp' : 'Chưa thi thử'}
          </div>
        </motion.div>
      </section>

      {/* ================= 2 SUBJECT CARDS ================= */}
      <section
        aria-label="Danh sách môn học"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {/* CNXHKH */}
        <motion.article
          {...stagger(0.31)}
          whileHover={reduceMotion ? undefined : { y: -2 }}
          className="warm-card p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-primary leading-snug">
                  {cnxhData.name}
                </h2>
                <p className="text-[15px] text-secondary mt-1 tabular-nums">
                  {cnxhData.questions.length} câu ({cnxhData.textbookQuestions.length} giáo trình +{' '}
                  {cnxhData.extraQuestions.length} bổ sung)
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full border chip-info text-xs font-semibold shrink-0">
                {cnxhData.shortName}
              </span>
            </div>

            <div className="mt-4">
              <SwanProgressTrack
                percent={cnxhPct}
                label={`${cnxhDone}/${cnxhData.questions.length}`}
                reduceMotion={reduceMotion}
              />
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--rule)] flex items-center justify-between text-[15px]">
              <span className="text-secondary">Tỷ lệ đúng</span>
              <span
                className="font-semibold tabular-nums"
                style={{
                  color:
                    cnxhAcc === null ? 'var(--ink-muted)' : cnxhAcc >= 75 ? 'var(--ok)' : 'var(--ink)',
                }}
              >
                {cnxhAcc === null ? 'Chưa có' : `${cnxhAcc}%`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onSelectSubject('cnxh', 'practice')}
              className="btn-coral px-3 text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4 shrink-0 hidden sm:inline" />
              Luyện tập
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('cnxh', 'exam')}
              className="btn-glass-white px-3 text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0 hidden sm:inline" />
              Thi thử
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('cnxh', 'theory')}
              className="btn-glass-white px-3 text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0 hidden sm:inline" />
              Lý thuyết
            </button>
          </div>
        </motion.article>

        {/* PLĐC */}
        <motion.article
          {...stagger(0.35)}
          whileHover={reduceMotion ? undefined : { y: -2 }}
          className="warm-card p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-primary leading-snug">
                  {pldcData.name}
                </h2>
                <p className="text-[15px] text-secondary mt-1 tabular-nums">
                  {pldcData.questions.length} câu
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[var(--beak-soft)] text-[var(--beak-text)] text-xs font-semibold shrink-0">
                {pldcData.shortName}
              </span>
            </div>

            <div className="mt-4">
              <SwanProgressTrack
                percent={pldcPct}
                label={`${pldcDone}/${pldcData.questions.length}`}
                reduceMotion={reduceMotion}
              />
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--rule)] flex items-center justify-between text-[15px]">
              <span className="text-secondary">Tỷ lệ đúng</span>
              <span
                className="font-semibold tabular-nums"
                style={{
                  color:
                    pldcAcc === null ? 'var(--ink-muted)' : pldcAcc >= 75 ? 'var(--ok)' : 'var(--ink)',
                }}
              >
                {pldcAcc === null ? 'Chưa có' : `${pldcAcc}%`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'practice')}
              className="btn-coral px-2.5 text-[15px] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4 shrink-0 hidden sm:inline" />
              Luyện tập
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'exam')}
              className="btn-glass-white px-2.5 text-[15px] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0 hidden sm:inline" />
              Thi thử
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'theory')}
              className="btn-glass-white px-2.5 text-[15px] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0 hidden sm:inline" />
              Lý thuyết
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'lecture')}
              className="btn-glass-white px-2.5 text-[15px] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4 shrink-0 hidden sm:inline" />
              Bài giảng
            </button>
          </div>
        </motion.article>
      </section>
    </div>
  );
}
