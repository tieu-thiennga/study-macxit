import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookCheck,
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
  Search,
  Settings,
  ShieldAlert,
  StickyNote,
  Sun,
  Sunrise,
  Sunset,
  User,
  X,
} from 'lucide-react';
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
  ActiveScene,
  SceneMode,
  createEmptyState,
  getActiveUser,
  getSavedDailyGoal,
  getSavedReduceMotion,
  getSavedScene,
  loadLocalState,
  mergeStudyStates,
  pullCloudState,
  pushCloudState,
  resolveAutoScene,
  saveDailyGoal,
  saveLocalState,
  saveReduceMotion,
  saveScene,
  todayISO,
  updateStreak,
} from './lib/storage';
import { isSupabaseConfigured } from './lib/supabase';
import { StudyLabScene } from './components/StudyLabScene';
import { StudyLabTodayView } from './components/StudyLabTodayView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { TheoryView } from './components/TheoryView';
import { LectureView } from './components/LectureView';
import { NotebookView } from './components/NotebookView';
import { ProgressView } from './components/ProgressView';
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
  id: 'hub' | 'practice' | 'exam' | 'notebook' | 'more';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'hub', label: 'Hôm nay', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: FileText },
  { id: 'notebook', label: 'Sổ tay', icon: StickyNote },
  { id: 'more', label: 'Thêm', icon: MoreHorizontal },
];

function MiniSubjectRing({ percent, color }: { percent: number; color: string }) {
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.max(0, Math.min(100, percent)) / 100) * circ;
  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg width="48" height="48" className="-rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--bg-mist)" strokeWidth="4" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.65s ease' }}
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-primary tabular-nums">
        {Math.round(percent)}%
      </span>
    </div>
  );
}

export default function App() {
  const [sceneMode, setSceneMode] = useState<SceneMode>(() => getSavedScene());
  const [autoScene, setAutoScene] = useState<ActiveScene>(() => resolveAutoScene());
  const activeScene: ActiveScene = sceneMode === 'auto' ? autoScene : sceneMode;
  const isNight = activeScene === 'night';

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

  // Auto-update scene if left on device-hour mode
  useEffect(() => {
    const t = window.setInterval(() => setAutoScene(resolveAutoScene()), 60000);
    return () => window.clearInterval(t);
  }, []);

  // Sync data-scene, data-theme, reduce-motion, dailyGoal & meta theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-scene', activeScene);
    document.documentElement.setAttribute('data-theme', isNight ? 'dark' : 'light');
    saveScene(sceneMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        activeScene === 'night'
          ? '#151C3E'
          : activeScene === 'noon'
          ? '#CBEBFC'
          : activeScene === 'afternoon'
          ? '#EEDAD8'
          : '#F3E9E6'
      );
    }
  }, [activeScene, isNight, sceneMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
    saveReduceMotion(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    saveDailyGoal(dailyGoal);
  }, [dailyGoal]);

  // Global Ctrl/Cmd + K search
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

  const handleToggleBookmarkFor = useCallback(
    (targetSubject: SubjectId, qid: string) => {
      persistState(targetSubject, (prev) => {
        const has = prev.bookmarks.includes(qid);
        return {
          ...prev,
          bookmarks: has ? prev.bookmarks.filter((id) => id !== qid) : [...prev.bookmarks, qid],
        };
      });
    },
    [persistState]
  );

  const handleToggleBookmark = useCallback(
    (qid: string) => handleToggleBookmarkFor(subject, qid),
    [handleToggleBookmarkFor, subject]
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

  const handleResetAllFor = (targetSub: SubjectId) => {
    const empty = createEmptyState(targetSub);
    empty.seenWelcome = true;
    saveLocalState(user?.id ?? null, empty, targetSub);
    setStates((prev) => ({ ...prev, [targetSub]: empty }));
    if (user?.isCloud && isSupabaseConfigured) {
      pushCloudState(user.id, user.name, empty, targetSub);
    }
  };

  const goTab = (tab: ActiveTab) => {
    if (
      isTakingExam &&
      tab !== 'exam' &&
      !window.confirm('Bạn đang làm bài thi thử. Rời khỏi màn hình này sẽ hủy bài đang làm — tiếp tục?')
    ) {
      return;
    }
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

  const openWrongReview = (targetSubject: SubjectId) => {
    setSubject(targetSubject);
    persistState(targetSubject, (prev) => ({
      ...prev,
      lastVisited: {
        ...prev.lastVisited,
        chapter: 'all',
        section: 'all',
        deck: 'all',
        difficulty: 'all',
        mode: 'review_wrong',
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

  // Compute today goal percent so the swan on the lake swims closer to the cabin!
  const todayKey = todayISO();
  const answeredToday =
    (states.cnxh.dailyAnswered[todayKey] || 0) + (states.pldc.dailyAnswered[todayKey] || 0);
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((answeredToday / dailyGoal) * 100)) : 0;

  const wrongTotal =
    CNXH_DATA.questions.filter((q) => states.cnxh.answers[q.id] && !states.cnxh.answers[q.id].isCorrect).length +
    PLDC_DATA.questions.filter((q) => states.pldc.answers[q.id] && !states.pldc.answers[q.id].isCorrect).length;
  const savedTotal = states.cnxh.bookmarks.length + states.pldc.bookmarks.length;
  const notebookBadge = wrongTotal + savedTotal;

  // Determine landscape clarity mode
  const isHome = activeTab === 'hub' || activeTab === 'home';
  const hideMobileBottomNav = activeTab === 'practice' || (activeTab === 'exam' && isTakingExam);
  const sceneRenderMode = isHome ? 'hero' : hideMobileBottomNav ? 'static-blurred' : 'blurred';

  const activeSidebarKey = isHome ? 'hub' : activeTab;

  const sidebarNavItems: {
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    onClick: () => void;
  }[] = [
    { key: 'hub', label: 'Hôm nay', icon: Home, onClick: () => goTab('hub') },
    { key: 'practice', label: 'Luyện tập', icon: BookCheck, onClick: () => goTab('practice') },
    { key: 'exam', label: 'Thi thử', icon: FileText, onClick: () => goTab('exam') },
    { key: 'theory', label: 'Lý thuyết', icon: BookOpen, onClick: () => goTab('theory') },
    { key: 'lecture', label: 'Bài giảng', icon: GraduationCap, onClick: () => openSubject('pldc', 'lecture') },
    {
      key: 'notebook',
      label: 'Sổ tay',
      icon: StickyNote,
      badge: notebookBadge > 0 ? notebookBadge : undefined,
      onClick: () => goTab('notebook'),
    },
    { key: 'stats', label: 'Tiến bộ', icon: BarChart3, onClick: () => goTab('stats') },
    { key: 'settings', label: 'Cài đặt', icon: Settings, onClick: () => setSettingsOpen(true) },
  ];

  const toggleSceneQuick = () => {
    setSceneMode(isNight ? 'morning' : 'night');
  };

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      {/* Subtle circular iris reveal once per session */}
      <IntroReveal reduceMotion={reduceMotion} />

      {/* Paper-cut SVG lakeside landscape (4 scenes + swan swimming toward cabin!) */}
      <StudyLabScene
        scene={activeScene}
        goalPercent={goalPct}
        mode={sceneRenderMode}
        reduceMotion={reduceMotion}
      />

      {/* Main full-viewport layout */}
      <div className="relative z-10 min-h-screen flex lg:p-3.5 lg:gap-4 w-full">
        {/* ================= DESKTOP FLOATING GLASS LEFT SIDEBAR ================= */}
        <aside
          aria-label="Menu chính"
          className={`hidden lg:flex flex-col justify-between sticky top-3.5 h-[calc(100vh-28px)] p-3.5 lab-sidebar shrink-0 z-30 ${
            sidebarOpen ? 'w-[228px]' : 'w-[78px]'
          }`}
        >
          {/* Collapse chevron */}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
            className="absolute -right-3 top-7 w-7 h-7 rounded-full bg-[var(--bg-paper-solid)] text-primary border border-[var(--rule-strong)] flex items-center justify-center shadow-sm cursor-pointer hover:scale-105 transition"
          >
            {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          <div className="space-y-4 min-w-0">
            {/* Brand: Swan logo + Study lab */}
            <button
              type="button"
              onClick={() => goTab('hub')}
              className={`flex items-center gap-2.5 w-full px-1 py-1 cursor-pointer ${
                sidebarOpen ? '' : 'justify-center'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm border border-black/5">
                <SwanMascot mood="logo" size={28} />
              </div>
              {sidebarOpen && (
                <div className="text-left leading-tight min-w-0">
                  <div className="font-display text-[21px] font-semibold text-primary truncate">
                    Study lab
                  </div>
                  <div className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase truncate">
                    CNXHKH · PLĐC
                  </div>
                </div>
              )}
            </button>

            {/* Compact Search trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm câu hỏi (Ctrl/Cmd K)"
              className={`w-full min-h-[40px] rounded-full border text-[13px] flex items-center transition cursor-pointer ${
                isNight
                  ? 'bg-white/10 hover:bg-white/18 border-white/20 text-[#E4EBFF]'
                  : 'bg-white/55 hover:bg-white/80 border-white/75 text-[#232A4D]/80'
              } ${sidebarOpen ? 'px-3.5 justify-between gap-2' : 'justify-center px-0'}`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search className="w-4 h-4 shrink-0" />
                {sidebarOpen && <span className="truncate font-medium">Tìm câu hỏi...</span>}
              </span>
              {sidebarOpen && (
                <kbd
                  className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                    isNight ? 'bg-white/16 text-[#F4F7FF]' : 'bg-white/80 text-[#232A4D]'
                  }`}
                >
                  ⌘K
                </kbd>
              )}
            </button>

            {/* Navigation with sliding WHITE PILL + DOT (layoutId!) */}
            <nav className="space-y-1">
              {sidebarNavItems.map(({ key, label, icon: Icon, badge, onClick }) => {
                const active = activeSidebarKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={onClick}
                    title={sidebarOpen ? undefined : label}
                    className={`relative w-full min-h-[44px] px-3.5 rounded-full flex items-center gap-3 text-[14.5px] cursor-pointer transition ${
                      sidebarOpen ? 'justify-between' : 'justify-center px-0'
                    } ${
                      active
                        ? 'text-[#232A4D] font-bold'
                        : 'text-primary/85 hover:text-primary hover:bg-white/25 font-medium'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="studylab-nav-pill"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full bg-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-3 min-w-0">
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      {sidebarOpen && <span className="truncate">{label}</span>}
                    </span>
                    {sidebarOpen && (
                      <span className="relative z-10 inline-flex items-center gap-1.5 shrink-0">
                        {badge !== undefined && (
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                              active
                                ? 'bg-[#232A4D]/10 text-[#232A4D]'
                                : isNight
                                ? 'bg-white/18 text-[#F4F7FF]'
                                : 'bg-white/55 text-[#232A4D]'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                        {active && (
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-[#232A4D]"
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom motion toggle + account */}
          <div className="pt-3 border-t border-[var(--rule)] space-y-1.5">
            <button
              type="button"
              onClick={() => setReduceMotion((r) => !r)}
              className={`w-full min-h-[40px] px-3 rounded-full flex items-center gap-2.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-white/25 cursor-pointer transition ${
                sidebarOpen ? '' : 'justify-center px-0'
              }`}
            >
              {reduceMotion ? <Play className="w-4 h-4 shrink-0" /> : <Pause className="w-4 h-4 shrink-0" />}
              {sidebarOpen && (
                <span className="truncate">
                  {reduceMotion ? 'Bật chuyển động' : 'Tắt chuyển động'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              title={user ? user.name : 'Đăng nhập'}
              className={`w-full min-h-[48px] px-3 rounded-full border flex items-center gap-2.5 text-[13.5px] font-semibold cursor-pointer transition ${
                isNight
                  ? 'bg-white/12 hover:bg-white/20 border-white/22 text-[#F4F7FF]'
                  : 'bg-white/45 hover:bg-white/70 border-white/60 text-[#232A4D]'
              } ${sidebarOpen ? '' : 'justify-center px-0'}`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isNight ? 'bg-white text-[#1A2145]' : 'bg-[#232A4D] text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
              </div>
              {sidebarOpen && (
                <div className="text-left min-w-0 leading-tight">
                  <div className="truncate font-bold">{user ? user.name : 'Đăng nhập'}</div>
                  <div className={`text-[11px] truncate font-medium ${isNight ? 'text-[#CBD4F0]' : 'text-[#485175]'}`}>
                    {user?.isCloud ? 'Đồng bộ tự động' : 'Lưu trên máy'}
                  </div>
                </div>
              )}
            </button>
          </div>
        </aside>

        {/* ================= MAIN CONTENT AREA ================= */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile Slim Top Header */}
          <header className="lg:hidden sticky top-0 z-30 bg-[var(--glass-bg-strong)] backdrop-blur-md border-b border-[var(--rule)] px-3.5 h-14 flex items-center justify-between gap-2">
            {hideMobileBottomNav ? (
              <button
                type="button"
                onClick={() => goTab('hub')}
                className="min-h-[48px] pr-2 inline-flex items-center gap-1.5 text-[16px] font-bold text-primary cursor-pointer"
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
                <span className="font-display text-[19px] font-semibold text-primary whitespace-nowrap">
                  Study lab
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
                onClick={toggleSceneQuick}
                aria-label="Đổi cảnh sáng tối"
                className="w-11 h-11 rounded-full flex items-center justify-center text-primary cursor-pointer"
              >
                {isNight ? <Sun className="w-5 h-5 text-[var(--beak)]" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {/* Data format validation banner (only shown if JSON has an error!) */}
          {ALL_DATA_ERRORS.length > 0 && (
            <div
              role="alert"
              className="mx-3.5 mt-3 p-4 rounded-[16px] bg-[var(--err-bg)] border border-[var(--err)] text-[var(--err-text)] text-sm space-y-1"
            >
              <div className="font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Phát hiện {ALL_DATA_ERRORS.length} lỗi trong file đề JSON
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

          {/* Main Scroll Pane */}
          <main
            className={`flex-1 w-full px-3.5 sm:px-5 lg:px-2 xl:px-4 pt-3 lg:pt-1 ${
              hideMobileBottomNav ? 'pb-6' : 'pb-24 lg:pb-6'
            }`}
          >
            {/* Luyện tập 2-subject progress ring cards + chapter pill chooser */}
            {activeTab === 'practice' && (
              <div className="max-w-[720px] mx-auto grid grid-cols-2 gap-2.5 mb-3.5">
                {(['cnxh', 'pldc'] as SubjectId[]).map((sid) => {
                  const d = SUBJECT_DATA_MAP[sid];
                  const done = d.questions.filter((q) => states[sid].answers[q.id]).length;
                  const pct = d.questions.length > 0 ? (done / d.questions.length) * 100 : 0;
                  const active = subject === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setSubject(sid)}
                      className={`min-h-[68px] p-3 rounded-[20px] flex items-center gap-3 text-left cursor-pointer transition ${
                        active
                          ? 'lab-card-opaque ring-2 ring-[var(--accent)]'
                          : 'lab-card opacity-85 hover:opacity-100'
                      }`}
                    >
                      <MiniSubjectRing
                        percent={pct}
                        color={sid === 'cnxh' ? '#E06B58' : '#25855A'}
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[17px] font-semibold text-primary leading-tight">
                          {d.shortName}
                        </div>
                        <div className="text-[12.5px] text-secondary tabular-nums truncate">
                          {done}/{d.questions.length} câu
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick 2-subject switcher pill for Thi thử chooser, Lý thuyết, Bài giảng */}
            {(activeTab === 'exam' && !isTakingExam) ||
            activeTab === 'theory' ||
            activeTab === 'lecture' ? (
              <div
                role="tablist"
                aria-label="Chọn môn học"
                className={`mb-3.5 p-1 rounded-full lab-card-opaque grid grid-cols-2 gap-1 ${
                  activeTab === 'exam' ? 'max-w-[720px] mx-auto' : 'max-w-md'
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
                      className={`min-h-[48px] px-3 rounded-full text-[15px] font-bold cursor-pointer transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        active
                          ? 'bg-[var(--navy)] text-[var(--navy-ink)] shadow-sm'
                          : 'text-secondary hover:text-primary'
                      }`}
                    >
                      <span>{data.shortName}</span>
                      <span className={`text-[13px] font-medium tabular-nums ${active ? 'opacity-80' : 'text-muted'}`}>
                        ({data.questions.length})
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Smooth cross-blur tab transitions (0.2s fade-blur out, staggered slide-up in!) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${subject === 'cnxh' || activeTab === 'practice' || activeTab === 'exam' || activeTab === 'theory' || activeTab === 'lecture' ? subject : 'all'}`}
                initial={reduceMotion ? false : { opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none', transform: 'none' } }
                }
                exit={reduceMotion ? undefined : { opacity: 0, filter: 'blur(4px)' }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {isHome && (
                  <StudyLabTodayView
                    cnxhData={CNXH_DATA}
                    pldcData={PLDC_DATA}
                    states={states}
                    scene={activeScene}
                    sceneMode={sceneMode}
                    reduceMotion={reduceMotion}
                    userName={user?.name ?? null}
                    dailyGoal={dailyGoal}
                    onChangeScene={setSceneMode}
                    onContinueLast={handleContinueLast}
                    onSelectSubject={(sub, tab) => openSubject(sub, tab)}
                    onOpenWrongReview={openWrongReview}
                    onOpenExam={(sub) => {
                      setSubject(sub);
                      goTab('exam');
                    }}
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
                      const mappedCh =
                        subject === 'pldc' ? (ch === 1 ? 1 : ch === 2 ? 3 : 6) : ch;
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

                {activeTab === 'notebook' && (
                  <NotebookView
                    cnxhData={CNXH_DATA}
                    pldcData={PLDC_DATA}
                    states={states}
                    reduceMotion={reduceMotion}
                    onToggleBookmark={handleToggleBookmarkFor}
                    onPracticeQuestion={handleSearchPick}
                  />
                )}

                {activeTab === 'stats' && (
                  <ProgressView
                    cnxhData={CNXH_DATA}
                    pldcData={PLDC_DATA}
                    states={states}
                    activeSubject={subject}
                    reduceMotion={reduceMotion}
                    onResetAll={handleResetAllFor}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* ================= MOBILE BOTTOM NAV (5 tabs strictly, HIDDEN while practicing/testing!) ================= */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="Điều hướng chính"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--glass-bg-strong)] backdrop-blur-md border-t border-[var(--rule-strong)] px-1.5 pt-1.5 pb-safe grid grid-cols-5 gap-0.5"
          style={{ boxShadow: '0 -8px 24px rgba(35, 42, 77, 0.10)' }}
        >
          {MOBILE_BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
            const active =
              id === 'more'
                ? moreOpen || activeTab === 'theory' || activeTab === 'lecture' || activeTab === 'stats'
                : activeTab === id || (id === 'hub' && isHome);
            return (
              <button
                key={id}
                type="button"
                onClick={() => (id === 'more' ? setMoreOpen(true) : goTab(id))}
                className={`min-h-[48px] rounded-[14px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold'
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
            <div className="absolute inset-0 bg-[#151C3E]/45" onClick={() => setMoreOpen(false)} />
            <motion.div
              className="relative z-10 w-full rounded-t-[26px] bg-[var(--bg-paper-solid)] border-t border-[var(--rule-strong)] px-4 pt-3 pb-safe max-h-[85vh] overflow-y-auto shadow-2xl"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            >
              <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
              <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <h2 className="font-display text-[20px] font-semibold text-primary">Menu thêm</h2>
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
                  onClick={() => goTab('theory')}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <BookOpen className="w-5 h-5 text-[var(--accent)]" />
                  <span>Lý thuyết</span>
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
                  <span>Tiến bộ & hũ điểm</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSearchOpen(true);
                  }}
                  className="w-full min-h-[48px] px-3 rounded-[14px] flex items-center gap-3 text-[16px] text-primary hover:bg-black/5 cursor-pointer"
                >
                  <Search className="w-5 h-5 text-secondary" />
                  <span>Tìm câu hỏi</span>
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

                {/* 4-Scene quick bar inside More sheet */}
                <div className="pt-3 mt-2 border-t border-[var(--rule)] space-y-2">
                  <div className="text-xs font-bold text-muted uppercase tracking-wide px-1">
                    Cảnh ngày và đêm
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'morning' as const, label: 'Sáng', icon: Sunrise },
                      { id: 'noon' as const, label: 'Trưa', icon: Sun },
                      { id: 'afternoon' as const, label: 'Chiều', icon: Sunset },
                      { id: 'night' as const, label: 'Đêm', icon: Moon },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSceneMode(id)}
                        className={`min-h-[48px] rounded-[14px] border flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold cursor-pointer ${
                          activeScene === id
                            ? 'bg-[var(--navy)] border-[var(--navy)] text-[var(--navy-ink)]'
                            : 'border-[var(--rule-strong)] text-secondary'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReduceMotion((r) => !r)}
                    className="w-full min-h-[48px] px-3 rounded-[14px] border border-[var(--rule-strong)] text-[15px] font-semibold text-primary inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {reduceMotion ? <Play className="w-4 h-4 text-[var(--ok)]" /> : <Pause className="w-4 h-4" />}
                    <span>{reduceMotion ? 'Bật chuyển động' : 'Tắt chuyển động'}</span>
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
        theme={isNight ? 'dark' : 'light'}
        onToggleTheme={toggleSceneQuick}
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
      <ModalShell open={leaveWarnOpen} onClose={() => setLeaveWarnOpen(false)} maxWidth="max-w-sm">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--beak-soft)] border border-[var(--beak-border)] flex items-center justify-center mb-3">
            <ShieldAlert className="w-6 h-6 text-[var(--beak-text)]" />
          </div>
          <h3 className="font-display text-[22px] font-semibold text-primary">
            Bạn muốn rời khỏi trang học?
          </h3>
          <p className="text-[15px] text-secondary mt-2 leading-relaxed">
            Nếu vừa vuốt nhầm quay lại, chọn <strong>Ở lại học tiếp</strong>. Các câu đã kiểm tra vẫn được lưu tự động.
          </p>
          <div className="grid grid-cols-1 gap-2.5 w-full mt-5">
            <button
              type="button"
              onClick={() => setLeaveWarnOpen(false)}
              className="btn-navy w-full text-[16px] cursor-pointer"
            >
              Ở lại học tiếp
            </button>
            {!isHome ? (
              <button
                type="button"
                onClick={() => {
                  setLeaveWarnOpen(false);
                  goTab('hub');
                }}
                className="btn-glass-white w-full text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Về trang Hôm nay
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
