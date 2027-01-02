import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Flame, RotateCcw, Target, Trash2 } from 'lucide-react';
import { StudyState, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { RollingNumber } from './RollingNumber';

function isoKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Glass jar filled gradually by total correct answers (inspired by video's Finances jar!).
 */
function CorrectGlassJar({
  correct,
  total,
  reduceMotion,
}: {
  correct: number;
  total: number;
  reduceMotion: boolean;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((correct / total) * 100)) : 0;
  // Water level mapped inside jar body (y: 230 empty -> y: 66 full)
  const liquidHeight = Math.max(pct > 0 ? 12 : 0, (pct / 100) * 164);
  const liquidY = 230 - liquidHeight;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-[170px] h-[250px] flex items-center justify-center">
        <svg viewBox="0 0 170 250" className="w-full h-full drop-shadow-md">
          <defs>
            <linearGradient id="jar-liquid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE18C" />
              <stop offset="55%" stopColor="#F8B968" />
              <stop offset="100%" stopColor="#E99A55" />
            </linearGradient>
            <clipPath id="jar-clip">
              <rect x="26" y="54" width="118" height="176" rx="28" />
            </clipPath>
          </defs>

          {/* Jar lid */}
          <rect x="44" y="20" width="82" height="22" rx="8" fill="rgba(255,255,255,0.82)" stroke="var(--rule-strong)" strokeWidth="2" />
          <rect x="52" y="42" width="66" height="14" rx="4" fill="rgba(255,255,255,0.58)" stroke="var(--rule-strong)" strokeWidth="2" />

          {/* Jar body glass */}
          <rect
            x="24"
            y="52"
            width="122"
            height="180"
            rx="30"
            fill="rgba(255, 255, 255, 0.34)"
            stroke="rgba(255, 255, 255, 0.92)"
            strokeWidth="3"
          />

          {/* Liquid rising inside clipped jar */}
          <g clipPath="url(#jar-clip)">
            <motion.rect
              x="24"
              width="122"
              fill="url(#jar-liquid)"
              initial={reduceMotion ? { y: liquidY, height: liquidHeight } : { y: 230, height: 0 }}
              animate={{ y: liquidY, height: liquidHeight }}
              transition={{ duration: reduceMotion ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}
            />
            {pct > 0 && (
              <>
                <circle cx="52" cy={Math.min(220, liquidY + 24)} r="4" fill="rgba(255,255,255,0.65)" />
                <circle cx="110" cy={Math.min(222, liquidY + 46)} r="6" fill="rgba(255,255,255,0.5)" />
                <circle cx="80" cy={Math.min(218, liquidY + 14)} r="3.5" fill="rgba(255,255,255,0.72)" />
                <ellipse cx="85" cy={liquidY} rx="58" ry="5" fill="rgba(255,248,220,0.68)" />
              </>
            )}
          </g>

          {/* Subtle glass shine */}
          <path d="M40,78 C38,118 38,162 42,202" stroke="rgba(255,255,255,0.65)" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M128,82 C130,110 130,136 128,162" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>

        <div className="absolute inset-x-0 bottom-8 text-center pointer-events-none">
          <div className="font-dot text-[38px] leading-none text-[#232A4D] drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)]">
            {pct}%
          </div>
        </div>
      </div>

      <div className="text-center">
        <div className="font-dot text-[36px] leading-none text-primary">
          <RollingNumber value={correct} reduceMotion={reduceMotion} /> / {total.toLocaleString('vi-VN')}
        </div>
        <div className="text-[14px] text-secondary mt-1">Số câu làm đúng cả 2 môn</div>
      </div>
    </div>
  );
}

/**
 * Full-year dot calendar ("Lịch cả năm dạng chấm" — 52 weeks × 7 days from real dailyAnswered!).
 */
function YearInDots({
  dailyMap,
}: {
  dailyMap: Record<string, number>;
}) {
  const [hoverInfo, setHoverInfo] = useState<{ date: string; count: number } | null>(null);

  const weeks = useMemo(() => {
    const today = new Date();
    const cells: { key: string; count: number; future: boolean }[] = [];
    // Go back 52 weeks (aligned to Monday)
    const start = new Date(today);
    start.setDate(today.getDate() - 363);
    const dow = start.getDay();
    start.setDate(start.getDate() - (dow === 0 ? 6 : dow - 1));

    const cols: { key: string; count: number; future: boolean }[][] = [];
    let cur = new Date(start);
    while (cur <= today || cols.length < 52) {
      const col: { key: string; count: number; future: boolean }[] = [];
      for (let r = 0; r < 7; r++) {
        const k = isoKey(cur);
        col.push({
          key: k,
          count: dailyMap[k] || 0,
          future: cur > today,
        });
        cur.setDate(cur.getDate() + 1);
      }
      cols.push(col);
      if (cols.length >= 53) break;
    }
    return cols;
  }, [dailyMap]);

  const colorFor = (cnt: number, future: boolean) => {
    if (future) return 'rgba(35, 42, 77, 0.05)';
    if (cnt === 0) return 'var(--bg-mist)';
    if (cnt < 5) return '#B9E6CE';
    if (cnt < 15) return '#67C99B';
    if (cnt < 30) return '#2F9E6E';
    return '#232A4D';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] text-secondary">
          {hoverInfo ? (
            <span>
              Ngày <strong>{hoverInfo.date}</strong>: <strong>{hoverInfo.count} câu</strong>
            </span>
          ) : (
            'Di chuột hoặc chạm vào chấm để xem số câu mỗi ngày'
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-muted">
          <span>Ít</span>
          {[0, 3, 10, 20, 35].map((lv) => (
            <span
              key={lv}
              className="w-3 h-3 rounded-full inline-block"
              style={{ backgroundColor: colorFor(lv, false) }}
            />
          ))}
          <span>Nhiều</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-flex gap-[4px] min-w-max">
          {weeks.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[4px]">
              {col.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  aria-label={`${cell.key}: ${cell.count} câu`}
                  onMouseEnter={() => setHoverInfo({ date: cell.key, count: cell.count })}
                  onClick={() => setHoverInfo({ date: cell.key, count: cell.count })}
                  className="w-[11px] h-[11px] rounded-full cursor-pointer transition-transform hover:scale-125"
                  style={{ backgroundColor: colorFor(cell.count, cell.future) }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProgressView({
  cnxhData,
  pldcData,
  states,
  activeSubject,
  reduceMotion,
  onResetAll,
}: {
  cnxhData: LoadedSubjectData;
  pldcData: LoadedSubjectData;
  states: Record<SubjectId, StudyState>;
  activeSubject: SubjectId;
  reduceMotion: boolean;
  onResetAll: (sub: SubjectId) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  const combinedDaily = useMemo(() => {
    const map: Record<string, number> = {};
    for (const st of [states.cnxh, states.pldc]) {
      for (const [k, v] of Object.entries(st.dailyAnswered)) {
        map[k] = (map[k] || 0) + v;
      }
    }
    return map;
  }, [states]);

  const cnxhCorrect = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length;
  const cnxhDone = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]).length;
  const pldcCorrect = pldcData.questions.filter((q) => states.pldc.answers[q.id]?.isCorrect).length;
  const pldcDone = pldcData.questions.filter((q) => states.pldc.answers[q.id]).length;

  const totalCorrect = cnxhCorrect + pldcCorrect;
  const totalDone = cnxhDone + pldcDone;
  const totalAll = cnxhData.questions.length + pldcData.questions.length;
  const acc = totalDone > 0 ? Math.round((totalCorrect / totalDone) * 100) : 0;
  const streak = Math.max(states.cnxh.streak.count, states.pldc.streak.count);

  const recentExams = useMemo(
    () =>
      [...states.cnxh.examHistory, ...states.pldc.examHistory]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8)
        .reverse(),
    [states]
  );

  return (
    <div className="space-y-5 pb-12">
      <div className="lab-card p-5 sm:p-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-[34px] font-medium text-primary leading-tight">
            Tiến bộ
          </h1>
          <p className="text-[15px] text-secondary mt-0.5">
            Mỗi câu làm đúng sẽ đổ đầy hũ thủy tinh và thắp sáng lịch học cả năm.
          </p>
        </div>
        <div className="font-dot text-[32px] leading-none text-primary">
          {acc}% CHÍNH XÁC
        </div>
      </div>

      {/* Top row: Glass Jar + Summary Stats & Liquid-Column Exam Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-4 lab-card p-6 flex flex-col items-center justify-center">
          <CorrectGlassJar correct={totalCorrect} total={totalAll} reduceMotion={reduceMotion} />
        </section>

        <section className="lg:col-span-8 flex flex-col gap-4">
          {/* 3 mini metric cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="lab-card p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[14px] bg-[var(--ok-bg)] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-[var(--ok)]" />
              </div>
              <div>
                <div className="font-dot text-[34px] leading-none text-primary">
                  <RollingNumber value={totalDone} reduceMotion={reduceMotion} />
                </div>
                <div className="text-[13px] text-secondary">Câu đã làm</div>
              </div>
            </div>

            <div className="lab-card p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[14px] bg-[var(--coral-soft)] flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-[var(--coral)]" />
              </div>
              <div>
                <div className="font-dot text-[34px] leading-none text-primary">
                  <RollingNumber value={streak} suffix="d" reduceMotion={reduceMotion} />
                </div>
                <div className="text-[13px] text-secondary">Chuỗi ngày học</div>
              </div>
            </div>

            <div className="lab-card p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[14px] bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-[var(--accent)]" />
              </div>
              <div>
                <div className="font-dot text-[34px] leading-none text-primary">
                  <RollingNumber
                    value={states.cnxh.examHistory.length + states.pldc.examHistory.length}
                    reduceMotion={reduceMotion}
                  />
                </div>
                <div className="text-[13px] text-secondary">Bài thi thử</div>
              </div>
            </div>
          </div>

          {/* Liquid-column exam score tubes */}
          <div className="lab-card p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[20px] font-medium text-primary">
                Điểm thi gần đây (cột ống nước)
              </h2>
              <span className="text-xs text-muted">Thang điểm 10</span>
            </div>

            {recentExams.length === 0 ? (
              <div className="py-8 text-center text-[15px] text-secondary">
                Chưa có bài thi nào — làm một đề thi thử để thấy cột điểm dâng lên nhé!
              </div>
            ) : (
              <div className="flex items-end justify-around gap-2.5 h-[148px] pt-4 px-2">
                {recentExams.map((ex, i) => {
                  const pct = Math.max(8, Math.min(100, (ex.score10 / 10) * 100));
                  const liquid =
                    ex.score10 >= 8
                      ? 'linear-gradient(180deg, #6CE0B0, #2E9E72)'
                      : ex.score10 >= 5
                      ? 'linear-gradient(180deg, #8AC2FF, #4D7FD6)'
                      : 'linear-gradient(180deg, #FFA794, #E06B58)';
                  return (
                    <div key={ex.id} className="flex flex-col items-center gap-1.5 flex-1 max-w-[44px] h-full justify-end">
                      <span className="text-[12px] font-bold text-primary tabular-nums">
                        {ex.score10.toFixed(1)}
                      </span>
                      <div className="w-6 flex-1 rounded-full bg-[var(--bg-mist)] border border-white/60 overflow-hidden flex items-end p-0.5">
                        <motion.div
                          className="w-full rounded-full"
                          style={{ background: liquid }}
                          initial={reduceMotion ? { height: `${pct}%` } : { height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ duration: reduceMotion ? 0 : 0.7, delay: i * 0.05 }}
                        />
                      </div>
                      <span className="text-[10.5px] text-muted tabular-nums">#{i + 1}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Full-Year Dot Calendar */}
      <section className="lab-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[22px] font-medium text-primary">
            Lịch học cả năm dạng chấm
          </h2>
          <Target className="w-5 h-5 text-[var(--accent)]" />
        </div>
        <YearInDots dailyMap={combinedDaily} />
      </section>

      {/* Per-subject progress + Safe reset */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { data: cnxhData, done: cnxhDone, correct: cnxhCorrect },
          { data: pldcData, done: pldcDone, correct: pldcCorrect },
        ].map(({ data, done, correct }) => {
          const pct = data.questions.length > 0 ? Math.round((done / data.questions.length) * 100) : 0;
          return (
            <div key={data.id} className="lab-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[20px] font-medium text-primary">{data.name}</h3>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border chip-info">
                  {pct}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-[var(--bg-mist)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--navy)]"
                  style={{ width: `${pct}%`, transition: reduceMotion ? 'none' : 'width 0.7s ease' }}
                />
              </div>
              <div className="flex items-center justify-between text-[14px] text-secondary tabular-nums">
                <span>Đã làm: {done}/{data.questions.length} câu</span>
                <span>Đúng: {correct} câu</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Reset progress footer */}
      <section className="lab-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-[14px] text-secondary">
          Muốn làm lại môn <strong>{activeSubject === 'pldc' ? 'PLĐC' : 'CNXHKH'}</strong> từ đầu?
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-glass-white px-4 text-[14px] text-[var(--err-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Đặt lại tiến độ {activeSubject === 'pldc' ? 'PLĐC' : 'CNXHKH'}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAll(activeSubject);
                setConfirmReset(false);
              }}
              className="min-h-[44px] px-4 rounded-full bg-[var(--err)] text-white text-[14px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Xác nhận xóa
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="btn-glass-white px-4 text-[14px] cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
