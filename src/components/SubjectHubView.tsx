import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calendar, FileText, PenLine } from 'lucide-react';
import { StudyState, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { RollingNumber } from './RollingNumber';
import { SwanMascot, SwanProgressTrack } from './SwanMascot';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'Chào buổi sáng';
  if (h >= 11 && h < 14) return 'Chào buổi trưa';
  if (h >= 14 && h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function getTodayLabel() {
  const d = new Date();
  const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(d);
    dt.setDate(d.getDate() - 3 + i);
    return {
      short: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dt.getDay()],
      date: dt.getDate(),
      isToday: i === 3,
    };
  });
  return {
    dayNum: String(d.getDate()).padStart(2, '0'),
    weekday: weekdays[d.getDay()],
    monthYear: `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`,
    weekDays,
  };
}

export function SubjectHubView({
  cnxhData,
  pldcData,
  states,
  reduceMotion,
  userName,
  onContinueLast,
  onSelectSubject,
}: {
  cnxhData: LoadedSubjectData;
  pldcData: LoadedSubjectData;
  states: Record<SubjectId, StudyState>;
  reduceMotion: boolean;
  userName: string | null;
  onContinueLast: () => void;
  onSelectSubject: (subject: SubjectId, tab: 'practice' | 'exam' | 'theory') => void;
}) {
  const today = getTodayLabel();

  const cnxhDone = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]).length;
  const cnxhCorrect = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length;
  const cnxhPct = cnxhData.questions.length > 0 ? (cnxhDone / cnxhData.questions.length) * 100 : 0;
  const cnxhAcc = cnxhDone > 0 ? Math.round((cnxhCorrect / cnxhDone) * 100) : null;

  const pldcDone = pldcData.questions.filter((q) => states.pldc.answers[q.id]).length;
  const pldcCorrect = pldcData.questions.filter((q) => states.pldc.answers[q.id]?.isCorrect).length;
  const pldcPct = pldcData.questions.length > 0 ? (pldcDone / pldcData.questions.length) * 100 : 0;
  const pldcAcc = pldcDone > 0 ? Math.round((pldcCorrect / pldcDone) * 100) : null;

  const totalDone = cnxhDone + pldcDone;
  const totalAll = cnxhData.questions.length + pldcData.questions.length;
  const overallPct = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;

  const latestSubject: SubjectId =
    states.pldc.updatedAt > states.cnxh.updatedAt && pldcDone > 0 ? 'pldc' : 'cnxh';

  // Ring geometry for terracotta hero
  const r = 46;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (overallPct / 100) * circ;

  const streakMax = Math.max(states.cnxh.streak.count, states.pldc.streak.count);

  const stagger = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="space-y-5 sm:space-y-6 pb-8">
      {/* Top Greeting Bar (matching video header) */}
      <motion.section {...stagger(0)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SwanMascot mood="idle" size={50} title="Linh vật thiên nga trắng" className="shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-[26px] sm:text-[34px] font-semibold text-primary leading-tight">
              {getTimeGreeting()}, {userName || 'Tiểu Thiên Nga'}
            </h1>
            <p className="text-[15px] text-secondary mt-0.5">
              Chọn môn học để tiếp tục góc ôn tập hôm nay.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinueLast}
          className="btn-charcoal px-6 text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto shrink-0"
        >
          {totalDone > 0 ? `Học tiếp ${latestSubject === 'pldc' ? 'PLĐC' : 'CNXHKH'}` : 'Học tiếp'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.section>

      {/* Video-inspired Asymmetric Hero (Terracotta card + Today calendar card) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <motion.div
          {...stagger(0.06)}
          className="lg:col-span-8 studio-hero-terracotta p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 overflow-hidden"
        >
          <div className="space-y-3 min-w-0 flex-1">
            <h2 className="font-display text-[26px] sm:text-[32px] font-semibold leading-[1.18] text-white">
              Sẵn sàng <em className="italic font-normal">chinh phục</em> kỳ thi sắp tới
            </h2>
            <p className="text-[15px] text-white/90 leading-relaxed max-w-md">
              Mỗi ngày một ít, thiên nga sẽ bơi trọn mặt hồ. Tiến độ tự động lưu cho cả hai môn.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onContinueLast}
                className="min-h-[48px] px-5 rounded-full bg-[#FFF9F4] text-[#1F1916] font-semibold text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-white transition"
              >
                Vào luyện tập
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSelectSubject(latestSubject, 'exam')}
                className="min-h-[48px] px-5 rounded-full bg-white/15 border border-white/35 text-white font-medium text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-white/25 transition"
              >
                Thi thử
              </button>
            </div>
          </div>

          {/* Crisp Rolling Progress Ring (white arc on terracotta — matches video!) */}
          <div className="flex sm:flex-col items-center justify-center gap-3 shrink-0">
            <div className="relative w-[112px] h-[112px] flex items-center justify-center">
              <svg width="112" height="112" className="-rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={r}
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="56"
                  cy="56"
                  r={r}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={reduceMotion ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: reduceMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <span className="text-[24px] font-bold leading-none">
                  <RollingNumber value={overallPct} suffix="%" reduceMotion={reduceMotion} />
                </span>
                <span className="text-xs text-white/80 mt-1">Tổng tiến độ</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Compact Calendar / Streak Card (matches video!) */}
        <motion.aside
          {...stagger(0.11)}
          className="lg:col-span-4 studio-card p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-[38px] font-semibold text-[var(--accent)] leading-none tabular-nums">
                {today.dayNum}
              </span>
              <div className="leading-tight">
                <div className="text-[16px] font-semibold text-primary">{today.weekday}</div>
                <div className="text-xs text-muted">{today.monthYear}</div>
              </div>
            </div>
            <Calendar className="w-5 h-5 text-muted shrink-0 mt-1" />
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {today.weekDays.map((wd) => (
              <div
                key={wd.date}
                className={`rounded-xl py-2 text-xs leading-tight ${
                  wd.isToday
                    ? 'bg-[var(--accent)] text-white font-semibold'
                    : 'text-secondary'
                }`}
              >
                <div className={wd.isToday ? 'text-white/85 text-[10px]' : 'text-muted text-[10px]'}>
                  {wd.short}
                </div>
                <div className="mt-0.5 text-[13px] tabular-nums">{wd.date}</div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between text-[15px]">
            <span className="text-secondary">Chuỗi ngày học</span>
            <span className="font-semibold text-primary tabular-nums">
              <RollingNumber value={streakMax} suffix=" ngày" reduceMotion={reduceMotion} />
            </span>
          </div>
        </motion.aside>
      </section>

      {/* 2 Subjects — stacked vertically on mobile (360px+), side-by-side on desktop */}
      <section
        aria-label="Danh sách môn học"
        className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
      >
        {/* CNXHKH */}
        <motion.article
          {...stagger(0.16)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="studio-card p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] sm:text-[24px] font-semibold text-primary leading-snug">
                  {cnxhData.name}
                </h2>
                <p className="text-[15px] text-secondary mt-1 tabular-nums">
                  {cnxhData.questions.length} câu ({cnxhData.textbookQuestions.length} giáo trình +{' '}
                  {cnxhData.extraQuestions.length} bổ sung)
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold shrink-0">
                {cnxhData.shortName}
              </span>
            </div>

            <div className="mt-5">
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
                    cnxhAcc === null
                      ? 'var(--ink-muted)'
                      : cnxhAcc >= 75
                      ? 'var(--ok)'
                      : 'var(--ink)',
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
              className="btn-terracotta px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4 shrink-0 hidden sm:inline" />
              Luyện tập
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('cnxh', 'exam')}
              className="btn-cream px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0 hidden sm:inline" />
              Thi thử
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('cnxh', 'theory')}
              className="btn-cream px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0 hidden sm:inline" />
              Lý thuyết
            </button>
          </div>
        </motion.article>

        {/* PLĐC */}
        <motion.article
          {...stagger(0.22)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="studio-card p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] sm:text-[24px] font-semibold text-primary leading-snug">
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

            <div className="mt-5">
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
                    pldcAcc === null
                      ? 'var(--ink-muted)'
                      : pldcAcc >= 75
                      ? 'var(--ok)'
                      : 'var(--ink)',
                }}
              >
                {pldcAcc === null ? 'Chưa có' : `${pldcAcc}%`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[390px]:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'practice')}
              className="btn-terracotta px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4 shrink-0 hidden sm:inline" />
              Luyện tập
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'exam')}
              className="btn-cream px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0 hidden sm:inline" />
              Thi thử
            </button>
            <button
              type="button"
              onClick={() => onSelectSubject('pldc', 'theory')}
              className="btn-cream px-3 text-[15px] sm:text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0 hidden sm:inline" />
              Lý thuyết
            </button>
          </div>
        </motion.article>
      </section>
    </div>
  );
}
