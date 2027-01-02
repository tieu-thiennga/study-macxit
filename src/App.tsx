import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookCheck,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  Home,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import sunsetLakeUrl from './assets/sunset-lake.jpg';
import {
  ActiveTab,
  ChapterNumber,
  ExamRecord,
  LocalAccount,
  Question,
  StudyState,
  SubjectId,
} from './types';
import {
  ALL_DATA_ERRORS,
  CNXH_DATA,
  PLDC_DATA,
  SUBJECT_DATA_MAP,
} from './lib/questionLoader';
import {
  createEmptyState,
  getActiveUser,
  getSavedDailyGoal,
  getSavedReduceMotion,
  getSavedTheme,
  loadLocalState,
  mergeStudyStates,
  pullCloudState,
  pushCloudState,
  saveDailyGoal,
  saveLocalState,
  saveReduceMotion,
  saveTheme,
  todayISO,
  updateStreak,
} from './lib/storage';
import { isSupabaseConfigured } from './lib/supabase';
import { SubjectHubView } from './components/SubjectHubView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { TheoryView } from './components/TheoryView';
import { LectureView } from './components/LectureView';
import { StatsView } from './components/StatsView';
import { AuthModal } from './components/AuthModal';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';
import { IntroReveal } from './components/IntroReveal';
import { TheoryDrawer } from './components/TheoryDrawer';
import { ModalShell } from './components/GlassUI';
import { SwanMascot } from './components/SwanMascot';

const QUESTION_LOOKUP = new Map<string, Question>(
  [...CNXH_DATA.questions, ...PLDC_DATA.questions].map((q) => [q.id, q])
);

const MOBILE_BOTTOM_NAV: {
  id: 'hub' | 'practice' | 'exam' | 'theory' | 'more';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'hub', label: 'Trang chủ', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: FileText },
  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
  { id: 'more', label: 'Thêm', icon: MoreHorizontal },
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getSavedTheme());
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => getSavedReduceMotion());
  const [dailyGoal, setDailyGoal] = useState<number>(() => getSavedDailyGoal());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [user, setUser] = useState<LocalAccount | null>(() => getActiveUser());
  const [subject, setSubject] = useState<SubjectId>('cnxh');
  const [states, setStates] = useState<Record<SubjectId, StudyState>>(() => {
    const uid = getActiveUser()?.id ?? null;
    return {
      cnxh: loadLocalState(uid, 'cnxh'),
      pldc: loadLocalState(uid, 'pldc'),
    };
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('hub');
  const [isTakingExam, setIsTakingExam] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [theorySection, setTheorySection] = useState<string | null>(null);
  const [autoStartExam, setAutoStartExam] = useState<number | null>(null);
  const [leaveWarnOpen, setLeaveWarnOpen] = useState(false);

  const pushTimerRef = useRef<number | null>(null);
  const allowLeaveRef = useRef(false);
  const guardPushedRef = useRef(false);

  const currentData = SUBJECT_DATA_MAP[subject];
  const currentState = states[subject];

  // Sync theme, reduce-motion, dailyGoal & meta theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#16100E' : '#B9705F');
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
    saveReduceMotion(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    saveDailyGoal(dailyGoal);
  }, [dailyGoal]);

  // Global Ctrl/Cmd + K shortcut for instant question search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Pull cloud states for both subjects if signed in with Supabase
  useEffect(() => {
    if (!user?.isCloud || !isSupabaseConfigured) return;
    let cancelled = false;
    Promise.all([pullCloudState(user.id, 'cnxh'), pullCloudState(user.id, 'pldc')]).then(
      ([cnxhCloud, pldcCloud]) => {
        if (cancelled) return;
        setStates((prev) => {
          const nextCnxh = cnxhCloud ? mergeStudyStates(prev.cnxh, cnxhCloud) : prev.cnxh;
          const nextPldc = pldcCloud ? mergeStudyStates(prev.pldc, pldcCloud) : prev.pldc;
          if (cnxhCloud) saveLocalState(user.id, nextCnxh, 'cnxh');
          if (pldcCloud) saveLocalState(user.id, nextPldc, 'pldc');
          return { cnxh: nextCnxh, pldc: nextPldc };
        });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.isCloud]);

  // Accidental reload / back-swipe guard
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  useEffect(() => {
    if (!guardPushedRef.current) {
      window.history.pushState({ studyGuard: true }, '', window.location.href);
      guardPushedRef.current = true;
    }
    const onPopState = () => {
      if (allowLeaveRef.current) return;
      window.history.pushState({ studyGuard: true }, '', window.location.href);
      setLeaveWarnOpen(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const persistState = useCallback(
    (targetSubject: SubjectId, updater: (prev: StudyState) => StudyState) => {
      setStates((prevAll) => {
        const next = { ...updater(prevAll[targetSubject]), updatedAt: new Date().toISOString() };
        saveLocalState(user?.id ?? null, next, targetSubject);
        if (user?.isCloud && isSupabaseConfigured) {
          if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
          pushTimerRef.current = window.setTimeout(() => {
            pushCloudState(user.id, user.name, next, targetSubject);
          }, 1200);
        }
        return { ...prevAll, [targetSubject]: next };
      });
    },
    [user]
  );

  const handleSelectAnswer = useCallback(
    (q: Question, selectedIndex: number) => {
      const isCorrect = selectedIndex === q.answerIndex;
      const today = todayISO();
      persistState(subject, (prev) => {
        const prevAtt = prev.answers[q.id];
        return {
          ...prev,
          answers: {
            ...prev.answers,
            [q.id]: {
              selectedIndex,
              isCorrect,
              attempts: (prevAtt?.attempts || 0) + 1,
              lastAnsweredAt: new Date().toISOString(),
            },
          },
          streak: updateStreak(prev.streak),
          dailyAnswered: {
            ...prev.dailyAnswered,
            [today]: (prev.dailyAnswered[today] || 0) + (prevAtt ? 0 : 1),
          },
          lastVisited: { ...prev.lastVisited, questionId: q.id },
        };
      });
    },
    [persistState, subject]
  );

  const handleToggleBookmark = useCallback(
    (qid: string) => {
      persistState(subject, (prev) => {
        const has = prev.bookmarks.includes(qid);
        return {
          ...prev,
          bookmarks: has ? prev.bookmarks.filter((id) => id !== qid) : [...prev.bookmarks, qid],
        };
      });
    },
    [persistState, subject]
  );

  const handleUpdateFilter = useCallback(
    (patch: Partial<StudyState['lastVisited']>) => {
      persistState(subject, (prev) => ({
        ...prev,
        lastVisited: { ...prev.lastVisited, ...patch },
      }));
    },
    [persistState, subject]
  );

  const handleFinishExam = useCallback(
    (rec: ExamRecord, detailAnswers: Record<string, number>) => {
      const today = todayISO();
      persistState(subject, (prev) => {
        const nextAnswers = { ...prev.answers };
        let newCount = 0;
        for (const [qid, sel] of Object.entries(detailAnswers)) {
          const q = QUESTION_LOOKUP.get(qid);
          if (!q) continue;
          const prevAtt = nextAnswers[qid];
          if (!prevAtt) newCount += 1;
          nextAnswers[qid] = {
            selectedIndex: sel,
            isCorrect: sel === q.answerIndex,
            attempts: (prevAtt?.attempts || 0) + 1,
            lastAnsweredAt: new Date().toISOString(),
          };
        }
        return {
          ...prev,
          answers: nextAnswers,
          streak: updateStreak(prev.streak),
          dailyAnswered: {
            ...prev.dailyAnswered,
            [today]: (prev.dailyAnswered[today] || 0) + newCount,
          },
          examHistory: [rec, ...prev.examHistory].slice(0, 50),
        };
      });
    },
    [persistState, subject]
  );

  const handleAuthChange = (nextUser: LocalAccount | null, nextState?: StudyState) => {
    setUser(nextUser);
    const uid = nextUser?.id ?? null;
    setStates({
      cnxh: subject === 'cnxh' && nextState ? nextState : loadLocalState(uid, 'cnxh'),
      pldc: subject === 'pldc' && nextState ? nextState : loadLocalState(uid, 'pldc'),
    });
  };

  const handleImportState = (imported: StudyState) => {
    persistState(subject, (prev) => mergeStudyStates(prev, imported));
  };

  const handleResetAll = () => {
    const empty = createEmptyState(subject);
    empty.seenWelcome = true;
    saveLocalState(user?.id ?? null, empty, subject);
    setStates((prev) => ({ ...prev, [subject]: empty }));
    if (user?.isCloud && isSupabaseConfigured) {
      pushCloudState(user.id, user.name, empty, subject);
    }
  };

  const handleResetChapter = (ch: ChapterNumber) => {
    const chIds = new Set(currentData.questions.filter((q) => q.chapter === ch).map((q) => q.id));
    persistState(subject, (prev) => {
      const nextAns = { ...prev.answers };
      for (const id of chIds) delete nextAns[id];
      return {
        ...prev,
        answers: nextAns,
        bookmarks: prev.bookmarks.filter((id) => !chIds.has(id)),
      };
    });
  };

  const goTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMoreOpen(false);
    if (tab !== 'exam') setIsTakingExam(false);
    window.scrollTo({ top: 0 });
  };

  const openSubject = (nextSubject: SubjectId, tab: ActiveTab = 'practice') => {
    setSubject(nextSubject);
    if (tab === 'practice') {
      persistState(nextSubject, (prev) => ({
        ...prev,
        lastVisited: { ...prev.lastVisited, mode: 'practice' },
      }));
    }
    goTab(tab);
  };

  const openPracticeMode = (targetSubject: SubjectId, mode: 'review_wrong' | 'bookmarks') => {
    setSubject(targetSubject);
    persistState(targetSubject, (prev) => ({
      ...prev,
      lastVisited: {
        ...prev.lastVisited,
        chapter: 'all',
        section: 'all',
        deck: 'all',
        difficulty: 'all',
        mode,
        questionId: null,
      },
    }));
    goTab('practice');
  };

  const handleContinueLast = () => {
    const pldcDone = Object.keys(states.pldc.answers).length;
    const target: SubjectId =
      states.pldc.updatedAt > states.cnxh.updatedAt && pldcDone > 0 ? 'pldc' : 'cnxh';
    setSubject(target);
    persistState(target, (prev) => ({
      ...prev,
      lastVisited: { ...prev.lastVisited, mode: 'practice' },
    }));
    goTab('practice');
  };

  const handleSearchPick = (pickedSubject: SubjectId, q: Question) => {
    setSubject(pickedSubject);
    persistState(pickedSubject, (prev) => ({
      ...prev,
      lastVisited: {
        ...prev.lastVisited,
        chapter: 'all',
        section: 'all',
        deck: 'all',
        difficulty: 'all',
        mode: 'practice',
        questionId: q.id,
      },
    }));
    goTab('practice');
  };

  const wrongTotal =
    CNXH_DATA.questions.filter((q) => states.cnxh.answers[q.id] && !states.cnxh.answers[q.id].isCorrect).length +
    PLDC_DATA.questions.filter((q) => states.pldc.answers[q.id] && !states.pldc.answers[q.id].isCorrect).length;

  const savedTotal = states.cnxh.bookmarks.length + states.pldc.bookmarks.length;

  // Hide mobile bottom navigation bar while actively practicing or taking an exam
  const hideMobileBottomNav = activeTab === 'practice' || (activeTab === 'exam' && isTakingExam);

  // Determine which sidebar pill is active (white pill!)
  const activeSidebarKey =
    activeTab === 'hub' || activeTab === 'home'
      ? 'hub'
      : activeTab === 'practice' && currentState.lastVisited.mode === 'review_wrong'
      ? 'wrong'
      : activeTab === 'practice' && currentState.lastVisited.mode === 'bookmarks'
      ? 'saved'
      : activeTab === 'practice'
      ? subject
      : activeTab === 'exam'
      ? 'exam'
      : activeTab === 'theory'
      ? 'theory'
      : activeTab === 'lecture'
      ? 'lecture'
      : activeTab === 'stats'
      ? 'stats'
      : 'hub';

  const sidebarNavItems: {
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    onClick: () => void;
  }[] = [
    { key: 'hub', label: 'Trang chủ', icon: Home, onClick: () => goTab('hub') },
    { key: 'cnxh', label: 'CNXHKH', icon: Sparkles, onClick: () => openSubject('cnxh', 'practice') },
    { key: 'pldc', label: 'PLĐC', icon: Scale, onClick: () => openSubject('pldc', 'practice') },
    { key: 'exam', label: 'Thi thử', icon: FileText, onClick: () => goTab('exam') },
    { key: 'theory', label: 'Lý thuyết', icon: BookOpen, onClick: () => goTab('theory') },
    { key: 'lecture', label: 'Bài giảng', icon: GraduationCap, onClick: () => openSubject('pldc', 'lecture') },
    {
      key: 'wrong',
      label: 'Câu sai',
      icon: RotateCcw,
      badge: wrongTotal > 0 ? wrongTotal : undefined,
      onClick: () => openPracticeMode(subject, 'review_wrong'),
    },
    {
      key: 'saved',
      label: 'Câu đã lưu',
      icon: Bookmark,
      badge: savedTotal > 0 ? savedTotal : undefined,
      onClick: () => openPracticeMode(subject, 'bookmarks'),
    },
    {
      key: 'settings',
      label: 'Cài đặt',
      icon: Settings,
      onClick: () => setSettingsOpen(true),
    },
  ];

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      {/* First-visit-per-session circular iris reveal (< 1.5s) */}
      <IntroReveal reduceMotion={reduceMotion} />

      {/* Blurred sunset lake fixed backdrop */}
      <div
        aria-hidden="true"
        className="sunset-backdrop"
        style={{ backgroundImage: `url(${sunsetLakeUrl})` }}
      />
      <div aria-hidden="true" className="sunset-backdrop-scrim" />

      {/* Full-viewport 28px Warm Glass shell on desktop (no cramped max-width gutters) */}
      <div className="relative z-10 min-h-screen lg:p-2.5 flex flex-col">
        <div className="warm-shell flex-1 flex w-full lg:p-3 lg:gap-4 min-h-screen lg:min-h-[calc(100vh-20px)]">
          {/* ================= DESKTOP COLLAPSIBLE ROSEWOOD SIDEBAR (#B9705F) ================= */}
          <aside
            aria-label="Menu chính"
            className={`hidden lg:flex flex-col justify-between sticky top-5 h-[calc(100vh-44px)] p-3.5 rosewood-sidebar shrink-0 transition-[width] duration-300 ease-out z-30 ${
              sidebarOpen ? 'w-[244px]' : 'w-[80px]'
            }`}
          >
            {/* Collapse toggle circle */}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
              className="absolute -right-3 top-7 w-7 h-7 rounded-full bg-white text-[#1C1514] border border-black/10 flex items-center justify-center shadow-md cursor-pointer hover:scale-105 transition"
            >
              {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            <div className="space-y-4 min-w-0">
              {/* Brand logo */}
              <button
                type="button"
                onClick={() => goTab('hub')}
                className={`flex items-center gap-2.5 w-full px-1 py-0.5 cursor-pointer ${
                  sidebarOpen ? '' : 'justify-center'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                  <SwanMascot mood="logo" size={28} />
                </div>
                {sidebarOpen && (
                  <div className="text-left leading-tight min-w-0">
                    <div className="text-[15px] font-bold text-white truncate">
                      Tiểu Thiên Nga
                    </div>
                    <div className="text-[12px] text-white/80 truncate">
                      Góc học tập
                    </div>
                  </div>
                )}
              </button>

              {/* Search box (Ctrl/⌘ K) */}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Tìm câu hỏi (Ctrl/Cmd K)"
                className={`w-full min-h-[42px] rounded-full bg-white/18 hover:bg-white/25 border border-white/24 text-white/90 text-[13px] flex items-center transition cursor-pointer ${
                  sidebarOpen ? 'px-3.5 justify-between gap-2' : 'justify-center px-0'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Search className="w-4 h-4 shrink-0" />
                  {sidebarOpen && <span className="truncate">Tìm câu hỏi...</span>}
                </span>
                {sidebarOpen && (
                  <kbd className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-white/20 text-white shrink-0">
                    ⌘K
                  </kbd>
                )}
              </button>

              {/* Navigation links — active item is a crisp WHITE PILL */}
              <nav className="space-y-1">
                {sidebarNavItems.map(({ key, label, icon: Icon, badge, onClick }) => {
                  const active = activeSidebarKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={onClick}
                      title={sidebarOpen ? undefined : label}
                      className={`w-full min-h-[44px] px-3.5 rounded-full flex items-center gap-3 text-[15px] cursor-pointer transition ${
                        sidebarOpen ? 'justify-between' : 'justify-center px-0'
                      } ${
                        active
                          ? 'bg-white text-[#1C1514] font-semibold shadow-sm'
                          : 'text-white/92 hover:bg-white/14 font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3 min-w-0">
                        <Icon className="w-[18px] h-[18px] shrink-0" />
                        {sidebarOpen && <span className="truncate">{label}</span>}
                      </span>
                      {sidebarOpen && badge !== undefined && (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                            active
                              ? 'bg-[#D9493C]/14 text-[#B53529]'
                              : 'bg-white/20 text-white'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Account button at bottom */}
            <div className="pt-3 border-t border-white/20 space-y-1.5">
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                title={user ? user.name : 'Tài khoản'}
                className={`w-full min-h-[48px] px-3 rounded-full bg-black/18 hover:bg-black/26 flex items-center gap-2.5 text-[14px] font-medium text-white cursor-pointer transition ${
                  sidebarOpen ? '' : 'justify-center px-0'
                }`}
              >
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                {sidebarOpen && (
                  <div className="text-left min-w-0 leading-tight">
                    <div className="truncate font-semibold">{user ? user.name : 'Đăng nhập'}</div>
                    <div className="text-[11px] text-white/75 truncate">
                      {user?.isCloud ? 'Đồng bộ tự động' : 'Lưu trên máy'}
                    </div>
                  </div>
                )}
              </button>
            </div>
          </aside>

          {/* ================= MAIN SCROLL AREA ================= */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Mobile Slim Top Header */}
            <header className="lg:hidden sticky top-0 z-30 bg-[var(--cream)]/92 backdrop-blur-md border-b border-[var(--rule)] px-3.5 h-14 flex items-center justify-between gap-2">
              {hideMobileBottomNav ? (
                <button
                  type="button"
                  onClick={() => goTab('hub')}
                  className="min-h-[48px] pr-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-primary cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>{currentData.shortName}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goTab('hub')}
                  className="min-h-[48px] inline-flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm">
                    <SwanMascot mood="logo" size={22} />
                  </div>
                  <span className="text-[16px] font-bold text-primary whitespace-nowrap">
                    Tiểu Thiên Nga
                  </span>
                </button>
              )}

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Tìm câu hỏi"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-primary cursor-pointer"
                >
                  <Search className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  aria-label="Đổi giao diện sáng tối"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-primary cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-5 h-5 text-[var(--beak)]" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                </button>
              </div>
            </header>

            {/* Data validation alert (only shown if JSON has an error!) */}
            {ALL_DATA_ERRORS.length > 0 && (
              <div
                role="alert"
                className="mx-3.5 mt-3 p-4 rounded-[14px] bg-[var(--err-bg)] border border-[var(--err)] text-[var(--err-text)] text-sm space-y-1"
              >
                <div className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Phát hiện {ALL_DATA_ERRORS.length} lỗi trong file đề JSON (xem HUONG_DAN.md)
                </div>
                <ul className="list-disc pl-5 text-xs space-y-0.5">
                  {ALL_DATA_ERRORS.slice(0, 5).map((e, i) => (
                    <li key={i}>
                      <strong>{e.file}:</strong> {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Main View Container */}
            <main
              className={`flex-1 w-full px-3.5 sm:px-5 lg:px-3 xl:px-5 pt-4 lg:pt-3 ${
                hideMobileBottomNav ? 'pb-6' : 'pb-24 lg:pb-6'
              }`}
            >
              {/* Quick 2-subject switcher (always visible on Luyện tập, Thi thử chooser, Lý thuyết, Lịch sử; hidden during active exam) */}
              {activeTab !== 'hub' &&
                activeTab !== 'home' &&
                !(activeTab === 'exam' && isTakingExam) && (
                  <div
                    role="tablist"
                    aria-label="Chọn môn học"
                    className={`mb-3.5 p-1 rounded-full warm-card-opaque grid grid-cols-2 gap-1 ${
                      activeTab === 'practice' || activeTab === 'exam'
                        ? 'max-w-[720px] mx-auto'
                        : 'max-w-md'
                    }`}
                  >
                    {(['cnxh', 'pldc'] as SubjectId[]).map((sid) => {
                      const data = SUBJECT_DATA_MAP[sid];
                      const active = subject === sid;
                      return (
                        <button
                          key={sid}
                          role="tab"
                          aria-selected={active}
                          type="button"
                          onClick={() => setSubject(sid)}
                          className={`min-h-[48px] px-3 rounded-full text-[16px] font-semibold cursor-pointer transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            active
                              ? 'bg-[var(--coral)] text-white shadow-sm'
                              : 'text-secondary hover:text-primary'
                          }`}
                        >
                          <span>{data.shortName}</span>
                          <span
                            className={`text-[13px] font-medium tabular-nums ${
                              active ? 'text-white/85' : 'text-muted'
                            }`}
                          >
                            ({data.questions.length})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeTab}-${subject}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.18 }}
                >
                  {(activeTab === 'hub' || activeTab === 'home') && (
                    <SubjectHubView
                      cnxhData={CNXH_DATA}
                      pldcData={PLDC_DATA}
                      states={states}
                      reduceMotion={reduceMotion}
                      userName={user?.name ?? null}
                      dailyGoal={dailyGoal}
                      onContinueLast={handleContinueLast}
                      onOpenWrongReview={(sub) => openPracticeMode(sub, 'review_wrong')}
                      onOpenHistory={() => goTab('stats')}
                      onQuickExam={(sub) => {
                        setSubject(sub);
                        goTab('exam');
                      }}
                      onSelectSubject={(sub, tab) => openSubject(sub, tab)}
                    />
                  )}

                  {activeTab === 'practice' && (
                    <PracticeView
                      subjectData={currentData}
                      state={currentState}
                      reduceMotion={reduceMotion}
                      onSelectAnswer={handleSelectAnswer}
                      onToggleBookmark={handleToggleBookmark}
                      onUpdateFilter={handleUpdateFilter}
                      onOpenTheory={(code) => setTheorySection(code)}
                    />
                  )}

                  {activeTab === 'exam' && (
                    <ExamView
                      subjectData={currentData}
                      reduceMotion={reduceMotion}
                      autoStartCount={autoStartExam}
                      onClearAutoStart={() => setAutoStartExam(null)}
                      onFinishExam={handleFinishExam}
                      onOpenTheory={(code) => setTheorySection(code)}
                      onActiveChange={setIsTakingExam}
                    />
                  )}

                  {activeTab === 'theory' && (
                    <TheoryView
                      subjectData={currentData}
                      onOpenLecture={() => goTab('lecture')}
                      onPracticeSection={(ch, sec) => {
                        const first = currentData.questions.find(
                          (q) => q.chapter === ch && (subject === 'pldc' ? true : q.section === sec)
                        );
                        handleUpdateFilter({
                          chapter: ch,
                          section: subject === 'pldc' ? 'all' : sec,
                          deck: 'all',
                          difficulty: 'all',
                          mode: 'practice',
                          questionId: first?.id ?? null,
                        });
                        goTab('practice');
                      }}
                    />
                  )}

                  {activeTab === 'lecture' && (
                    <LectureView
                      subjectData={currentData}
                      onOpenTheory={() => goTab('theory')}
                      onSwitchSubject={(sub) => {
                        setSubject(sub);
                        goTab('lecture');
                      }}
                      onPracticeChapter={(ch) => {
                        // Map UFM lecture chapters (1..6) to PLĐC question bank chapters
                        const mappedCh =
                          subject === 'pldc'
                            ? ch === 1
                              ? 1
                              : ch === 2
                              ? 3
                              : 6
                            : ch;
                        const first = currentData.questions.find((q) => q.chapter === mappedCh);
                        handleUpdateFilter({
                          chapter: mappedCh,
                          section: 'all',
                          deck: 'all',
                          difficulty: 'all',
                          mode: 'practice',
                          questionId: first?.id ?? null,
                        });
                        goTab('practice');
                      }}
                    />
                  )}

                  {activeTab === 'stats' && (
                    <StatsView
                      subjectData={currentData}
                      state={currentState}
                      reduceMotion={reduceMotion}
                      onResetAll={handleResetAll}
                      onResetChapter={handleResetChapter}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </div>

      {/* ================= MOBILE BOTTOM NAV (5 tabs strictly, hidden in Practice/Exam!) ================= */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="Điều hướng chính"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-paper-solid)]/96 backdrop-blur-md border-t border-[var(--rule-strong)] px-1.5 pt-1.5 pb-safe grid grid-cols-5 gap-0.5"
          style={{ boxShadow: '0 -6px 20px rgba(48, 22, 16, 0.10)' }}
        >
          {MOBILE_BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
            const active =
              id === 'more'
                ? moreOpen || activeTab === 'stats'
                : activeTab === id || (id === 'hub' && activeTab === 'home');
            return (
              <button
                key={id}
                type="button"
                onClick={() => (id === 'more' ? setMoreOpen(true) : goTab(id))}
                className={`min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
                  active
                    ? 'chip-info font-semibold'
                    : 'text-muted'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* ================= MOBILE "THÊM" BOTTOM SHEET ================= */}
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            className="lg:hidden fixed inset-0 z-50 flex items-end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <div
              className="absolute inset-0 bg-[#15100F]/45"
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              className="relative z-10 w-full rounded-t-[24px] bg-[var(--bg-paper-solid)] border-t border-[var(--rule-strong)] px-4 pt-3 pb-safe max-h-[85vh] overflow-y-auto shadow-2xl"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            >
              <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
              <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <h2 className="text-[18px] font-bold text-primary">Tiện ích khác</h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Đóng"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-secondary cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSearchOpen(true);
                  }}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <Search className="w-5 h-5 text-[var(--coral)]" />
                  <span>Tìm câu hỏi</span>
                </button>

                <button
                  type="button"
                  onClick={() => openPracticeMode(subject, 'review_wrong')}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center justify-between text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-3">
                    <RotateCcw className="w-5 h-5 text-[var(--coral)]" />
                    Câu sai cần ôn
                  </span>
                  {wrongTotal > 0 && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full border chip-info">
                      {wrongTotal}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openPracticeMode(subject, 'bookmarks')}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center justify-between text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-3">
                    <Bookmark className="w-5 h-5 text-[var(--beak-text)]" />
                    Câu đã lưu
                  </span>
                  {savedTotal > 0 && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--beak-soft)] text-[var(--beak-text)]">
                      {savedTotal}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openSubject('pldc', 'lecture')}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <GraduationCap className="w-5 h-5 text-[var(--coral)]" />
                  <span>Bài giảng PLĐC (chi tiết)</span>
                </button>

                <button
                  type="button"
                  onClick={() => goTab('stats')}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <BarChart3 className="w-5 h-5 text-[var(--ok)]" />
                  <span>Lịch sử & Thành tích</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <Settings className="w-5 h-5 text-secondary" />
                  <span>Cài đặt</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setAuthOpen(true);
                  }}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <User className="w-5 h-5 text-secondary" />
                  <span>{user ? `Tài khoản (${user.name})` : 'Đăng nhập / Tài khoản'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-3 mt-2 border-t border-[var(--rule)]">
                  <button
                    type="button"
                    onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                    className="min-h-[48px] px-3 rounded-[14px] border border-[var(--rule-strong)] text-[15px] font-medium text-primary inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--beak)]" /> : <Moon className="w-4 h-4" />}
                    <span>{theme === 'dark' ? 'Nền sáng' : 'Nền tối'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReduceMotion((r) => !r)}
                    className="min-h-[48px] px-3 rounded-[14px] border border-[var(--rule-strong)] text-[15px] font-medium text-primary inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {reduceMotion ? <Play className="w-4 h-4 text-[var(--ok)]" /> : <Pause className="w-4 h-4" />}
                    <span>{reduceMotion ? 'Bật hiệu ứng' : 'Tắt hiệu ứng'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals & Drawers */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPick={handleSearchPick}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        reduceMotion={reduceMotion}
        onToggleReduceMotion={() => setReduceMotion((r) => !r)}
        dailyGoal={dailyGoal}
        onChangeDailyGoal={setDailyGoal}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        subject={subject}
        state={currentState}
        onAuthChange={handleAuthChange}
        onImportState={handleImportState}
      />

      {/* Accidental Back-Swipe Warning Card */}
      <ModalShell
        open={leaveWarnOpen}
        onClose={() => setLeaveWarnOpen(false)}
        maxWidth="max-w-sm"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--beak-soft)] border border-[var(--beak-border)] flex items-center justify-center mb-3">
            <ShieldAlert className="w-6 h-6 text-[var(--beak-text)]" />
          </div>
          <h3 className="text-[22px] font-bold text-primary">
            Bạn muốn rời khỏi trang học?
          </h3>
          <p className="text-[16px] text-secondary mt-2 leading-relaxed">
            Nếu vừa vuốt nhầm quay lại, chọn <strong>Ở lại học tiếp</strong>. Các câu đã kiểm tra vẫn được lưu tự động.
          </p>
          <div className="grid grid-cols-1 gap-2.5 w-full mt-5">
            <button
              type="button"
              onClick={() => setLeaveWarnOpen(false)}
              className="btn-coral w-full text-[16px] cursor-pointer"
            >
              Ở lại học tiếp
            </button>
            {activeTab !== 'hub' ? (
              <button
                type="button"
                onClick={() => {
                  setLeaveWarnOpen(false);
                  goTab('hub');
                }}
                className="btn-glass-white w-full text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Về trang chủ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  allowLeaveRef.current = true;
                  setLeaveWarnOpen(false);
                  window.history.go(-2);
                }}
                className="btn-glass-white w-full text-[16px] text-[var(--err)] cursor-pointer"
              >
                Vẫn rời trang
              </button>
            )}
          </div>
        </div>
      </ModalShell>

      <TheoryDrawer
        sectionCode={theorySection}
        subject={subject}
        onClose={() => setTheorySection(null)}
      />
    </MotionConfig>
  );
}
