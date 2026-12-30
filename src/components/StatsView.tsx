import React, { useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, Target, Trash2 } from 'lucide-react';
import { ChapterNumber, StudyState } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { computeAchievements } from '../lib/achievements';
import { RollingNumber } from './RollingNumber';

export function StatsView({
  subjectData,
  state,
  reduceMotion = false,
  onResetAll,
  onResetChapter,
}: {
  subjectData: LoadedSubjectData;
  state: StudyState;
  reduceMotion?: boolean;
  onResetAll: () => void;
  onResetChapter: (ch: ChapterNumber) => void;
}) {
  const { questions, chapters, chapterTitles, id: subject, shortName } = subjectData;
  const [confirmAll, setConfirmAll] = useState(false);

  const total = questions.length;
  const answered = questions.filter((q) => state.answers[q.id]).length;
  const correct = questions.filter((q) => state.answers[q.id]?.isCorrect).length;
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const badges = computeAchievements(questions, state, subject);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { key, label: `${d.getDate()}/${d.getMonth() + 1}`, count: state.dailyAnswered[key] || 0 };
  });
  const maxDay = Math.max(5, ...last7.map((x) => x.count));

  return (
    <div className="space-y-5 pb-16">
      <div>
        <h1 className="font-display text-[28px] font-semibold text-primary">
          Thành tích {shortName}
        </h1>
        <p className="text-[15px] text-secondary mt-0.5">
          Theo dõi tiến độ và những phần cần ôn thêm.
        </p>
      </div>

      {/* Video-matched 4 KPI cards: 3 cream + 1 terracotta accent card */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="studio-card p-5 flex flex-col justify-between gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--bg-subtle)] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-[var(--ok)]" />
          </div>
          <div>
            <div className="text-[28px] font-bold text-primary leading-none">
              <RollingNumber value={answered} reduceMotion={reduceMotion} />
            </div>
            <div className="text-sm text-secondary mt-1">Trên {total} câu</div>
          </div>
        </div>

        <div className="studio-card p-5 flex flex-col justify-between gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--bg-subtle)] flex items-center justify-center">
            <Target className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="text-[28px] font-bold text-primary leading-none">
              <RollingNumber value={accuracy} suffix="%" reduceMotion={reduceMotion} />
            </div>
            <div className="text-sm text-secondary mt-1">
              {correct} đúng · {answered - correct} sai
            </div>
          </div>
        </div>

        <div className="studio-kpi-accent p-5 flex flex-col justify-between gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-[28px] font-bold text-white leading-none">
              <RollingNumber value={state.streak.count} suffix=" ngày" reduceMotion={reduceMotion} />
            </div>
            <div className="text-sm text-white/85 mt-1">Chuỗi học liên tiếp</div>
          </div>
        </div>

        <div className="studio-card p-5 flex flex-col justify-between gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--beak-soft)] flex items-center justify-center">
            <Award className="w-5 h-5 text-[var(--beak-text)]" />
          </div>
          <div>
            <div className="text-[28px] font-bold text-primary leading-none">
              <RollingNumber value={unlockedCount} suffix={`/${badges.length}`} reduceMotion={reduceMotion} />
            </div>
            <div className="text-sm text-secondary mt-1">Huy hiệu đạt được</div>
          </div>
        </div>
      </div>

      {/* Chapter Progress & 7-day chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 studio-card p-5 sm:p-6">
          <h2 className="font-display text-[22px] font-semibold text-primary mb-4">
            Tiến độ từng chương
          </h2>
          <div className="space-y-4">
            {chapters.map((ch) => {
              const chQs = questions.filter((q) => q.chapter === ch);
              const done = chQs.filter((q) => state.answers[q.id]).length;
              const ok = chQs.filter((q) => state.answers[q.id]?.isCorrect).length;
              const pct = chQs.length > 0 ? Math.round((done / chQs.length) * 100) : 0;
              return (
                <div key={ch}>
                  <div className="flex items-baseline justify-between gap-2 text-[15px] mb-1.5">
                    <span className="font-medium text-primary truncate">
                      Ch.{ch} {chapterTitles[ch] ? `— ${chapterTitles[ch]}` : ''}
                    </span>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums text-sm">
                      <span className="text-secondary">
                        {done}/{chQs.length} · đúng {ok}
                      </span>
                      <button
                        type="button"
                        onClick={() => onResetChapter(ch)}
                        className="text-[var(--err)] hover:underline cursor-pointer text-xs"
                      >
                        Đặt lại
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 studio-card p-5 sm:p-6 flex flex-col justify-between">
          <h2 className="font-display text-[22px] font-semibold text-primary mb-4">
            7 ngày gần nhất
          </h2>
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {last7.map((d) => {
              const h = Math.max(8, Math.round((d.count / maxDay) * 100));
              return (
                <div key={d.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-xs font-semibold text-primary tabular-nums">{d.count}</span>
                  <div
                    className="w-full max-w-[34px] rounded-t-[10px] transition-all"
                    style={{
                      height: `${h}%`,
                      backgroundColor: d.count > 0 ? 'var(--accent)' : 'var(--rule-strong)',
                      opacity: d.count > 0 ? 1 : 0.35,
                    }}
                  />
                  <span className="text-[11px] text-muted tabular-nums">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Exam History */}
      <div className="studio-card p-5 sm:p-6">
        <h2 className="font-display text-[22px] font-semibold text-primary mb-3 flex items-center gap-2">
          <Clock className="w-5 h-5 text-[var(--accent)]" />
          Lịch sử thi thử ({state.examHistory.length})
        </h2>
        {state.examHistory.length === 0 ? (
          <p className="text-[15px] text-secondary">Chưa có lượt thi thử nào cho môn {shortName}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="text-muted border-b border-[var(--rule)]">
                  <th className="py-2 pr-3 font-medium">Thời gian</th>
                  <th className="py-2 pr-3 font-medium">Đề thi</th>
                  <th className="py-2 pr-3 font-medium">Đúng</th>
                  <th className="py-2 font-medium">Điểm</th>
                </tr>
              </thead>
              <tbody>
                {state.examHistory.map((ex) => (
                  <tr key={ex.id} className="border-b border-[var(--rule)] text-secondary">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-sm">
                      {new Date(ex.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-2.5 pr-3 text-primary font-medium">{ex.scope}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{ex.correct}/{ex.total}</td>
                    <td className="py-2.5 font-bold text-[var(--ok)] tabular-nums">{ex.score10.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Badges */}
      <div className="studio-card p-5 sm:p-6">
        <h2 className="font-display text-[22px] font-semibold text-primary mb-4">
          Huy hiệu ({unlockedCount}/{badges.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-4 flex items-center gap-3 ${
                b.unlocked ? '' : 'opacity-55'
              }`}
            >
              <span className="text-2xl shrink-0">{b.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold text-primary truncate">{b.title}</div>
                <div className="text-xs text-secondary mt-0.5">{b.desc}</div>
                <div className="text-xs font-semibold text-[var(--accent)] mt-1">{b.progress}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reset All */}
      <div className="studio-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold text-primary">Đặt lại tiến độ môn {shortName}</h3>
          <p className="text-sm text-secondary">Xóa câu đã làm, câu đã lưu và lịch sử thi thử của riêng môn này.</p>
        </div>
        {!confirmAll ? (
          <button
            type="button"
            onClick={() => setConfirmAll(true)}
            className="btn-cream px-5 text-[15px] text-[var(--err)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Đặt lại
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setConfirmAll(false);
              }}
              className="min-h-[48px] px-5 rounded-full bg-[var(--err)] text-white font-semibold cursor-pointer"
            >
              Xác nhận xóa
            </button>
            <button
              type="button"
              onClick={() => setConfirmAll(false)}
              className="btn-cream px-4 text-[15px] cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
