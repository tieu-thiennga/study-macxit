import React from 'react';
import { Sparkles, Play, Trophy, UserPlus, BookOpenCheck, Cloud } from 'lucide-react';
import { ModalShell } from './GlassUI';
import { LocalAccount } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';

export function WelcomeModal({
  open,
  onClose,
  user,
  answeredCount,
  correctCount,
  totalCount,
  onStartPractice,
  onStartExam,
  onOpenAuth,
}: {
  open: boolean;
  onClose: () => void;
  user: LocalAccount | null;
  answeredCount: number;
  correctCount: number;
  totalCount: number;
  onStartPractice: () => void;
  onStartExam: () => void;
  onOpenAuth: () => void;
}) {
  const isReturning = answeredCount > 0;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/35 border border-white/40 mb-4">
          <Sparkles className="w-8 h-8 text-white" />
        </div>

        <span className="text-[11px] font-semibold tracking-widest uppercase text-sky-400 mb-1.5">
          Chào mừng đến với không gian ôn tập Liquid Glass
        </span>

        <h2 className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight">
          {user ? `Chào mừng ${user.name} quay lại!` : isReturning ? 'Chào mừng bạn quay lại!' : 'Xin chào, sẵn sàng chinh phục CNXHKH?'}
        </h2>

        <p className="text-sm text-secondary mt-2.5 max-w-md leading-relaxed">
          {isReturning
            ? `Bạn đã hoàn thành ${answeredCount}/${totalCount} câu hỏi (tỷ lệ đúng ${accuracy}%). Toàn bộ tiến độ đang được lưu tự động để bạn tiếp tục ngay!`
            : `Trọn bộ ${totalCount} câu hỏi trắc nghiệm Chương 5 – 6 – 7 bám sát giáo trình (tr. 46–81), kèm giải thích chi tiết và thẻ lý thuyết nhanh.`}
        </p>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-2.5 w-full mt-5">
          <div className="glass-pill rounded-2xl py-3 px-2">
            <div className="text-lg font-extrabold text-primary">{totalCount}</div>
            <div className="text-[11px] text-muted">Câu hỏi chuẩn</div>
          </div>
          <div className="glass-pill rounded-2xl py-3 px-2">
            <div className="text-lg font-extrabold text-sky-400">{answeredCount}</div>
            <div className="text-[11px] text-muted">Đã hoàn thành</div>
          </div>
          <div className="glass-pill rounded-2xl py-3 px-2">
            <div className="text-lg font-extrabold text-emerald-400">{accuracy}%</div>
            <div className="text-[11px] text-muted">Độ chính xác</div>
          </div>
        </div>

        {/* Sync hint */}
        <div className="mt-4 w-full flex items-center justify-center gap-2 text-xs text-muted bg-white/5 border border-white/10 rounded-xl px-3 py-2">
          <Cloud className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>
            {isSupabaseConfigured
              ? 'Đã bật đồng bộ đám mây Supabase — đăng nhập để đồng bộ tiến độ trên mọi thiết bị.'
              : 'Đang lưu tiến độ tự động trên trình duyệt (kèm Xuất/Nhập JSON để chuyển thiết bị).'}
          </span>
        </div>

        {/* CTA buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-5">
          <button
            onClick={() => {
              onClose();
              onStartPractice();
            }}
            className="glass-btn-primary rounded-2xl py-3 px-4 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            {isReturning ? 'Tiếp tục làm bài ngay' : 'Bắt đầu ôn tập'}
          </button>

          <button
            onClick={() => {
              onClose();
              onStartExam();
            }}
            className="glass-pill rounded-2xl py-3 px-4 font-semibold text-sm text-primary flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            Thi thử nhanh 50 câu
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-4 text-xs">
          {!user && (
            <button
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Đăng nhập / Tạo tài khoản
            </button>
          )}
          <span className="text-muted">•</span>
          <button
            onClick={onClose}
            className="text-secondary hover:text-primary font-medium flex items-center gap-1 cursor-pointer"
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            Xem trang tổng quan
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
