import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import anime from 'animejs';
import {
  Search,
  X,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  FileText,
  KeyRound,
  Mail,
  Phone,
  Plus,
  CheckCircle2,
  Check,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import {
  FacultyCardPatternArt,
  resolveFacultyCardStyle,
} from '@/components/faculty/facultyCardStyles';
import GlobalNavbar from '@/components/layout/GlobalNavbar';
import { ReleaseCourseModal } from '@/components/classroom/ReleaseCourseModal';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { StudentStageshowSection } from '@/components/home/StudentStageshowSection';
import {
  DimensionalSpecDivider,
  DimensionalDraftCard,
} from '@/components/dimensional/DimensionalKit';
import { ScrollProgressBar } from '@/components/animations/MotionPrimitives';
import { CountUp } from '@/components/viz/CountUp';
import { Sparkline } from '@/components/viz/Sparkline';
import { ProportionBar } from '@/components/viz/ProportionBar';
import { ExamTypePictogram } from '@/components/viz/Pictograms';
import { API } from '@/utils/api';
import { classroomApi } from '@/utils/classroomApi';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import techAffairsLogo from '@/assets/technical-affairs-logo.png';

const LazyArchiveHeatmap = lazy(() => import('@/components/viz/ArchiveHeatmap'));

const ARCHIVE_PROGRAMMES = [
  { code: 'B.TECH', label: 'Engineering & Tech', sem: 'Sem 1–8' },
  { code: 'BBA', label: 'Management Studies', sem: 'Sem 1–6' },
  { code: 'BCA', label: 'Computer Applications', sem: 'Sem 1–6' },
  { code: 'M.TECH', label: 'Postgraduate Engg', sem: 'Sem 1–4' },
  { code: 'B.DES', label: 'Institute of Design', sem: 'Sem 1–8' },
  { code: 'PHD', label: 'Doctoral Research', sem: 'Research' },
];

const SCHOOLS = [
  { code: 'IET', name: 'Engineering & Technology' },
  { code: 'IM', name: 'Institute of Management' },
  { code: 'ID', name: 'Institute of Design' },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme } = useTheme();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const consoleSectionRef = useRef<HTMLElement>(null);

  const [offerings, setOfferings] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [archiveStats, setArchiveStats] = useState<any | null>(null);
  const [metricsLoaded, setMetricsLoaded] = useState(false);
  const [metrics, setMetrics] = useState({
    approvedPapers: 0,
    courses: 0,
    activeClassrooms: 0,
    facultyCount: 0,
    byDepartment: {} as Record<string, number>,
  });
  const [loading, setLoading] = useState(true);

  // Search & Inline Join Box State
  const [queryInput, setQueryInput] = useState('');
  const [showJoinBox, setShowJoinBox] = useState(false);

  // Elective Join Code Form
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Release Course Modal (for Professor / Admin)
  const [showReleaseModal, setShowReleaseModal] = useState(false);

  const isProfessorOrAdmin = Boolean(
    user && (user.is_admin || user.admin_role === 'full_admin' || user.admin_role === 'professor')
  );

  const loadAcademicHub = async () => {
    setLoading(true);
    try {
      const [metricsRes, facRes, archiveRes, offRes] = await Promise.all([
        API.getSystemMetrics().catch(() => null),
        API.client.get('/faculty/directory').catch(() => null),
        API.getArchiveStats().catch(() => null),
        user
          ? classroomApi
              .listOfferings()
              .then((data) => ({ data }))
              .catch(() => ({ data: { items: [] } }))
          : Promise.resolve({ data: { items: [] } }),
      ]);
      if (metricsRes?.data?.counts) {
        const c = metricsRes.data.counts;
        setMetrics({
          approvedPapers: Number(c.approvedPapers ?? 0),
          courses: Number(c.courses ?? 0),
          activeClassrooms: Number(c.activeClassrooms ?? 0),
          facultyCount: Number(c.facultyCount ?? 0),
          byDepartment: c.byDepartment || {},
        });
        setMetricsLoaded(true);
      }
      if (archiveRes?.data) {
        setArchiveStats(archiveRes.data);
      }
      setFaculty(Array.isArray(facRes?.data?.items) ? facRes.data.items : []);
      setOfferings(Array.isArray(offRes?.data?.items) ? offRes.data.items : []);
    } catch (err) {
      console.warn('Academic Hub load warning:', (err as Error)?.message || 'Transient error');
      setOfferings([]);
    } finally {
      setLoading(false);
    }
  };

  const scrollToConsoleAndFocus = () => {
    consoleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 300);
  };

  useEffect(() => {
    loadAcademicHub();
  }, [user?.id]);

  // Hero entrance animation respecting reduced-motion & UI speed budget
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      document.querySelectorAll('.anim-hero-line, .anim-hero-card').forEach((el) => {
        (el as HTMLElement).style.opacity = '1';
      });
      return;
    }
    anime
      .timeline({ easing: 'cubicBezier(0.23, 1, 0.32, 1)' })
      .add({
        targets: '.anim-hero-line',
        translateY: [12, 0],
        opacity: [0, 1],
        duration: 360,
        delay: (_el: Element, i: number) => (i === 0 ? 0 : i === 1 ? 65 : 115),
      })
      .add(
        {
          targets: '.anim-hero-card',
          translateY: [14, 0],
          opacity: [0, 1],
          duration: 360,
          delay: (_el: Element, i: number) => (i === 0 ? 0 : Math.min(120, i * 40)),
        },
        '-=240'
      );
  }, []);

  // Keyboard shortcut: Cmd+K / Ctrl+K or '/' focuses the command search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        scrollToConsoleAndFocus();
      } else if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        e.preventDefault();
        scrollToConsoleAndFocus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const schoolCounts = useMemo(() => {
    const counts: Record<string, number> = { IET: 0, IM: 0, ID: 0 };
    for (const f of faculty) {
      const s = String(f.school || '').toUpperCase();
      if (counts[s] !== undefined) counts[s] += 1;
    }
    return counts;
  }, [faculty]);

  const uniqueTaCount = useMemo(() => {
    const emails = new Set<string>();
    for (const f of faculty) {
      for (const c of f.courses || []) {
        for (const ta of c.tas || []) {
          if (ta.public_email) emails.add(String(ta.public_email).toLowerCase());
        }
      }
    }
    return emails.size;
  }, [faculty]);

  const yearTrendPoints = useMemo(() => {
    const yrs = (archiveStats?.years?.length
      ? archiveStats.years
      : [2020, 2021, 2022, 2023, 2024, 2025, 2026]
    ).map(Number);
    return yrs.map((yr: number) => ({
      label: String(yr),
      value: Number(archiveStats?.yearTotals?.[yr] || 0),
    }));
  }, [archiveStats]);

  const heatmapSeries = useMemo(() => {
    if (!archiveStats?.byDeptYearType) return [];
    const yrs = (archiveStats.years?.length
      ? archiveStats.years
      : [2020, 2021, 2022, 2023, 2024, 2025, 2026]
    ).map(Number);
    const progs: string[] = (archiveStats.programmes || []).slice(0, 6);
    return progs.map((prog: string) => ({
      id: prog,
      data: yrs.map((yr: number) => {
        const typesObj = archiveStats.byDeptYearType[prog]?.[yr] || {};
        const count = Object.values(typesObj).reduce<number>(
          (sum, v) => sum + Number(v || 0),
          0
        );
        return { x: String(yr), y: count };
      }),
    }));
  }, [archiveStats]);

  const examMixSegments = useMemo(() => {
    const totals = archiveStats?.typeTotals || {};
    const ordered = [
      { id: 'ENDTERM', label: 'End-Term', color: '#E04F33' },
      { id: 'MIDTERM', label: 'Mid-Term', color: '#896ABD' },
      { id: 'QUIZ', label: 'Quiz', color: '#10B981' },
    ];
    const items = ordered
      .map((item) => ({
        ...item,
        value: Number(totals[item.id] || 0),
        icon: <ExamTypePictogram type={item.id} className="w-3 h-3" />,
      }))
      .filter((s) => s.value > 0);
    return items;
  }, [archiveStats]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = queryInput.trim();
    navigate(q ? `/past-papers?q=${encodeURIComponent(q)}` : '/past-papers');
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    setJoining(true);
    setStatusFeedback(null);
    try {
      const resData = await classroomApi.joinByCode({ join_code: code });
      setStatusFeedback({
        type: 'success',
        text: resData?.message || `Enrolled in course ${code}`,
      });
      setJoinCodeInput('');
      setShowJoinBox(false);
      await loadAcademicHub();
      if (resData?.offering_id) {
        navigate(`/classroom/${resData.offering_id}`);
      }
    } catch (err: any) {
      setStatusFeedback({
        type: 'error',
        text:
          err?.response?.data?.detail ||
          err?.message ||
          'Please sign in with your JKLU student account to enroll with an elective join code.',
      });
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#0A0A0C] dark:text-[#F5F4F0] selection:bg-[#E04F33] selection:text-white overflow-x-hidden">
      <ScrollProgressBar />

      {/* Unified Minimalist Global Navbar */}
      <GlobalNavbar />

      {/* Full-Viewport AI-Upscaled Anime Campus Loop Hero (Desktop 1080p + Mobile Portrait) */}
      <section className="relative min-h-[100svh] w-full flex items-end bg-[#0E1015] text-[#FAF8F4] overflow-hidden">
        <video
          ref={(el) => {
            if (el) {
              el.defaultMuted = true;
              el.muted = true;
              if (el.paused) el.play().catch(() => {});
            }
          }}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster="/hero/jklu-campus-poster.jpg"
          aria-label="JKLU campus courtyard and Learning Resource Centre"
          className="pointer-events-none select-none hidden md:block absolute inset-0 h-full w-full object-cover object-center -scale-x-100 motion-reduce:hidden"
        >
          <source src="/hero/jklu-campus-loop.mp4" type="video/mp4" />
        </video>
        <img
          src="/hero/jklu-campus-poster.jpg"
          alt="JKLU campus courtyard and Learning Resource Centre"
          className="pointer-events-none select-none hidden motion-reduce:md:block absolute inset-0 h-full w-full object-cover object-center -scale-x-100"
        />
        <video
          ref={(el) => {
            if (el) {
              el.defaultMuted = true;
              el.muted = true;
              if (el.paused) el.play().catch(() => {});
            }
          }}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster="/hero/jklu-campus-mobile-poster.jpg"
          aria-label="JKLU campus courtyard and Learning Resource Centre"
          className="pointer-events-none select-none block md:hidden absolute inset-0 h-full w-full object-cover object-center motion-reduce:hidden"
        >
          <source src="/hero/jklu-campus-mobile.mp4" type="video/mp4" />
        </video>
        <img
          src="/hero/jklu-campus-mobile-poster.jpg"
          alt="JKLU campus courtyard and Learning Resource Centre"
          className="pointer-events-none select-none hidden motion-reduce:block md:hidden absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Top vignette for transparent zero-blur navbar legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,11,16,0.52) 0%, rgba(10,11,16,0.18) 15%, transparent 30%)',
          }}
        />

        {/* Bottom directional scrim for bottom-left copy & bottom-right logos */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'linear-gradient(180deg, transparent 42%, rgba(10,11,16,0.44) 72%, rgba(10,11,16,0.84) 100%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 pb-10 sm:pb-14 lg:pb-16 pt-28 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          {/* Bottom-Left Display Copy & Optical Controls */}
          <div className="lg:col-span-8 space-y-4">
            <h1 className="anim-hero-line font-display text-[36px] sm:text-[52px] lg:text-[62px] font-normal tracking-[-0.028em] leading-[1.03] text-[#FAF8F4] [text-wrap:balance] max-w-[16ch]">
              Academic workspaces &amp; past papers at JKLU.
            </h1>

            <p className="anim-hero-line text-[15px] sm:text-[16px] text-[#F2EFE9]/85 max-w-[44ch] leading-[1.55]">
              Enrolled course classrooms, six years of verified exam papers, and faculty office hours.
            </p>

            <div className="anim-hero-line pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/classroom"
                className="h-11 pl-5 pr-4 rounded-[10px] bg-[#FAF8F4] text-[#0F0F10] hover:bg-[#E04F33] hover:text-white text-[14px] font-medium inline-flex items-center gap-2 transition-colors"
              >
                <span>Open Classrooms</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/past-papers"
                className="h-11 px-4 rounded-[10px] border border-[#FAF8F4]/30 text-[#FAF8F4] hover:border-[#FAF8F4]/70 hover:bg-[#FAF8F4]/10 text-[14px] font-medium inline-flex items-center transition-colors"
              >
                <span>Past Papers Archive</span>
              </Link>
            </div>
          </div>

          {/* Bottom-Right University & Council Logos (hero only) */}
          <div className="anim-hero-line lg:col-span-4 flex items-center lg:justify-end gap-4 sm:gap-5 self-start lg:self-end shrink-0 pb-0.5 max-w-full">
            <img
              src="/white_jklu_logo.png"
              alt="JK Lakshmipat University"
              className="h-[72px] sm:h-[84px] w-auto object-contain select-none"
            />
            <span aria-hidden="true" className="h-10 sm:h-12 w-px bg-[#FAF8F4]/30 shrink-0" />
            <img
              src={(techAffairsLogo as any)?.src || techAffairsLogo}
              alt="Council of Technical Affairs"
              className="h-16 w-16 sm:h-[72px] sm:w-[72px] rounded-[12px] ring-1 ring-inset ring-white/25 object-cover select-none shrink-0"
            />
          </div>
        </div>
      </section>

      {/* Connecting Student Section: Direct Search & Elective Join Console */}
      <section
        ref={consoleSectionRef}
        id="hub-console"
        className="scroll-mt-20 relative z-10 w-full bg-white border-b border-[#E5E2DC] text-[#0F0F10]"
      >
        <div className="max-w-[1320px] w-full mx-auto px-6 sm:px-10 lg:px-14 pt-16 sm:pt-20 pb-0 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7 pb-14 sm:pb-20 space-y-6">
            <h2 className="font-display text-[30px] sm:text-[40px] lg:text-[46px] font-normal tracking-[-0.025em] leading-[1.08] text-[#0F0F10] [text-wrap:balance]">
              Find a paper before tonight&rsquo;s study session, or step straight into class.
            </h2>
            <p className="text-[15.5px] sm:text-[16px] text-[#3A3935] max-w-[52ch] leading-[1.6]">
              Search by course code or subject across B.Tech, BBA, BCA, and B.Des, or use a 7-character key from your professor to join an elective section.
            </p>

            {/* Concentric Command Tray (R_outer = 16px, pad = 6px, R_inner = 10px) */}
            <form
              onSubmit={handleSearchSubmit}
              className="p-1.5 rounded-[16px] bg-[#F5F3EE] border border-[#E2DED5] focus-within:bg-white focus-within:border-[#0F0F10] transition-colors flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#6E6C66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={`Search ${metricsLoaded ? `${metrics.approvedPapers.toLocaleString()} ` : ''}past papers by code (CS1135) or subject…`}
                  className="w-full h-11 pl-10 pr-14 bg-transparent text-[16px] text-[#0F0F10] placeholder:text-[#6E6C66] focus:outline-none"
                />
                {queryInput ? (
                  <button
                    type="button"
                    onClick={() => setQueryInput('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C5B57] hover:text-[#0F0F10]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center absolute right-3 top-1/2 -translate-y-1/2 h-6 px-2 rounded-[6px] bg-white border border-[#DCD8D0] font-mono-tabular text-[12px] text-[#5C5B57]">
                    ⌘K
                  </kbd>
                )}
              </div>
              <button
                type="submit"
                className="h-11 pl-5 pr-4 rounded-[10px] bg-[#0F0F10] hover:bg-[#E04F33] text-[#FAF8F4] text-[14px] font-medium inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <span>Search Archive</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Structured 2-Column Utility Modules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E6E2D8] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[13px] font-medium text-[#5C5B57] shrink-0">Popular</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['CS1135', 'DSA', 'DBMS', 'ID1114'].map((tag) => (
                    <Link
                      key={tag}
                      to={`/past-papers?q=${encodeURIComponent(tag)}`}
                      className="h-7 px-2 rounded-[6px] bg-white border border-[#DCD8D0] hover:border-[#E04F33] hover:text-[#E04F33] font-mono-tabular text-[13px] font-medium text-[#0F0F10] inline-flex items-center transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E6E2D8] flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[#5C5B57]">Elective class</span>
                <button
                  type="button"
                  onClick={() => setShowJoinBox((v) => !v)}
                  className="h-7 px-2.5 rounded-[6px] bg-white border border-[#DCD8D0] hover:border-[#0F0F10] text-[13px] font-medium text-[#0F0F10] inline-flex items-center gap-1.5 transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Join with code</span>
                  {showJoinBox ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {showJoinBox && (
              <form
                onSubmit={handleJoinSubmit}
                className="p-1.5 rounded-[14px] bg-[#F5F3EE] border border-[#E2DED5] flex flex-col sm:flex-row gap-1.5 items-stretch sm:items-center"
              >
                <input
                  type="text"
                  required
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="7-character join code (e.g. JKLU7A2)"
                  className="flex-1 h-10 px-3.5 bg-transparent font-mono-tabular text-[14px] text-[#0F0F10] placeholder:text-[#6E6C66] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="h-10 px-4 rounded-[8px] bg-[#0F0F10] hover:bg-[#E04F33] text-[#FAF8F4] text-[13px] font-medium shrink-0 transition-colors"
                >
                  {joining ? 'Enrolling…' : 'Join Classroom'}
                </button>
              </form>
            )}

            {statusFeedback && (
              <div
                className={`px-3.5 py-2.5 rounded-lg border text-[13px] flex items-center justify-between ${
                  statusFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  {statusFeedback.type === 'error' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{statusFeedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusFeedback(null)}
                  className="font-mono-tabular underline ml-4 shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end self-end">
            <img
              src="/hero/jklu-student-guide.png"
              alt="JKLU student"
              loading="eager"
              className="h-[290px] sm:h-[360px] lg:h-[430px] w-auto object-contain object-bottom select-none mix-blend-multiply"
            />
          </div>
        </div>
      </section>

      {/* Main Content Below the Fold */}
      <main className="relative z-10 flex-1 max-w-[1320px] w-full mx-auto px-6 sm:px-10 lg:px-14 py-12 sm:py-16 space-y-14">
        {/* Interactive Student Walkthrough (Stageshow: Past Papers & Student Classroom) */}
        <section id="student-walkthrough" className="scroll-mt-20">
          <StudentStageshowSection />
        </section>

        {/* 3-Pillar Academic Workspace Overview */}
        <section className="space-y-6 pt-2 border-t border-[#E5E2DC]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-6">
            <h2 className="font-display text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] leading-[1.12] text-[#0F0F10]">
              Academic Workspace
            </h2>
            <p className="text-[14px] text-[#5C5B57]">
              Direct access to archives, course classrooms, and faculty contacts.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Pillar 1: Verified Past Question Papers */}
            <article className="h-full rounded-[16px] border border-[#E5E2DC] bg-white p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#0F0F10]">
                    Past Question Papers
                  </h3>
                  <span className="font-mono-tabular text-[12px] text-[#5C5B57]">
                    {metricsLoaded
                      ? `${metrics.approvedPapers.toLocaleString()} papers · ${metrics.courses.toLocaleString()} courses`
                      : 'Loading...'}
                  </span>
                </div>

                <p className="text-[14px] text-[#5C5B57] leading-[1.55]">
                  End-Term &amp; Mid-Term exam archives (2020–2026) organized by degree, semester, and course code.
                </p>

                {/* Clear Clickable Programme Links with Live Counts */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {ARCHIVE_PROGRAMMES.map((p) => {
                    const liveCount =
                      metrics.byDepartment?.[p.code] ??
                      metrics.byDepartment?.[p.code.replace('.', '')];
                    return (
                      <Link
                        key={p.code}
                        to={`/past-papers?dept=${encodeURIComponent(p.code)}`}
                        className="px-3 py-2 rounded-[10px] border border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#E04F33] hover:text-[#E04F33] transition-colors flex items-center justify-between text-[13px] text-[#0F0F10]"
                      >
                        <span className="font-mono-tabular font-medium">{p.code}</span>
                        <span className="font-mono-tabular text-[12px] text-[#E04F33]">
                          {metricsLoaded ? (liveCount ?? 0) : '—'} ↗
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <Link
                to="/past-papers"
                className="w-full h-10 px-4 rounded-[10px] bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Browse Past Papers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>

            {/* Pillar 2: Course Classrooms (LMS) */}
            <article className="h-full rounded-[16px] border border-[#E5E2DC] bg-white p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#0F0F10]">
                    Course Classrooms
                  </h3>
                  <span className="font-mono-tabular text-[12px] text-[#5C5B57]">
                    {user
                      ? `${offerings.length} assigned`
                      : `${metricsLoaded ? metrics.activeClassrooms : '—'} active`}
                  </span>
                </div>

                <p className="text-[14px] text-[#5C5B57] leading-[1.55]">
                  Private per-course workspaces scoped to enrolled @jklu.edu.in students, faculty, and TAs.
                </p>

                <ul className="space-y-2 text-[13px] text-[#3A3935] pt-1">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#E04F33] shrink-0 mt-0.5" />
                    <span>Announcements &amp; TA-verified Q&amp;A streams</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#E04F33] shrink-0 mt-0.5" />
                    <span>Drive-linked submissions with SHA-256 verification</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#E04F33] shrink-0 mt-0.5" />
                    <span>TCS iON roster sync &amp; attendance tracking</span>
                  </li>
                </ul>

                {user && offerings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {offerings.slice(0, 3).map((o) => (
                      <Link
                        key={o.id}
                        to={`/classroom/${o.id}`}
                        className="px-2.5 py-1 rounded-[8px] border border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#E04F33] hover:text-[#E04F33] font-mono-tabular text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
                      >
                        <span>{o.course_code}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {user ? (
                  <>
                    <Link
                      to="/classroom"
                      className="w-full h-10 px-4 rounded-[10px] bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Open My Classrooms</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {isProfessorOrAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowReleaseModal(true)}
                        className="w-full h-9 px-4 rounded-[10px] border border-[#E5E2DC] hover:border-[#0F0F10] text-[13px] font-medium text-[#0F0F10] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Release New Classroom</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      to="/login?next=%2Fclassroom"
                      className="w-full h-10 px-4 rounded-[10px] bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Sign In to Access Classrooms</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setShowJoinBox(true);
                        consoleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="text-[12px] font-mono-tabular text-[#5C5B57] hover:text-[#E04F33] text-center transition-colors"
                    >
                      Or enroll with an elective Join Code ↑
                    </button>
                  </div>
                )}
              </div>
            </article>

            {/* Pillar 3: Faculty & TA Directory */}
            <article className="h-full rounded-[16px] border border-[#E5E2DC] bg-white p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#0F0F10]">
                    Faculty &amp; TAs
                  </h3>
                  <span className="font-mono-tabular text-[12px] text-[#5C5B57]">
                    {metricsLoaded ? metrics.facultyCount : faculty.length} faculty · {uniqueTaCount} TAs
                  </span>
                </div>

                <p className="text-[14px] text-[#5C5B57] leading-[1.55]">
                  Look up professors, co-instructors, cabin locations, emails, and Teaching Assistant contacts.
                </p>

                {/* Clear 1-Click School Buttons with Live Counts */}
                <div className="space-y-2 pt-1">
                  {SCHOOLS.map((sc) => (
                    <Link
                      key={sc.code}
                      to={`/faculty?school=${sc.code}`}
                      className="px-3.5 py-2 rounded-[10px] border border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#0F0F10] transition-colors flex items-center justify-between gap-2 text-[13px] text-[#0F0F10]"
                    >
                      <span className="truncate">
                        <strong className="font-mono-tabular font-medium">{sc.code}</strong>{' '}
                        <span className="text-[#5C5B57]">· {sc.name}</span>
                      </span>
                      <span className="font-mono-tabular text-[12px] text-[#5C5B57] shrink-0">
                        {schoolCounts[sc.code] || 0} ↗
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                to="/faculty"
                className="w-full h-10 px-4 rounded-[10px] border border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#0F0F10] text-[13px] font-medium text-[#0F0F10] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Explore Faculty Directory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>
          </div>
        </section>

        {/* Interactive Archive Coverage Heatmap & Exam Mix */}
        {heatmapSeries.length > 0 && (
          <section className="rounded-[16px] border border-[#E5E2DC] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[24px] sm:text-[28px] font-normal tracking-[-0.02em] leading-[1.15] text-[#0F0F10]">
                  Coverage by Programme &amp; Exam Session
                </h2>
                <p className="text-[14px] text-[#5C5B57] mt-1">
                  Click any heatmap cell, trend node, or exam bar segment to jump straight into matching Past Papers.
                </p>
              </div>

              <Link
                to="/past-papers"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[10px] text-[13px] font-medium bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] transition-colors shrink-0"
              >
                <span>Open Full Archive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8">
                <Suspense
                  fallback={
                    <div className="h-56 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] animate-pulse" />
                  }
                >
                  <LazyArchiveHeatmap
                    data={heatmapSeries}
                    onSelectCell={(prog, yr) =>
                      navigate(
                        `/past-papers?dept=${encodeURIComponent(prog)}&year=${encodeURIComponent(yr)}`
                      )
                    }
                  />
                </Suspense>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-mono-tabular text-[#5C5B57] font-medium">
                      Papers Per Year (2020–2026)
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#E04F33]">
                      {archiveStats?.total?.toLocaleString() || metrics.approvedPapers.toLocaleString()}
                    </span>
                  </div>
                  <Sparkline
                    data={yearTrendPoints}
                    height={54}
                    accentColor="#E04F33"
                    unitLabel="papers"
                    ariaLabel="Archive growth across sessions"
                    onSelectPoint={(pt) =>
                      navigate(`/past-papers?year=${encodeURIComponent(pt.label)}`)
                    }
                  />
                  <p className="text-[12px] text-[#5C5B57]">
                    Click any year point to filter that session.
                  </p>
                </div>

                {examMixSegments.length > 0 && (
                  <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2.5">
                    <div className="text-[12px] font-mono-tabular text-[#5C5B57] font-medium">
                      Exam Type Mix
                    </div>
                    <ProportionBar
                      segments={examMixSegments}
                      unitLabel="papers"
                      ariaLabel="Exam type breakdown"
                      onSelect={(typeId) =>
                        navigate(`/past-papers?type=${encodeURIComponent(typeId)}`)
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Signed-In User's Assigned Classrooms (Only rendered when user has enrolled/taught courses) */}
        {user && offerings.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[24px] sm:text-[28px] font-normal tracking-[-0.02em] text-[#0F0F10]">
                Your Active Classrooms ({offerings.length})
              </h2>
              <Link
                to="/classroom"
                className="text-[13px] font-medium text-[#5C5B57] hover:text-[#E04F33] inline-flex items-center gap-1 transition-colors"
              >
                <span>Open Full LMS</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {offerings.map((c) => {
                const statusLabel = c.is_instructor
                  ? c.join_code
                    ? `INSTRUCTOR · ${c.join_code}`
                    : 'INSTRUCTOR'
                  : c.is_ta
                    ? 'COURSE TA'
                    : c.is_enrolled
                      ? 'ENROLLED'
                      : 'ASSIGNED';
                return (
                  <article
                    key={c.id}
                    className="rounded-[16px] border border-[#E5E2DC] bg-white p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                          {c.course_code}{' '}
                          <span className="font-normal text-[#5C5B57]">
                            · {c.programme} Sem {c.semester}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-[11px] font-semibold text-emerald-700">
                          {statusLabel}
                        </span>
                      </div>

                      <h3 className="font-semibold text-[16px] leading-snug text-[#0F0F10]">{c.course_name}</h3>

                      <p className="font-mono-tabular text-[12px] text-[#5C5B57]">
                        Batch {c.batch_year} · {c.enrolled_count || 0} enrolled
                      </p>

                      {c.instructors?.length > 0 && (
                        <p className="text-[13px] text-[#5C5B57] truncate pt-2 border-t border-[#E5E2DC]">
                          {c.instructors.map((i: any) => i.name).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        to={`/past-papers?q=${encodeURIComponent(c.course_code)}`}
                        className="h-9 px-3 rounded-[10px] border border-[#E5E2DC] text-[13px] font-medium text-[#0F0F10] inline-flex items-center justify-center hover:border-[#E04F33] hover:text-[#E04F33] transition-colors"
                      >
                        Papers ↗
                      </Link>
                      <Link
                        to={`/classroom/${c.id}`}
                        className="h-9 px-3 rounded-[10px] bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] text-[13px] font-medium inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Faculty Directory Quick Preview */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[24px] sm:text-[28px] font-normal tracking-[-0.02em] text-[#0F0F10]">
              Faculty &amp; Public TA Directory
            </h2>
            <Link
              to="/faculty"
              className="text-[13px] font-medium text-[#5C5B57] hover:text-[#E04F33] inline-flex items-center gap-1 transition-colors"
            >
              <span>View Full Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 rounded-[16px] border border-[#E5E2DC] bg-white text-center text-[13px] font-mono-tabular text-[#5C5B57]">
              Loading faculty directory...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {faculty.slice(0, 4).map((prof) => {
                const cardStyle = resolveFacultyCardStyle(prof.card_style);
                const initials = String(prof.name || 'JK')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p: string) => p[0] || '')
                  .join('')
                  .toUpperCase();
                return (
                <article
                  key={prof.user_id}
                  className="relative overflow-hidden rounded-[16px] border border-[#E5E2DC] bg-white p-5 space-y-3"
                >
                  <FacultyCardPatternArt
                    styleId={cardStyle.id}
                    accent={cardStyle.accentHex}
                    secondary={cardStyle.secondaryHex}
                    compact
                  />
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {prof.photo_path ? (
                        <img
                          src={prof.photo_path}
                          alt={prof.name}
                          className="w-11 h-11 rounded-[10px] object-cover shrink-0 border border-[#E5E2DC]"
                        />
                      ) : (
                        <div
                          className={`w-11 h-11 rounded-[10px] ${cardStyle.avatarBg} text-white font-semibold text-sm flex items-center justify-center shrink-0`}
                        >
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-[15px] text-[#0F0F10] truncate">{prof.name}</h3>
                          <span className="px-2 py-0.5 rounded-[6px] font-mono-tabular text-[11px] bg-[#FAF9F6] border border-[#E5E2DC] text-[#5C5B57]">
                            {prof.school}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#5C5B57] mt-0.5 truncate">
                          {prof.designation}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[12px] text-[#5C5B57] shrink-0">
                      {(prof.programmes || []).join(' · ')}
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] pt-2.5 border-t border-[#E5E2DC]">
                    <a
                      href={`mailto:${prof.public_email}`}
                      className="inline-flex items-center gap-1.5 text-[#0F0F10] hover:text-[#E04F33] truncate transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#5C5B57] shrink-0" />
                      <span className="truncate">{prof.public_email}</span>
                    </a>
                    {prof.public_phone && (
                      <a
                        href={`tel:${prof.public_phone}`}
                        className="inline-flex items-center gap-1.5 font-mono-tabular text-[#5C5B57] hover:text-[#0F0F10] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#5C5B57] shrink-0" />
                        <span>{prof.public_phone}</span>
                      </a>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[12px] font-mono-tabular text-[#5C5B57] mr-1">
                      Papers:
                    </span>
                    {(prof.courses || []).map((c: any) => (
                      <Link
                        key={c.offering_id}
                        to={`/past-papers?q=${encodeURIComponent(c.course_code)}`}
                        className="px-2.5 py-1 rounded-[8px] font-mono-tabular text-[12px] border border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#E04F33] hover:text-[#E04F33] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>{c.course_code}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Professor / Admin Modal: Release New Course Classroom */}
      <ReleaseCourseModal
        isOpen={showReleaseModal}
        onClose={() => setShowReleaseModal(false)}
        isAdmin={Boolean(user?.is_admin || user?.admin_role === 'full_admin')}
        onSuccess={async (data) => {
          setShowReleaseModal(false);
          setStatusFeedback({
            type: 'success',
            text: data?.message || 'Course classroom released & students enrolled.',
          });
          await loadAcademicHub();
          if (data?.offering?.id) {
            navigate(`/classroom/${data.offering.id}`);
          }
        }}
      />

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
};

export default HomePage;
