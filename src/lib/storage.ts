import { LocalAccount, SUBJECTS, StudyState, SubjectId } from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

const ACCOUNTS_KEY = 'cnxhkh_lg_accounts_v1';
const ACTIVE_USER_KEY = 'cnxhkh_lg_active_user_v1';
const CNXH_STATE_PREFIX = 'cnxhkh_lg_state_v1_'; // Preserve existing user progress!
const PLDC_STATE_PREFIX = 'pldc_state_v1_';
const THEME_KEY = 'cnxhkh_pastel_theme_v2';
const REDUCE_MOTION_KEY = 'study_reduce_motion_v1';
const DAILY_GOAL_KEY = 'study_daily_goal_v1';

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyState(subject: SubjectId = 'cnxh'): StudyState {
  return {
    answers: {},
    bookmarks: [],
    lastVisited: {
      questionId: SUBJECTS[subject].defaultQuestionId,
      chapter: 'all',
      section: 'all',
      difficulty: 'all',
      mode: 'practice',
      deck: 'all',
    },
    streak: { count: 0, lastStudyDate: null },
    dailyAnswered: {},
    examHistory: [],
    seenWelcome: false,
    updatedAt: new Date().toISOString(),
  };
}

export function getSavedTheme(): 'dark' | 'light' {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'light' || t === 'dark') return t;
  } catch { /* ignore */ }
  return 'light';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch { /* ignore */ }
}

export function getSavedReduceMotion(): boolean {
  try {
    const saved = localStorage.getItem(REDUCE_MOTION_KEY);
    if (saved === 'false') return false;
  } catch { /* ignore */ }
  // Default ON (animations & heavy blur OFF) so Study lab runs smoothly without lag on all devices
  return true;
}

export function saveReduceMotion(enabled: boolean): void {
  try {
    localStorage.setItem(REDUCE_MOTION_KEY, enabled ? 'true' : 'false');
  } catch { /* ignore */ }
}

export function getSavedDailyGoal(): number {
  try {
    const v = Number(localStorage.getItem(DAILY_GOAL_KEY));
    if (Number.isFinite(v) && v >= 5 && v <= 500) return Math.round(v);
  } catch { /* ignore */ }
  return 20;
}

export type SceneMode = 'auto' | 'morning' | 'noon' | 'afternoon' | 'night';
export type ActiveScene = 'morning' | 'noon' | 'afternoon' | 'night';

const SCENE_KEY = 'studylab_scene_v1';

export function resolveAutoScene(hour = new Date().getHours()): ActiveScene {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 18) return 'afternoon';
  return 'night';
}

export function getSavedScene(): SceneMode {
  try {
    const s = localStorage.getItem(SCENE_KEY);
    if (s === 'auto' || s === 'morning' || s === 'noon' || s === 'afternoon' || s === 'night') return s;
  } catch { /* ignore */ }
  return 'auto';
}

export function saveScene(mode: SceneMode): void {
  try {
    localStorage.setItem(SCENE_KEY, mode);
  } catch { /* ignore */ }
}

export function saveDailyGoal(goal: number): void {
  try {
    localStorage.setItem(DAILY_GOAL_KEY, String(Math.max(5, Math.min(500, Math.round(goal)))));
  } catch { /* ignore */ }
}

export async function hashPassword(pw: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cnxhkh_' + pw));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function getLocalAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccount[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: LocalAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch { /* ignore */ }
}

export function getActiveUser(): LocalAccount | null {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY);
    return raw ? (JSON.parse(raw) as LocalAccount) : null;
  } catch {
    return null;
  }
}

export function setActiveUser(user: LocalAccount | null): void {
  try {
    if (user) localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(ACTIVE_USER_KEY);
  } catch { /* ignore */ }
}

function stateKeyFor(userId: string | null, subject: SubjectId = 'cnxh'): string {
  const prefix = subject === 'pldc' ? PLDC_STATE_PREFIX : CNXH_STATE_PREFIX;
  return `${prefix}${userId || 'guest'}`;
}

export function loadLocalState(userId: string | null, subject: SubjectId = 'cnxh'): StudyState {
  const fallback = createEmptyState(subject);
  try {
    const raw = localStorage.getItem(stateKeyFor(userId, subject));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    return {
      ...fallback,
      ...parsed,
      lastVisited: {
        ...fallback.lastVisited,
        ...(parsed.lastVisited || {}),
      },
      streak: {
        ...fallback.streak,
        ...(parsed.streak || {}),
      },
      answers: parsed.answers || {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      dailyAnswered: parsed.dailyAnswered || {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return fallback;
  }
}

export function saveLocalState(userId: string | null, state: StudyState, subject: SubjectId = 'cnxh'): void {
  try {
    const payload = { ...state, updatedAt: new Date().toISOString() };
    localStorage.setItem(stateKeyFor(userId, subject), JSON.stringify(payload));
  } catch { /* ignore */ }
}

export function updateStreak(prev: StudyState['streak']): StudyState['streak'] {
  const today = todayISO();
  if (prev.lastStudyDate === today) return prev;
  if (prev.lastStudyDate) {
    const last = new Date(prev.lastStudyDate + 'T00:00:00');
    const cur = new Date(today + 'T00:00:00');
    const diffDays = Math.round((cur.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return { count: prev.count + 1, lastStudyDate: today };
  }
  return { count: 1, lastStudyDate: today };
}

export function mergeStudyStates(a: StudyState, b: StudyState): StudyState {
  const mergedAnswers = { ...a.answers };
  for (const [qid, att] of Object.entries(b.answers)) {
    const cur = mergedAnswers[qid];
    if (!cur || att.lastAnsweredAt > cur.lastAnsweredAt) {
      mergedAnswers[qid] = att;
    }
  }
  const mergedBookmarks = Array.from(new Set([...a.bookmarks, ...b.bookmarks]));
  const mergedDaily: Record<string, number> = { ...a.dailyAnswered };
  for (const [date, cnt] of Object.entries(b.dailyAnswered)) {
    mergedDaily[date] = Math.max(mergedDaily[date] || 0, cnt);
  }
  const examMap = new Map(a.examHistory.map((e) => [e.id, e]));
  for (const e of b.examHistory) examMap.set(e.id, e);
  const mergedExams = Array.from(examMap.values())
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
    .slice(0, 50);

  const newer = a.updatedAt >= b.updatedAt ? a : b;
  return {
    answers: mergedAnswers,
    bookmarks: mergedBookmarks,
    lastVisited: newer.lastVisited,
    streak: a.streak.count >= b.streak.count ? a.streak : b.streak,
    dailyAnswered: mergedDaily,
    examHistory: mergedExams,
    seenWelcome: a.seenWelcome || b.seenWelcome,
    updatedAt: new Date().toISOString(),
  };
}

// Single row per user_id (uuid) in public.user_study_state — keeps RLS & existing SQL 100% intact!
// CNXHKH stays at top level of state_json (backward compatible), PLĐC lives under state_json._pldc.
type CloudStatePayload = StudyState & { _pldc?: StudyState };

function extractSubjectState(raw: CloudStatePayload | null, subject: SubjectId): StudyState | null {
  if (!raw) return null;
  if (subject === 'pldc') return raw._pldc ?? null;
  const { _pldc: _ignored, ...cnxhOnly } = raw;
  void _ignored;
  return cnxhOnly as StudyState;
}

export async function pullCloudState(userId: string, subject: SubjectId = 'cnxh'): Promise<StudyState | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('user_study_state')
      .select('state_json')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data?.state_json) return null;
    return extractSubjectState(data.state_json as CloudStatePayload, subject);
  } catch {
    return null;
  }
}

export async function pushCloudBundle(
  userId: string,
  displayName: string,
  cnxhState: StudyState,
  pldcState: StudyState
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const now = new Date().toISOString();
    const payload: CloudStatePayload = {
      ...cnxhState,
      updatedAt: now,
      _pldc: { ...pldcState, updatedAt: now },
    };
    const { error } = await supabase.from('user_study_state').upsert({
      user_id: userId,
      display_name: displayName,
      state_json: payload,
      updated_at: now,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function pushCloudState(
  userId: string,
  displayName: string,
  state: StudyState,
  subject: SubjectId = 'cnxh'
): Promise<boolean> {
  const cnxhState = subject === 'cnxh' ? state : loadLocalState(userId, 'cnxh');
  const pldcState = subject === 'pldc' ? state : loadLocalState(userId, 'pldc');
  return pushCloudBundle(userId, displayName, cnxhState, pldcState);
}

export async function registerAccount(
  name: string,
  email: string,
  password: string,
  guestState: StudyState,
  subject: SubjectId = 'cnxh'
): Promise<{ user?: LocalAccount; state?: StudyState; error?: string; notice?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || 'Người học';
  if (!cleanEmail.includes('@')) return { error: 'Email không hợp lệ.' };
  if (password.length < 6) return { error: 'Mật khẩu tối thiểu 6 ký tự.' };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { display_name: cleanName } },
    });
    if (error) return { error: error.message };
    if (data.user) {
      const cloudUser: LocalAccount = {
        id: data.user.id,
        name: cleanName,
        email: cleanEmail,
        passwordHash: '',
        createdAt: new Date().toISOString(),
        isCloud: true,
      };
      if (data.session) {
        await pushCloudState(cloudUser.id, cleanName, guestState, subject);
        setActiveUser(cloudUser);
        saveLocalState(cloudUser.id, guestState, subject);
        return { user: cloudUser, state: guestState };
      }
      return { notice: 'Đã tạo tài khoản! Vui lòng kiểm tra email để xác nhận trước khi đăng nhập.' };
    }
  }

  const accounts = getLocalAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { error: 'Email này đã tồn tại trên trình duyệt.' };
  }
  const passwordHash = await hashPassword(password);
  const newUser: LocalAccount = {
    id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
    isCloud: false,
  };
  accounts.push(newUser);
  saveLocalAccounts(accounts);
  const merged = mergeStudyStates(createEmptyState(subject), guestState);
  saveLocalState(newUser.id, merged, subject);
  setActiveUser(newUser);
  return { user: newUser, state: merged };
}

export async function loginAccount(
  email: string,
  password: string,
  guestState: StudyState,
  subject: SubjectId = 'cnxh'
): Promise<{ user?: LocalAccount; state?: StudyState; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    if (error) return { error: 'Sai email hoặc mật khẩu (hoặc chưa xác nhận email).' };
    if (data.user) {
      const displayName = (data.user.user_metadata?.display_name as string) || cleanEmail.split('@')[0];
      const cloudUser: LocalAccount = {
        id: data.user.id,
        name: displayName,
        email: cleanEmail,
        passwordHash: '',
        createdAt: data.user.created_at || new Date().toISOString(),
        isCloud: true,
      };
      const cloudState = await pullCloudState(cloudUser.id, subject);
      const localState = loadLocalState(cloudUser.id, subject);
      const base = cloudState ? mergeStudyStates(localState, cloudState) : mergeStudyStates(localState, guestState);
      saveLocalState(cloudUser.id, base, subject);
      await pushCloudState(cloudUser.id, displayName, base, subject);
      setActiveUser(cloudUser);
      return { user: cloudUser, state: base };
    }
  }

  const accounts = getLocalAccounts();
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found) return { error: 'Không tìm thấy tài khoản với email này trên trình duyệt.' };
  const h = await hashPassword(password);
  if (h !== found.passwordHash) return { error: 'Mật khẩu chưa chính xác.' };
  const st = loadLocalState(found.id, subject);
  setActiveUser(found);
  return { user: found, state: st };
}

export async function logoutAccount(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
  }
  setActiveUser(null);
}
