import React, { useState, useRef } from 'react';
import {
  User,
  LogOut,
  Cloud,
  HardDrive,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Mail,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { ModalShell } from './GlassUI';
import { LocalAccount, SUBJECTS, StudyState, SubjectId } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import { loginAccount, registerAccount, logoutAccount } from '../lib/storage';

export function AuthModal({
  open,
  onClose,
  user,
  subject,
  state,
  onAuthChange,
  onImportState,
  onManualSync,
}: {
  open: boolean;
  onClose: () => void;
  user: LocalAccount | null;
  subject: SubjectId;
  state: StudyState;
  onAuthChange: (user: LocalAccount | null, nextState?: StudyState) => void;
  onImportState: (imported: StudyState) => void;
  onManualSync: () => Promise<boolean>;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const resetMessages = () => {
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await registerAccount(name, email, password, state, subject);
        if (res.error) setError(res.error);
        else if (res.notice) setNotice(res.notice);
        else if (res.user) {
          onAuthChange(res.user, res.state);
          setNotice('Tạo tài khoản và đồng bộ tiến độ thành công!');
          setPassword('');
        }
      } else {
        const res = await loginAccount(email, password, state, subject);
        if (res.error) setError(res.error);
        else if (res.user) {
          onAuthChange(res.user, res.state);
          setNotice('Đăng nhập thành công!');
          setPassword('');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    resetMessages();
    await logoutAccount();
    onAuthChange(null);
    setNotice('Đã đăng xuất (bạn vẫn có thể dùng chế độ Khách).');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${subject}-tiendo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Đã xuất file JSON tiến độ môn ${SUBJECTS[subject].shortName}!`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    resetMessages();
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudyState;
        if (!parsed || typeof parsed.answers !== 'object') {
          setError('File JSON không đúng định dạng tiến độ.');
          return;
        }
        onImportState(parsed);
        setNotice('Đã nhập và gộp tiến độ học thành công!');
      } catch {
        setError('Không đọc được file JSON. Hãy kiểm tra lại.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCloudSyncClick = async () => {
    resetMessages();
    setSyncing(true);
    const ok = await onManualSync();
    setSyncing(false);
    if (ok) setNotice('Đã đồng bộ tiến độ lên đám mây Supabase!');
    else setError('Không thể đồng bộ lúc này. Hãy kiểm tra kết nối hoặc cấu hình Supabase.');
  };

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="mb-4">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center border border-white/30">
            <User className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-primary leading-tight">
              {user ? 'Tài khoản & Đồng bộ' : 'Đăng nhập / Tạo tài khoản'}
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] text-muted mt-0.5">
              {isSupabaseConfigured ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Supabase Cloud đang bật (đồng bộ đa thiết bị)</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-sky-400" />
                  <span>Lưu cục bộ (localStorage) + Xuất/Nhập JSON</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3 py-2 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {user ? (
        <div className="space-y-4">
          <div className="glass-pill rounded-2xl p-4">
            <div className="text-sm font-bold text-primary">{user.name}</div>
            <div className="text-xs text-muted mt-0.5">{user.email}</div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-medium">
                {user.isCloud ? 'Tài khoản Cloud' : 'Tài khoản cục bộ'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-medium">
                {Object.keys(state.answers).length} câu đã làm
              </span>
            </div>
          </div>

          {user.isCloud && isSupabaseConfigured && (
            <button
              onClick={handleCloudSyncClick}
              disabled={syncing}
              className="w-full glass-btn-primary rounded-2xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay lên đám mây'}
            </button>
          )}

          <button
            onClick={handleLogout}
            className="w-full glass-pill rounded-2xl py-2.5 text-sm font-semibold text-rose-400 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/15 border border-white/10 mb-4">
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  resetMessages();
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  mode === tab
                    ? 'bg-white/20 text-primary shadow-sm border border-white/25'
                    : 'text-muted hover:text-primary'
                }`}
              >
                {tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div>
                <label className="text-xs text-secondary font-medium mb-1 block">Tên hiển thị</label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Minh Anh"
                    className="glass-input w-full rounded-xl pl-10 pr-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="text-xs text-secondary font-medium mb-1 block">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="glass-input w-full rounded-xl pl-10 pr-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-secondary font-medium mb-1 block">Mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="glass-input w-full rounded-xl pl-10 pr-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full glass-btn-primary rounded-2xl py-2.5 text-sm font-semibold mt-1 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký & lưu thành tích'}
            </button>
          </form>
        </>
      )}

      {/* Backup / Restore section for effortless cross-device transfer */}
      <div className="mt-5 pt-4 border-t border-white/15">
        <div className="text-xs font-semibold text-secondary mb-2">
          Sao lưu & Chuyển tiến độ giữa các thiết bị (JSON)
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="glass-pill rounded-xl py-2 px-3 text-xs font-semibold text-primary flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            Xuất JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="glass-pill rounded-xl py-2 px-3 text-xs font-semibold text-primary flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            Nhập JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
        </div>
        {!isSupabaseConfigured && (
          <p className="text-[11px] text-muted mt-2.5 leading-relaxed">
            Mẹo: Khi deploy trên Vercel, thêm 2 biến môi trường <code className="text-sky-400">VITE_SUPABASE_URL</code> và{' '}
            <code className="text-sky-400">VITE_SUPABASE_ANON_KEY</code> (xem <code className="text-sky-400">README.md</code>) để tự động đồng bộ tài khoản trên mọi máy.
          </p>
        )}
      </div>
    </ModalShell>
  );
}
