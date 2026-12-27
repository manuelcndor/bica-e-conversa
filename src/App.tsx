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
      ? 'Portugués de Portugal'
      : activeTab === 'plan'
      ? `Sem. ${activeDayObj.week} · Día ${activeDayObj.day} · ${activeDayObj.shortTitle}`
      : activeTab === 'pronunciation'
      ? 'Laboratorio PT-BR → PT-PT'
      : activeTab === 'dialogues'
      ? 'Simulador de charlas'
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

  const toggleSidebarWeek = (weekNum: number) => {
    setOpenWeeks((prev) => ({ ...prev, [weekNum]: !prev[weekNum] }));
  };

  const renderMonthWeeks = (monthNum: 1 | 2) => {
    const monthWeeks = courseData.weeks.filter((w) => w.month === monthNum);
    return (
      <div className="space-y-0.5">
        <p className="px-2 pb-1 text-[13px] font-semibold text-[#6F6E69]">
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
                className={`w-full flex items-center justify-between gap-1.5 rounded-[5px] px-2 py-1.5 text-[14px] text-left transition cursor-pointer ${
                  containsActiveDay
                    ? 'text-[#1A1A1A] font-medium bg-[#EFEFED]/70'
                    : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#9B9A97] shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#9B9A97] shrink-0" />
                  )}
                  <span className="leading-snug">
                    Sem. {wk.week} · {wk.title}
                  </span>
                </span>
                <span
                  className={`tabular-nums text-[10.5px] shrink-0 ${
                    doneInWeek === daysInWeek.length ? 'text-[#2B6338] font-medium' : 'text-[#9B9A97]'
                  }`}
                >
                  {doneInWeek}/{daysInWeek.length}
                </span>
              </button>

              {isOpen && (
                <div className="ml-4 pl-2 border-l border-[#E5E3DF] my-0.5 space-y-0.5">
                  {daysInWeek.map((d) => {
                    const isActive = activeTab === 'plan' && selectedDay === d.day;
                    const isDone = Boolean(progressByDay[d.day]?.completed);
                    return (
                      <button
                        key={d.day}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => selectDay(d.day)}
                        className={`w-full flex items-center justify-between gap-1.5 rounded-[5px] px-2 py-1 text-[14px] text-left transition cursor-pointer ${
                          isActive
                            ? 'bg-[#E5EAF3] text-azul font-semibold'
                            : 'text-[#6F6E69] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="tabular-nums text-[11px] text-[#9B9A97] w-5 shrink-0">
                            {d.day}.
                          </span>
                          <span className="leading-snug">{d.shortTitle}</span>
                        </span>
                        {isDone && (
                          <Check
                            className="h-3 w-3 text-[#2B6338] shrink-0"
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
    <div role="status" aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] rounded-[6px] bg-[#1A1A1A] text-white px-3.5 py-2 text-[13px] font-medium shadow-md max-w-[calc(100vw-2rem)]">
      {toast}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F7F6F3] text-[#37352F] select-none">
      {/* Workspace Header */}
      <div className="px-3.5 py-3 flex items-center justify-between border-b border-[#EBEAE6]">
        <button
          type="button"
          onClick={() => selectTool('roadmap')}
          className="wordmark flex items-center gap-2 text-[clamp(21px,7vw,29px)] cursor-pointer"
        >
          <Azulejo size={28} /> Bica &amp; Conversa
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-[5px] p-1 text-[#787774] hover:bg-[#EFEFED] cursor-pointer"
          data-initial-focus
          aria-label="Cerrar menú"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress Micro-strip */}
      <div className="px-4 pt-3 pb-2 space-y-1.5">
        <div className="flex items-center justify-between text-[11.5px] text-[#787774]">
          <span>Ruta de 2 meses</span>
          <span className="tabular-nums text-[#37352F]">
            {completedDaysCount}/{TOTAL_DAYS}
          </span>
        </div>
        <div className="h-[3px] w-full bg-[#E5E3DF] overflow-hidden rounded-xs">
          <div
            className="h-full bg-azul transition-all"
            style={{ width: `${Math.round((completedDaysCount / TOTAL_DAYS) * 100)}%` }}
          />
        </div>
      </div>

      {/* Scrollable Navigation Tree */}
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {/* Top Quick Links */}
        <div className="space-y-0.5">
          <button
            type="button"
            aria-current={activeTab === 'roadmap' ? 'page' : undefined}
            onClick={() => selectTool('roadmap')}
            className={`w-full flex items-center gap-2.5 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              activeTab === 'roadmap'
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <Calendar className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Mapa de 2 meses</span>
          </button>

          <button
            type="button"
            onClick={() => selectDay(recommendedDay)}
            className="w-full flex items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-[13px] text-left text-[#1D5A8A] hover:bg-[#E7F3F8]/70 font-medium transition cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <PlayCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Sesión de hoy · Día {recommendedDay}</span>
            </span>
          </button>
        </div>

        {/* Practice Tools */}
        <div className="space-y-0.5 pt-1 border-t border-[#EBEAE6]">
          <p className="px-2 pt-2 pb-1 text-[13px] font-semibold text-[#6F6E69]">
            Práctica y guía
          </p>
          <button
            type="button"
            aria-current={activeTab === 'pronunciation' ? 'page' : undefined}
            onClick={() => selectTool('pronunciation')}
            className={`w-full flex items-center gap-2.5 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              activeTab === 'pronunciation'
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <Mic className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Laboratorio PT-BR → PT-PT</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'dialogues' ? 'page' : undefined}
            onClick={() => selectTool('dialogues')}
            className={`w-full flex items-center gap-2.5 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              activeTab === 'dialogues'
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <MessageSquare className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Simulador de charlas</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'arsenal' ? 'page' : undefined}
            onClick={() => selectTool('arsenal')}
            className={`w-full flex items-center gap-2.5 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              activeTab === 'arsenal'
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <BookOpen className="h-4 w-4 text-azul shrink-0" />
            <span className="truncate">Guía cultural y modismos</span>
          </button>

          <button
            type="button"
            aria-current={activeTab === 'phrasebook' ? 'page' : undefined}
            onClick={() => selectTool('phrasebook')}
            className={`w-full flex items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              activeTab === 'phrasebook'
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Bookmark className="h-4 w-4 text-azul shrink-0" />
              <span className="truncate">Mi cuaderno de frases</span>
            </span>
            {savedPhrases.length > 0 && (
              <span className="tabular-nums text-[11px] text-[#787774]">
                {savedPhrases.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openWiktionarySearch}
            className={`w-full flex items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-[15px] text-left transition cursor-pointer ${
              wiktionaryOpen
                ? 'bg-[#E5EAF3] text-azul font-semibold'
                : 'text-[#5D5B54] hover:bg-[#EFEFED]/70 hover:text-[#1A1A1A]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="h-4 w-4 text-azul shrink-0" />
              <span className="truncate">Diccionario PT</span>
            </span>
            <kbd className="kbd-hint hidden sm:inline">/</kbd>
          </button>
        </div>

        {/* Collapsible Weeks by Month */}
        {renderMonthWeeks(1)}
        {renderMonthWeeks(2)}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-[#EBEAE6]">
        {user ? (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[#1A1A1A] truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-[11px] text-[#787774]">Progreso sincronizado</p>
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
            className="w-full btn-secondary inline-flex items-center justify-center gap-2 px-3 py-1.5 text-[13px] cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <WiktionaryLookupProvider onWordClick={openWiktionaryWord}>
      <div className="min-h-screen flex bg-white text-[#37352F]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[6px] focus:bg-[#1A1A1A] focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-white"
        >
          Saltar al contenido
        </a>

        {/* Desktop Fixed Sidebar */}
        <aside className="hidden lg:block w-[264px] shrink-0 border-r border-[#EBEAE6] sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <ModalLayer label="Menú de navegación" onClose={() => setMobileMenuOpen(false)}>
            <div
              className="fixed inset-0 bg-black/25"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-[280px] max-w-[85vw] h-full border-r border-[#EBEAE6] shadow-xl z-10">
              {sidebarContent}
            </aside>
            {notification}
          </ModalLayer>
        )}

        {/* Main Document Pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Minimal Sticky Breadcrumb Top Bar */}
          <header className="sticky top-0 z-20 min-h-[52px] bg-white border-b border-[#E9E9E7] px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-[5px] p-1.5 text-[#5D5B54] hover:bg-[#EFEFED] cursor-pointer"
                aria-label="Abrir índice"
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => selectTool('roadmap')}
                className="wordmark text-[clamp(19px,6.3vw,25px)] lg:hidden cursor-pointer"
              >
                Bica &amp; Conversa
              </button>
              <span className="text-[#D3D1CB] hidden sm:inline lg:hidden">/</span>
              <span className="hidden sm:inline text-[15px] font-medium text-[#37352F] truncate">
                {currentBreadcrumb}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openWiktionarySearch}
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs cursor-pointer"
                title="Buscar cualquier palabra portuguesa en Wiktionary (/ o Ctrl+K)"
                aria-label="Abrir Diccionario PT de Wiktionary"
              >
                <Search className="h-3.5 w-3.5 text-[#787774]" />
                <span className="hidden sm:inline">Diccionario</span>
                <kbd className="kbd-hint hidden md:inline">/</kbd>
              </button>

              {!user && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signIn()}
                  className="lg:hidden btn-secondary px-2.5 py-1 text-xs cursor-pointer"
                >
                  Entrar
                </button>
              )}
            </div>
          </header>

          {/* Auth Notice if Popup Blocked */}
          {authNotice && (
            <div className="max-w-[780px] w-full mx-auto px-5 sm:px-10 pt-5">
              <div
                role="alert"
                className="rounded-[6px] border border-[#E7D39B] bg-[#FBF3DB] px-4 py-3 flex items-center justify-between gap-3 text-[13px] text-[#5C410D]"
              >
                <div className="space-y-1">
                  <p>{authNotice.message}</p>
                  {authNotice.needsExternalBrowser && authNotice.standaloneUrl && (
                    <a
                      href={authNotice.standaloneUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1A1A1A] underline"
                    >
                      <span>Open in Browser to Sign In</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={clearAuthNotice}
                  className="p-1 rounded-[4px] hover:bg-black/5 cursor-pointer"
                  aria-label="Cerrar aviso"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Document Reading Area */}
          <main
            id="main-content"
            className={`flex-1 w-full mx-auto px-5 sm:px-10 pt-6 sm:pt-10 ${
              activeTab === 'roadmap' ? 'max-w-[960px]' : 'max-w-[780px]'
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
                  <div className="fixed inset-0 bg-black/20" aria-hidden="true" />
                  <aside className="relative z-10 w-full sm:w-[440px] md:w-[480px] h-[88vh] sm:h-full self-end sm:self-stretch bg-white border-t sm:border-t-0 sm:border-l border-[#E9E9E7] p-6 space-y-4">
                    <div className="h-5 w-32 rounded-[4px] bg-[#F1F1EF] animate-pulse" />
                    <div className="h-9 w-full rounded-[6px] bg-[#F7F6F3] animate-pulse" />
                    <div className="space-y-2.5 pt-2">
                      <div className="h-4 w-3/4 rounded-[4px] bg-[#F1F1EF] animate-pulse" />
                      <div className="h-4 w-1/2 rounded-[4px] bg-[#F1F1EF] animate-pulse" />
                      <div className="h-20 w-full rounded-[6px] bg-[#F7F6F3] animate-pulse" />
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
