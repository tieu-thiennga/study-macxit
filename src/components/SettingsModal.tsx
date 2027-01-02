import React from 'react';
import { Moon, Pause, Play, Sun, Target } from 'lucide-react';
import { ModalShell } from './GlassUI';

export function SettingsModal({
  open,
  onClose,
  theme,
  onToggleTheme,
  reduceMotion,
  onToggleReduceMotion,
  dailyGoal,
  onChangeDailyGoal,
}: {
  open: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  reduceMotion: boolean;
  onToggleReduceMotion: () => void;
  dailyGoal: number;
  onChangeDailyGoal: (val: number) => void;
}) {
  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-primary">Cài đặt</h2>
          <p className="text-sm text-secondary mt-0.5">
            Tùy chỉnh giao diện và mục tiêu học tập mỗi ngày.
          </p>
        </div>

        {/* Theme */}
        <div className="flex items-center justify-between gap-3 py-3 border-b border-[var(--rule)]">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-[var(--beak)]" />
            ) : (
              <Sun className="w-5 h-5 text-[var(--coral)]" />
            )}
            <div>
              <div className="text-[16px] font-medium text-primary">Giao diện</div>
              <div className="text-sm text-muted">
                {theme === 'dark' ? 'Cảnh đêm cực quang' : 'Cảnh ngày hồ thiên nga'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-glass-white px-4 text-[15px] cursor-pointer"
          >
            Đổi sang {theme === 'dark' ? 'sáng' : 'tối'}
          </button>
        </div>

        {/* Reduce motion */}
        <div className="flex items-center justify-between gap-3 py-3 border-b border-[var(--rule)]">
          <div className="flex items-center gap-3">
            {reduceMotion ? (
              <Pause className="w-5 h-5 text-[var(--coral)]" />
            ) : (
              <Play className="w-5 h-5 text-[var(--ok)]" />
            )}
            <div>
              <div className="text-[16px] font-medium text-primary">Chuyển động</div>
              <div className="text-sm text-muted">
                {reduceMotion ? 'Đang tắt hiệu ứng' : 'Đang bật mượt mà'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleReduceMotion}
            className="btn-glass-white px-4 text-[15px] cursor-pointer"
          >
            {reduceMotion ? 'Bật lại' : 'Tắt đi'}
          </button>
        </div>

        {/* Daily goal */}
        <div className="space-y-3 py-1">
          <div className="flex items-center gap-2.5">
            <Target className="w-5 h-5 text-[var(--coral)]" />
            <div>
              <div className="text-[16px] font-medium text-primary">Mục tiêu hôm nay</div>
              <div className="text-sm text-muted">Số câu muốn hoàn thành mỗi ngày</div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[10, 20, 30, 50].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeDailyGoal(g)}
                className={`min-h-[48px] rounded-[12px] border text-[16px] font-semibold cursor-pointer transition ${
                  dailyGoal === g
                    ? 'bg-[var(--coral)] border-[var(--coral)] text-white'
                    : 'bg-[var(--bg-subtle)] border-[var(--rule-strong)] text-primary'
                }`}
              >
                {g} câu
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
