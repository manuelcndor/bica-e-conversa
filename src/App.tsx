import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CourseProvider, useCourse } from './context/CourseContext';
import { courseData, TOTAL_DAYS } from './data/curriculum';
import { CourseRoadmapView } from './components/CourseRoadmapView';
import { DayCourseView } from './components/DayCourseView';
import { PronunciationLabView } from './components/PronunciationLabView';
import { DialogueSimulatorView } from './components/DialogueSimulatorView';
import { CulturalArsenalView } from './components/CulturalArsenalView';
import { PhrasebookView } from './components/PhrasebookView';
import { Azulejo } from './components/Azulejo';
import { ModalLayer } from './components/ModalLayer';
import { WiktionaryLookupProvider } from './components/PortugueseText';
import { stopCurrentAudio } from './utils/audioEngine';

const WiktionaryDrawer = lazy(() =>
  import('./components/WiktionaryDrawer').then((m) => ({ default: m.WiktionaryDrawer }))
);

type TabKey = 'roadmap' | 'plan' | 'pronunciation' | 'dialogues' | 'arsenal' | 'phrasebook';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

const AppShell: React.FC = () => {
  const {
    user,
    authBusy,
    authNotice,
    clearAuthNotice,
    signIn,
    signOut,
    progressByDay,
    savedPhrases,
    toast,
  } = useCourse();

  const [activeTab, setActiveTab] = useState<TabKey>(() => window.location.hash === '#profesor' ? 'dialogues' : 'roadmap');
  const [openTutor, setOpenTutor] = useState(() => window.location.hash === '#profesor');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [openWeeks, setOpenWeeks] = useState<Record<number, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Wiktionary Side-Peek state
  const [wiktionaryOpen, setWiktionaryOpen] = useState(false);
  const [wiktionaryWord, setWiktionaryWord] = useState<string | null>(null);

  const openWiktionaryWord = useCallback((word: string) => {
    setWiktionaryWord(word);
    setWiktionaryOpen(true);
    setMobileMenuOpen(false);
  }, []);

  const openWiktionarySearch = useCallback(() => {
    setWiktionaryWord(null);
    setWiktionaryOpen(true);
    setMobileMenuOpen(false);
  }, []);

  const closeWiktionary = useCallback(() => {
    setWiktionaryOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K');
      if (isCmdK && !wiktionaryOpen) {
        e.preventDefault();
        openWiktionarySearch();
        return;
      }

      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableTarget(e.target) &&
        !wiktionaryOpen
      ) {
        e.preventDefault();
        openWiktionarySearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openWiktionarySearch, wiktionaryOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenuOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [mobileMenuOpen]);

  const completedDaysCount = useMemo(
    () => courseData.days.filter((d) => Boolean(progressByDay[d.day]?.completed)).length,
    [progressByDay]
  );

  const recommendedDay = useMemo(() => {
    const firstPending = courseData.days.find((d) => !progressByDay[d.day]?.completed);
    return firstPending ? firstPending.day : TOTAL_DAYS;
  }, [progressByDay]);

  const activeDayObj = useMemo(
    () => courseData.days.find((d) => d.day === selectedDay) || courseData.days[0],
    [selectedDay]
  );

  const currentBreadcrumb =
    activeTab === 'roadmap'
      ? 'Cuaderno de Lisboa'
      : activeTab === 'plan'
      ? `Sem. ${activeDayObj.week} · Día ${activeDayObj.day} · ${activeDayObj.shortTitle}`
      : activeTab === 'pronunciation'
      ? 'Laboratorio PT-BR → PT-PT'
      : activeTab === 'dialogues'
      ? openTutor
        ? 'Profesor de portugués'
        : 'Simulador de charlas'
      : activeTab === 'arsenal'
      ? 'Guía cultural y modismos'
      : 'Mi cuaderno de frases';

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#profesor') {
        stopCurrentAudio();
        setOpenTutor(true);
        setActiveTab('dialogues');
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const clearProfesorHash = useCallback(() => {
    if (window.location.hash === '#profesor') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  const selectDay = useCallback((day: number) => {
    stopCurrentAudio();
    clearProfesorHash();
    const target = courseData.days.find((d) => d.day === day);
    setOpenTutor(false);
    setSelectedDay(day);
    if (target) {
      setOpenWeeks((prev) => ({ ...prev, [target.week]: true }));
    }
    setActiveTab('plan');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [clearProfesorHash]);

  const selectTool = useCallback((tab: TabKey) => {
    stopCurrentAudio();
    clearProfesorHash();
    setOpenTutor(false);
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [clearProfesorHash]);

  const openTutorDirect = useCallback(() => {
    stopCurrentAudio();
    setOpenTutor(true);
    setActiveTab('dialogues');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const toggleSidebarWeek = (weekNum: number) => {
    setOpenWeeks((prev) => ({ ...prev, [weekNum]: !prev[weekNum] }));
  };

  const progressPct = Math.round((completedDaysCount / TOTAL_DAYS) * 100);

  const renderMonthWeeks = (monthNum: 1 | 2) => {
    const monthWeeks = courseData.weeks.filter((w) => w.month === monthNum);
    return (
      <div className="space-y-1">
        <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[#8A8172]">
          {monthNum === 1 ? 'Mes 1 · Días 1–30' : 'Mes 2 · Días 31–60'}
        </p>
        {monthWeeks.map((wk) => {
          const daysInWeek = courseData.days.filter((d) => d.week === wk.week);
          const doneInWeek = daysInWeek.filter((d) => progressByDay[d.day]?.completed).length;
          const isOpen = Boolean(openWeeks[wk.week]);
          const containsActiveDay = activeTab === 'plan' && activeDayObj.week === wk.week;

          return (
            <div key={wk.week}>
              <button
                type="button"
                onClick={() => toggleSidebarWeek(wk.week)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-1.5 rounded-[9px] px-2.5 py-1.5 text-[13.5px] text-left transition cursor-pointer ${
                  containsActiveDay
                    ? 'bg-[#FFFDF8] text-[#16233B] font-semibold shadow-xs border border-[#E2D6BE]'
                    : 'text-[#4F4B42] hover:bg-[#EAE0CC]/70 hover:text-[#16233B]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#13468F] shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#8A8172] shrink-0" />
                  )}
                  <span className="leading-snug truncate">
                    Sem. {wk.week} · {wk.title}
                  </span>
                </span>
                <span
                  className={`tabular-nums text-[11px] shrink-0 ${
                    doneInWeek === daysInWeek.length ? 'text-[#26613E] font-semibold' : 'text-[#8A8172]'
                  }`}
                >
                  {doneInWeek}/{daysInWeek.length}
                </span>
              </button>

              {isOpen && (
                <div className="ml-3.5 pl-2.5 border-l border-[#D8CBB1] my-1 space-y-0.5">
                  {daysInWeek.map((d) => {
                    const isActive = activeTab === 'plan' && selectedDay === d.day;
                    const isDone = Boolean(progressByDay[d.day]?.completed);
                    return (
                      <button
                        key={d.day}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => selectDay(d.day)}
                        className={`w-full flex items-center justify-between gap-1.5 rounded-[7px] px-2 py-1 text-[13.5px] text-left transition cursor-pointer ${
                          isActive
                            ? 'bg-[#13468F] text-[#FFFDF8] font-semibold shadow-xs'
                            : 'text-[#5F5A4F] hover:bg-[#FFFDF8]/80 hover:text-[#16233B]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`tabular-nums text-[11px] w-5 shrink-0 ${
                              isActive ? 'text-[#F6C13B]' : 'text-[#8A8172]'
                            }`}
                          >
                            {d.day}.
                          </span>
                          <span className="leading-snug truncate">{d.shortTitle}</span>
                        </span>
                        {isDone && (
                          <Check
                            className={`h-3 w-3 shrink-0 ${isActive ? 'text-[#F6C13B]' : 'text-[#26613E]'}`}
                            aria-label="Completado"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Native modal dialogs render above the page, so keep feedback inside the active layer.
  const notification = toast && (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] rounded-[11px] border border-[#E5A317]/40 bg-[#16233B] text-[#FFFDF8] px-4 py-2.5 text-[13.5px] font-medium shadow-lg max-w-[calc(100vw-2rem)]"
    >
      {toast}
    </div>
  );

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[14.5px] text-left transition cursor-pointer ${
      active
        ? 'bg-[#FFFDF8] text-[#13468F] font-semibold border border-[#D4E1F4] shadow-[0_2px_8px_-4px_rgba(19,70,143,0.28)]'
        : 'text-[#4F4B42] hover:bg-[#EAE0CC]/75 hover:text-[#16233B]'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F3ECDD] text-[#2B3140] select-none">
      <div className="azulejo-strip shrink-0" aria-hidden="true" />

      {/* Workspace Brand Header */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E2D6BE]">
        <button
          type="button"
          onClick={() => selectTool('roadmap')}
          className="wordmark flex items-center gap-2.5 text-[clamp(22px,6.8vw,27px)] cursor-pointer hover:opacity-90 transition"
        >
          <Azulejo size={30} />
          <span>
            Bica <span className="text-[#C4532D]">&amp;</span> Conversa
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-[8px] p-1.5 text-[#5F5A4F] hover:bg-[#E7DCC7] cursor-pointer"
          data-initial-focus
          aria-label="Cerrar menú"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Sunlit Progress Mini-Card */}
      <div className="px-3 pt-3 pb-2">
        <div className="rounded-[12px] bg-[#FFFDF8] border border-[#E4D8BF] p-3 space-y-2 shadow-[0_2px_8px_-6px_rgba(22,35,59,0.16)]">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#16233B]">Ruta de 2 meses</span>
            <span className="tabular-nums font-bold text-[#13468F]">
              {completedDaysCount}/{TOTAL_DAYS}
            </span>
          </div>
          <div className="h-2 w-full bg-[#EFE6D4] overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#13468F] via-[#1C5BB3] to-[#E5A317] transition-all duration-300"
              style={{ width: `${Math.max(progressPct, completedDaysCount > 0 ? 4 : 0)}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => selectDay(recommendedDay)}
            className="w-full mt-1 inline-flex items-center justify-between gap-2 rounded-[8px] bg-[#13468F] hover:bg-[#0D346E] text-[#FFFDF8] px-2.5 py-1.5 text-[12.5px] font-semibold transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <PlayCircle className="h-3.5 w-3.5 text-[#F6C13B] shrink-0" />
              <span className="truncate">Sesión de hoy · Día {recommendedDay}</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 opacity-80 shrink-0" />
          </button>
        </div>
      </div>

      {/* Scrollable Navigation Tree */}
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {/* Core Destinations */}
        <div className="space-y-1">
          <button
            type="button"
            aria-current={activeTab === 'roadmap' ? 'page' : undefined}
            onClick={() => selectTool('roadmap')}
            className={navItemClass(activeTab === 'roadmap')}
          >
            <Calendar className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Mapa de 2 meses</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'dialogues' && openTutor ? 'page' : undefined}
            onClick={openTutorDirect}
            className={navItemClass(activeTab === 'dialogues' && openTutor)}
          >
            <Sparkles className="h-4 w-4 text-[#C4532D] shrink-0" />
            <span className="truncate">Profesor de portugués</span>
          </button>
        </div>

        {/* Practice Tools */}
        <div className="space-y-1 pt-2 border-t border-[#E2D6BE]">
          <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[#8A8172]">
            Práctica y cultura
          </p>

          <button
            type="button"
            aria-current={activeTab === 'pronunciation' ? 'page' : undefined}
            onClick={() => selectTool('pronunciation')}
            className={navItemClass(activeTab === 'pronunciation')}
          >
            <Mic className="h-4 w-4 text-[#C4532D] shrink-0" />
            <span className="truncate">Laboratorio PT-BR → PT-PT</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'dialogues' && !openTutor ? 'page' : undefined}
            onClick={() => selectTool('dialogues')}
            className={navItemClass(activeTab === 'dialogues' && !openTutor)}
          >
            <MessageSquare className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Simulador de charlas</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'arsenal' ? 'page' : undefined}
            onClick={() => selectTool('arsenal')}
            className={navItemClass(activeTab === 'arsenal')}
          >
            <BookOpen className="h-4 w-4 text-[#B87D0B] shrink-0" />
            <span className="truncate">Guía cultural y modismos</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'phrasebook' ? 'page' : undefined}
            onClick={() => selectTool('phrasebook')}
            className={`${navItemClass(activeTab === 'phrasebook')} justify-between`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Bookmark className="h-4 w-4 text-[#26613E] shrink-0" />
              <span className="truncate">Mi cuaderno de frases</span>
            </span>
            {savedPhrases.length > 0 && (
              <span className="tabular-nums rounded-full bg-[#FEF4D4] px-2 py-0.5 text-[11px] font-semibold text-[#855307]">
                {savedPhrases.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openWiktionarySearch}
            className={`${navItemClass(wiktionaryOpen)} justify-between`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="h-4 w-4 text-azul shrink-0" />
              <span className="truncate">Diccionario PT</span>
            </span>
            <kbd className="kbd-hint hidden sm:inline">/</kbd>
          </button>
        </div>

        {/* Collapsible Weeks by Month */}
        <div className="space-y-4 pt-2 border-t border-[#E2D6BE]">
          {renderMonthWeeks(1)}
          {renderMonthWeeks(2)}
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-[#E2D6BE] bg-[#ECE2CE]/60">
        {user ? (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[#16233B] truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-[11px] text-[#26613E] font-medium">Progreso sincronizado</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="btn-ghost p-1.5 cursor-pointer"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signIn()}
            className="w-full btn-secondary inline-flex items-center justify-center gap-2 px-3 py-2 text-[13px] cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-3.5 w-3.5 text-azul" />
            <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <WiktionaryLookupProvider onWordClick={openWiktionaryWord}>
      <div className="min-h-screen flex text-[#2B3140]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[8px] focus:bg-[#13468F] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-white"
        >
          Saltar al contenido
        </a>

        {/* Desktop Fixed Sidebar */}
        <aside className="hidden lg:block w-[274px] shrink-0 border-r border-[#E2D6BE] sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <ModalLayer label="Menú de navegación" onClose={() => setMobileMenuOpen(false)}>
            <div
              className="fixed inset-0 bg-[#16233B]/35 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-[286px] max-w-[86vw] h-full border-r border-[#E2D6BE] shadow-2xl z-10">
              {sidebarContent}
            </aside>
            {notification}
          </ModalLayer>
        )}

        {/* Main Sunlit Editorial Pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="azulejo-strip lg:hidden shrink-0" aria-hidden="true" />

          {/* Sticky Warm-Glass Header */}
          <header className="sticky top-0 z-20 min-h-[58px] bg-[#FAF5EB]/90 backdrop-blur-md border-b border-[#E7DECB] px-4 sm:px-7 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-[8px] p-1.5 text-[#16233B] hover:bg-[#EFE6D4] cursor-pointer"
                aria-label="Abrir índice"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => selectTool('roadmap')}
                className="wordmark flex items-center gap-1.5 text-[clamp(19px,5.8vw,24px)] lg:hidden cursor-pointer"
              >
                <Azulejo size={22} />
                <span>
                  Bica <span className="text-[#C4532D]">&amp;</span> Conversa
                </span>
              </button>
              <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#FFFDF8] border border-[#E4D8BF] px-3 py-1 text-[13px] font-medium text-[#4F4B42] truncate shadow-[0_1px_2px_rgba(22,35,59,0.03)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5A317] shrink-0" aria-hidden="true" />
                <span className="truncate">{currentBreadcrumb}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openTutorDirect}
                className={`hidden md:inline-flex items-center gap-1.5 rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'dialogues' && openTutor
                    ? 'bg-[#C4532D] border-[#C4532D] text-[#FFFDF8]'
                    : 'bg-[#FCECE4] border-[#F0C8B8] text-[#9E3D1C] hover:bg-[#F9DFD2]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Profesor</span>
              </button>

              <button
                type="button"
                onClick={openWiktionarySearch}
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-pointer"
                title="Buscar cualquier palabra portuguesa en Wiktionary (/ o Ctrl+K)"
                aria-label="Abrir Diccionario PT de Wiktionary"
              >
                <Search className="h-3.5 w-3.5 text-azul" />
                <span className="hidden sm:inline">Diccionario</span>
                <kbd className="kbd-hint hidden md:inline">/</kbd>
              </button>

              {!user && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signIn()}
                  className="lg:hidden btn-primary px-3 py-1.5 text-xs cursor-pointer"
                >
                  Entrar
                </button>
              )}
            </div>
          </header>

          {/* Auth Notice if Popup Blocked */}
          {authNotice && (
            <div className="max-w-[880px] w-full mx-auto px-4 sm:px-8 pt-5">
              <div
                role="alert"
                className="rounded-[12px] border border-[#E5A317]/60 bg-[#FEF4D4] px-4 py-3 flex items-center justify-between gap-3 text-[13.5px] text-[#6B4405] shadow-xs"
              >
                <div className="space-y-1">
                  <p>{authNotice.message}</p>
                  {authNotice.needsExternalBrowser && authNotice.standaloneUrl && (
                    <a
                      href={authNotice.standaloneUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#13468F] underline"
                    >
                      <span>Open in Browser to Sign In</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={clearAuthNotice}
                  className="p-1 rounded-[6px] hover:bg-black/5 cursor-pointer"
                  aria-label="Cerrar aviso"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Reading & Practice Canvas */}
          <main
            id="main-content"
            className={`flex-1 w-full mx-auto px-4 sm:px-8 lg:px-10 pt-6 sm:pt-9 page-enter ${
              activeTab === 'roadmap' ? 'max-w-[1020px]' : 'max-w-[840px]'
            }`}
          >
            {activeTab === 'roadmap' && (
              <CourseRoadmapView onSelectDay={selectDay} onNavigateTab={selectTool} />
            )}
            {activeTab === 'plan' && (
              <DayCourseView
                selectedDay={selectedDay}
                onSelectDay={selectDay}
                onNavigateTab={selectTool}
              />
            )}
            {activeTab === 'pronunciation' && <PronunciationLabView />}
            {activeTab === 'dialogues' && <DialogueSimulatorView startWithTutor={openTutor} />}
            {activeTab === 'arsenal' && <CulturalArsenalView />}
            {activeTab === 'phrasebook' && <PhrasebookView />}
          </main>
        </div>

        {/* Global Wiktionary Side-Peek Drawer (Code-Split) */}
        {wiktionaryOpen && (
          <ModalLayer label="Diccionario Wiktionary en portugués" onClose={closeWiktionary}>
            <Suspense
              fallback={
                <div
                  role="status"
                  aria-label="Cargando diccionario"
                  className="fixed inset-0 z-50 flex justify-end"
                >
                  <div className="fixed inset-0 bg-[#16233B]/30 backdrop-blur-[2px]" aria-hidden="true" />
                  <aside className="relative z-10 w-full sm:w-[440px] md:w-[480px] h-[88vh] sm:h-full self-end sm:self-stretch bg-[#FFFDF8] border-t sm:border-t-0 sm:border-l border-[#E4D8BF] p-6 space-y-4">
                    <div className="h-5 w-32 rounded-[6px] bg-[#EFE6D4] animate-pulse" />
                    <div className="h-9 w-full rounded-[8px] bg-[#F6EFE1] animate-pulse" />
                    <div className="space-y-2.5 pt-2">
                      <div className="h-4 w-3/4 rounded-[6px] bg-[#EFE6D4] animate-pulse" />
                      <div className="h-4 w-1/2 rounded-[6px] bg-[#EFE6D4] animate-pulse" />
                      <div className="h-20 w-full rounded-[10px] bg-[#F6EFE1] animate-pulse" />
                    </div>
                  </aside>
                </div>
              }
            >
              <WiktionaryDrawer
                isOpen={wiktionaryOpen}
                word={wiktionaryWord}
                onClose={closeWiktionary}
                onNavigateWord={setWiktionaryWord}
              />
            </Suspense>
            {notification}
          </ModalLayer>
        )}

        {!mobileMenuOpen && !wiktionaryOpen && notification}
      </div>
    </WiktionaryLookupProvider>
  );
};

export default function App() {
  return (
    <CourseProvider>
      <AppShell />
    </CourseProvider>
  );
}
