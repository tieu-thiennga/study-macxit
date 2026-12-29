import React from 'react';
import { Sparkles, Scale, UserPlus, BookOpenCheck, Cloud } from 'lucide-react';
import { ModalShell } from './GlassUI';
import { LocalAccount, SubjectId } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'Chào buổi sáng';
  if (h >= 11 && h < 14) return 'Chào buổi trưa';
  if (h >= 14 && h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function WelcomeModal({
  open,
  onClose,
  user,
  cnxhTotal,
  pldcTotal,
  totalAnswered,
  totalCorrect,
  onEnterSubject,
  onOpenAuth,
}: {
  open: boolean;
  onClose: () => void;
  user: LocalAccount | null;
  cnxhTotal: number;
  pldcTotal: number;
  totalAnswered: number;
  totalCorrect: number;
  onEnterSubject: (subject: SubjectId) => void;
  onOpenAuth: () => void;
}) {
  const combinedTotal = cnxhTotal + pldcTotal;
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center -space-x-3 mb-4">
          <div className="w-14 h-14 rounded-full clay-sphere-peach flex items-center justify-center ring-2 ring-white/80">
            <Sparkles className="w-6 h-6 text-[#9a4722]" />
          </div>
          <div className="w-14 h-14 rounded-full clay-sphere-indigo flex items-center justify-center ring-2 ring-white/80">
            <Scale className="w-6 h-6 text-[#2f45a8]" />
          </div>
        </div>

        <span className="text-[11px] font-bold tracking-widest uppercase text-ch-6 mb-1.5">
          Version 2.0 • Bento Studio • 2 Môn học
        </span>

        <h2 className="text-2xl md:text-[28px] font-extrabold text-primary tracking-tight leading-snug">
          {getTimeGreeting()}, chào mừng đến với góc học tập của Tiểu Thiên Nga!
        </h2>

        <p className="text-sm text-secondary mt-2.5 max-w-md leading-relaxed">
          Nay đã có <strong>2 môn học</strong> trong cùng một studio: <strong>Chủ nghĩa Xã hội Khoa học</strong> ({cnxhTotal} câu) và <strong>Pháp luật Đại cương</strong> ({pldcTotal} câu), kèm bộ đề thi mẫu &amp; lý thuyết tóm tắt.
        </p>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-2.5 w-full mt-5">
          <div className="glass-pill rounded-2xl py-3 px-2">
            <div className="text-lg font-extrabold text-primary">{combinedTotal}</div>
            <div className="text-[11px] text-muted">Tổng câu hỏi</div>
          </div>
          <div className="glass-pill rounded-2xl py-3 px-2">
            <div className="text-lg font-extrabold text-sky-400">{totalAnswered}</div>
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
              ? 'Đã bật đồng bộ đám mây Supabase — đăng nhập để đồng bộ cả 2 môn trên mọi thiết bị.'
              : 'Đang lưu tiến độ tự động tách riêng từng môn trên trình duyệt (kèm Xuất/Nhập JSON).'}
          </span>
        </div>

        {/* Direct Subject CTA buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-5">
          <button
            onClick={() => {
              onClose();
              onEnterSubject('cnxh');
            }}
            className="rounded-2xl py-3 px-4 font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer shadow-md transition hover:-translate-y-0.5"
            style={{
              background: 'linear-gradient(135deg, #dc7d62 0%, #c86d91 54%, #8d6ec9 100%)',
            }}
          >
            <Sparkles className="w-4 h-4" />
            Vào môn CNXHKH
          </button>

          <button
            onClick={() => {
              onClose();
              onEnterSubject('pldc');
            }}
            className="rounded-2xl py-3 px-4 font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer shadow-md transition hover:-translate-y-0.5"
            style={{
              background: 'linear-gradient(135deg, #4d67d6 0%, #5b63c8 52%, #2f8f83 100%)',
            }}
          >
            <Scale className="w-4 h-4" />
            Vào môn Pháp luật ĐC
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
          {!user && <span className="text-muted">•</span>}
          <button
            onClick={onClose}
            className="text-secondary hover:text-primary font-medium flex items-center gap-1 cursor-pointer"
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            Xem trang chủ 2 môn
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
