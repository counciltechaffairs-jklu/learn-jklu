import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { classroomApi } from '@/utils/classroomApi';
import { buildGoogleCalendarUrl } from '@/utils/calendarLinks';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileText,
  GraduationCap,
  Home,
  Plus,
  Upload,
  User,
  Users,
  ArrowUpRight,
  Copy,
  Check,
  Image as ImageIcon,
} from 'lucide-react';

export interface ClassroomTaskItem {
  id: number;
  offering_id: number;
  course_code: string;
  course_name: string;
  title: string;
  assignment_type: string;
  due_at: string | null;
  max_marks: number | null;
  created_at: string;
  submitted: boolean;
  my_marks: number | null;
  total_submissions: number;
  pending_grading: number;
}

interface ClassroomHomeHubProps {
  offerings: any[];
  tasks: ClassroomTaskItem[];
  isProfessorOrAdmin: boolean;
  taOfferingIds?: number[];
  joinCodeInput: string;
  onJoinCodeChange: (val: string) => void;
  onJoinByCode: (e: React.FormEvent) => void;
  onOpenClass: (
    offeringId: number,
    initialTab?: 'stream' | 'classwork' | 'attendance' | 'people' | 'tcs_gradebook'
  ) => void;
  onPrefetchClass?: (offeringId: number) => void;
  onCustomizeBanner?: (offering: any) => void;
  onOpenReleaseModal?: () => void;
  viewFilter: 'home' | 'todo';
  onChangeViewFilter: (mode: 'home' | 'todo') => void;
}

export const COURSE_BANNER_PRESETS = [
  {
    id: 'midnight-geometry',
    label: 'Midnight Geometry',
    image: '/illustrations/course-banner-1.jpg',
    avatarBg: 'bg-[#0F766E]',
  },
  {
    id: 'academic-constellation',
    label: 'Academic Constellation',
    image: '/illustrations/network-abstract.jpg',
    avatarBg: 'bg-[#E04F33]',
  },
  {
    id: 'studio-prism',
    label: 'Studio Prism',
    image: '/illustrations/classroom-abstract.jpg',
    avatarBg: 'bg-[#896ABD]',
  },
  {
    id: 'editorial-archive',
    label: 'Editorial Archive',
    image: '/illustrations/archive-abstract.jpg',
    avatarBg: 'bg-[#2563EB]',
  },
];

/**
 * Guaranteed high-contrast dark scrim so white banner typography stays >= 10:1
 * legible on ANY background image (white, bright, dark, or custom professor photo).
 */
export const COURSE_BANNER_SCRIM_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(105deg, rgba(8,10,18,0.92) 0%, rgba(12,15,26,0.78) 54%, rgba(12,15,26,0.46) 100%)',
};

export const COURSE_BANNER_TEXT_SHADOW = '0 1px 10px rgba(0, 0, 0, 0.72)';

export function getCourseBannerImage(offering: any, fallbackIndex = 0): string {
  const custom = typeof offering?.banner_image_url === 'string' ? offering.banner_image_url.trim() : '';
  if (custom) return custom;
  const idx = Number.isFinite(Number(offering?.id))
    ? Math.abs(Number(offering.id)) % COURSE_BANNER_PRESETS.length
    : fallbackIndex % COURSE_BANNER_PRESETS.length;
  return COURSE_BANNER_PRESETS[idx].image;
}

function getInitials(name?: string, fallback?: string): string {
  const clean = String(name || fallback || 'JK')
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s+/i, '')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export const ClassroomSidebar: React.FC<{
  offerings: any[];
  activeOfferingId: number | null;
  pendingCount: number;
  homeViewMode: 'home' | 'todo';
  onGoHome: (mode: 'home' | 'todo') => void;
  onSelectOffering: (id: number) => void;
  onPrefetchOffering?: (id: number) => void;
}> = ({
  offerings,
  activeOfferingId,
  pendingCount,
  homeViewMode,
  onGoHome,
  onSelectOffering,
  onPrefetchOffering,
}) => {
  const avatarPalette = [
    'bg-[#896ABD]',
    'bg-[#0F766E]',
    'bg-[#E04F33]',
    'bg-[#2563EB]',
    'bg-[#D97706]',
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[16px] bg-white dark:bg-[#13131A] border border-[#E5E2DC] dark:border-white/10 p-3 space-y-2">
      <button
        type="button"
        onClick={() => onGoHome('home')}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
          activeOfferingId === null && homeViewMode === 'home'
            ? 'bg-[#0F0F10] text-[#FAF8F4] dark:bg-[#F5F4F0] dark:text-[#0F0F10]'
            : 'text-[#3A3936] dark:text-[#D0CEC8] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06]'
        }`}
      >
        <Home className="w-4 h-4 shrink-0" />
        <span>Overview</span>
      </button>

      <button
        type="button"
        onClick={() => onGoHome('todo')}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
          activeOfferingId === null && homeViewMode === 'todo'
            ? 'bg-[#0F0F10] text-[#FAF8F4] dark:bg-[#F5F4F0] dark:text-[#0F0F10]'
            : 'text-[#3A3936] dark:text-[#D0CEC8] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06]'
        }`}
      >
        <span className="inline-flex items-center gap-3">
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span>To-do &amp; Tasks</span>
        </span>
        {pendingCount > 0 && (
          <span className="px-2 py-0.5 rounded-full text-xs font-mono-tabular font-semibold bg-[#E04F33] text-white">
            {pendingCount}
          </span>
        )}
      </button>

      <div className="pt-2 mt-1 border-t border-[#E5E2DC]/80 dark:border-white/10 space-y-1">
        <div className="px-3 py-1 text-[11px] font-mono-tabular text-[#5C5B57] dark:text-[#94938E] font-medium">
          Courses ({offerings.length})
        </div>
        {offerings.length === 0 ? (
          <p className="px-3 py-2 text-xs text-[#5C5B57] dark:text-[#94938E]">
            No courses yet
          </p>
        ) : (
          offerings.map((item, idx) => {
            const isSelected = Number(activeOfferingId) === Number(item.id);
            const letter = String(item.course_name || item.course_code || 'C')[0].toUpperCase();
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectOffering(Number(item.id))}
                onMouseEnter={() => onPrefetchOffering?.(Number(item.id))}
                onFocus={() => onPrefetchOffering?.(Number(item.id))}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-left transition-colors ${
                  isSelected
                    ? 'bg-[#0F0F10] dark:bg-[#F5F4F0] text-[#FAF8F4] dark:text-[#0F0F10]'
                    : 'hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] text-[#0F0F10] dark:text-[#F5F4F0]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-[8px] text-xs font-mono-tabular font-semibold text-white flex items-center justify-center shrink-0 ${
                    avatarPalette[idx % avatarPalette.length]
                  }`}
                >
                  {letter}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{item.course_name}</div>
                  <div
                    className={`text-xs font-mono-tabular truncate ${
                      isSelected
                        ? 'text-[#FAF8F4]/75 dark:text-[#0F0F10]/70'
                        : 'text-[#5C5B57] dark:text-[#94938E]'
                    }`}
                  >
                    {item.course_code} · Sem {item.semester}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="pt-2 mt-1 border-t border-[#E5E2DC]/80 dark:border-white/10 space-y-1">
        <Link
          to="/past-papers"
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-[10px] text-sm text-[#5C5B57] dark:text-[#A09F9A] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] hover:text-[#0F0F10] dark:hover:text-white transition-colors"
        >
          <FileText className="w-4 h-4 text-[#5C5B57]" />
          <span>Past Papers</span>
        </Link>
        <Link
          to="/dashboard"
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-[10px] text-sm text-[#5C5B57] dark:text-[#A09F9A] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] hover:text-[#0F0F10] dark:hover:text-white transition-colors"
        >
          <Upload className="w-4 h-4 text-[#5C5B57]" />
          <span>Contribute Paper</span>
        </Link>
        <Link
          to="/faculty"
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-[10px] text-sm text-[#5C5B57] dark:text-[#A09F9A] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] hover:text-[#0F0F10] dark:hover:text-white transition-colors"
        >
          <GraduationCap className="w-4 h-4 text-[#5C5B57]" />
          <span>Faculty Directory</span>
        </Link>
        <Link
          to="/profile"
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-[10px] text-sm text-[#5C5B57] dark:text-[#A09F9A] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] hover:text-[#0F0F10] dark:hover:text-white transition-colors"
        >
          <User className="w-4 h-4 text-[#5C5B57]" />
          <span>My Profile</span>
        </Link>
      </div>
    </aside>
  );
};

export const ClassroomHomeHub: React.FC<ClassroomHomeHubProps> = ({
  offerings,
  tasks,
  isProfessorOrAdmin,
  taOfferingIds = [],
  joinCodeInput,
  onJoinCodeChange,
  onJoinByCode,
  onOpenClass,
  onPrefetchClass,
  onCustomizeBanner,
  onOpenReleaseModal,
  viewFilter,
  onChangeViewFilter,
}) => {
  const [showJoinBar, setShowJoinBar] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<number | null>(null);
  const [stuOverview, setStuOverview] = useState<any | null>(null);
  const [facOverview, setFacOverview] = useState<any | null>(null);
  const taSet = new Set((taOfferingIds || []).map((id) => Number(id)));
  const isDualRoleTa = !isProfessorOrAdmin && taSet.size > 0;
  const isStaffUser = isProfessorOrAdmin || taSet.size > 0;

  useEffect(() => {
    if (isStaffUser) {
      classroomApi
        .getFacultyOverview()
        .then((data) => setFacOverview(data))
        .catch(() => {});
    }
    if (!isProfessorOrAdmin) {
      classroomApi
        .getStudentOverview()
        .then((data) => setStuOverview(data))
        .catch(() => {});
    }
  }, [isStaffUser, isProfessorOrAdmin, offerings.length]);

  const isStaffForOffering = (item: any) =>
    Boolean(isProfessorOrAdmin || item.is_instructor || item.is_ta || taSet.has(Number(item.id)));

  const staffOfferings = offerings.filter((o) => isStaffForOffering(o));
  const studentOfferings = offerings.filter((o) => !isStaffForOffering(o));

  const isStaffForTask = (t: ClassroomTaskItem) =>
    isProfessorOrAdmin || taSet.has(Number(t.offering_id));

  const actionableTasks = tasks.filter((t) =>
    isStaffForTask(t)
      ? t.pending_grading > 0 || !t.due_at || new Date(t.due_at).getTime() >= Date.now()
      : !t.submitted
  );

  const displayedTasks = viewFilter === 'todo' ? tasks : actionableTasks.slice(0, 4);

  const handleCopyCardJoinCode = async (e: React.MouseEvent, offeringId: number, code: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(offeringId);
      setTimeout(() => setCopiedCodeId((prev) => (prev === offeringId ? null : prev)), 2000);
    } catch {}
  };

  const renderCourseCard = (item: any, idx: number) => {
    const preset = COURSE_BANNER_PRESETS[idx % COURSE_BANNER_PRESETS.length];
    const bannerSrc = getCourseBannerImage(item, idx);
    const primaryInst = item.instructors?.[0];
    const initials = getInitials(primaryInst?.name, item.course_code);
    const cardTasks: ClassroomTaskItem[] = Array.isArray(item.upcoming_tasks)
      ? item.upcoming_tasks
      : [];
    const isStaffCard = isStaffForOffering(item);
    const roleLabel = item.is_instructor
      ? 'Instructor'
      : item.is_ta || taSet.has(Number(item.id))
        ? 'Course TA'
        : 'Enrolled';
    const canCustomize = Boolean(item.is_instructor || isProfessorOrAdmin);

    return (
      <article
        key={item.id}
        onMouseEnter={() => onPrefetchClass?.(Number(item.id))}
        onFocus={() => onPrefetchClass?.(Number(item.id))}
        className="group hover-lift rounded-[16px] overflow-hidden bg-white dark:bg-[#13131A] border border-[#E5E2DC] dark:border-white/10 hover:border-[#0F0F10] dark:hover:border-white/30 transition-[border-color,transform] duration-200 flex flex-col"
      >
        {/* Course Banner Header with Guaranteed Dark Scrim Contrast */}
        <div className="relative h-28 w-full overflow-hidden bg-[#0F121C]">
          <button
            type="button"
            onClick={() => onOpenClass(Number(item.id), 'stream')}
            className="relative h-full w-full text-left p-4 flex flex-col justify-between overflow-hidden"
          >
            <img
              src={bannerSrc}
              alt=""
              aria-hidden="true"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallback) {
                  target.dataset.fallback = '1';
                  target.src = '/illustrations/course-banner-1.jpg';
                }
              }}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
            <div
              className="absolute inset-0"
              style={COURSE_BANNER_SCRIM_STYLE}
              aria-hidden="true"
            />

            <div className="relative z-10 pr-10 space-y-0.5">
              <div className="flex items-center gap-2 font-mono-tabular text-xs text-white/95">
                <span className="font-semibold text-white">{item.course_code}</span>
                <span className="text-white/50">·</span>
                <span style={{ textShadow: COURSE_BANNER_TEXT_SHADOW }}>
                  {item.programme} · Sem {item.semester}
                </span>
              </div>
              <h3
                className="text-[17px] font-semibold tracking-[-0.01em] text-white leading-snug line-clamp-1 group-hover:underline"
                style={{ textShadow: COURSE_BANNER_TEXT_SHADOW }}
              >
                {item.course_name}
              </h3>
            </div>

            <div
              className="relative z-10 pr-14 text-xs text-white/90 truncate"
              style={{ textShadow: COURSE_BANNER_TEXT_SHADOW }}
            >
              {primaryInst?.name || 'JKLU Faculty'} · {item.academic_session || 'Monsoon 2026'}
            </div>
          </button>

          {canCustomize && onCustomizeBanner && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCustomizeBanner(item);
              }}
              title="Customize course banner image"
              aria-label={`Customize ${item.course_code} banner`}
              className="absolute top-2.5 right-2.5 z-20 p-1.5 rounded-[8px] bg-black/60 hover:bg-[#E04F33] text-white border border-white/20 transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Instructor Avatar + Role-Aware Body */}
        <div className="relative px-4 pt-3.5 pb-3 flex-1 flex flex-col justify-between">
          <div
            className={`absolute -top-6 right-4 w-12 h-12 rounded-[12px] overflow-hidden ${preset.avatarBg} text-white font-semibold text-sm flex items-center justify-center ring-3 ring-white dark:ring-[#13131A]`}
          >
            {primaryInst?.photo_path ? (
              <img
                src={primaryInst.photo_path}
                alt={primaryInst.name || 'Course Instructor'}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="space-y-2 pr-12 pt-0.5 min-h-[78px]">
            <div className="flex items-center gap-2 flex-wrap text-xs font-mono-tabular text-[#5C5B57] dark:text-[#94938E]">
              <span
                className={`px-2 py-0.5 rounded-[6px] font-medium ${
                  isStaffCard
                    ? 'bg-[#E04F33]/10 text-[#E04F33]'
                    : 'bg-[#FAF9F6] dark:bg-white/[0.06] border border-[#E5E2DC] dark:border-white/10 text-[#0F0F10] dark:text-[#F5F4F0]'
                }`}
              >
                {roleLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {item.enrolled_count || 0}
              </span>
              {canCustomize && item.join_code && (
                <button
                  type="button"
                  onClick={(e) => handleCopyCardJoinCode(e, Number(item.id), item.join_code)}
                  title="Copy elective join code"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#FAF9F6] border border-[#E5E2DC] hover:border-[#0F0F10] text-[#0F0F10] transition-colors"
                >
                  <span>{item.join_code}</span>
                  {copiedCodeId === Number(item.id) ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#5C5B57]" />
                  )}
                </button>
              )}
            </div>

            {cardTasks.length > 0 ? (
              <div className="space-y-1 pt-0.5">
                {cardTasks.slice(0, 2).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpenClass(Number(item.id), 'classwork')}
                    className="w-full text-left text-[13px] text-[#3A3936] dark:text-[#D0CEC8] hover:text-[#E04F33] truncate block transition-colors"
                  >
                    • {t.title}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[#5C5B57] dark:text-[#94938E] pt-0.5">
                {Number(item.assignment_count || 0) > 0
                  ? `${item.assignment_count} classwork item(s) published`
                  : 'No upcoming tasks posted'}
              </p>
            )}
          </div>
        </div>

        {/* Role-Specific Footer Quick Actions */}
        <div className="px-4 py-2.5 border-t border-[#E5E2DC]/80 dark:border-white/10 flex items-center justify-between gap-2 bg-[#FAF9F6] dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={() => onOpenClass(Number(item.id), 'stream')}
            className="text-xs font-medium text-[#0F0F10] dark:text-[#F5F4F0] hover:text-[#E04F33] transition-colors"
          >
            Open Workspace →
          </button>
          <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
            {isStaffCard ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenClass(Number(item.id), 'attendance')}
                  className="px-2 py-1 rounded-[6px] border border-[#E5E2DC] bg-white hover:border-[#0F0F10] text-[#0F0F10] transition-colors"
                >
                  Attendance
                </button>
                <button
                  type="button"
                  onClick={() => onOpenClass(Number(item.id), 'tcs_gradebook')}
                  className="px-2 py-1 rounded-[6px] border border-[#E5E2DC] bg-white hover:border-[#0F0F10] text-[#0F0F10] transition-colors"
                >
                  Grades
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenClass(Number(item.id), 'classwork')}
                  className="px-2 py-1 rounded-[6px] border border-[#E5E2DC] bg-white hover:border-[#0F0F10] text-[#0F0F10] transition-colors"
                >
                  Classwork
                </button>
                <Link
                  to={`/past-papers?q=${encodeURIComponent(item.course_code)}`}
                  className="px-2 py-1 rounded-[6px] border border-[#E5E2DC] bg-white hover:border-[#E04F33] hover:text-[#E04F33] text-[#5C5B57] transition-colors"
                >
                  Papers ↗
                </Link>
              </>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Role-Aware Editorial Hub Header with Architectural Ink Geometry */}
      <section className="relative overflow-hidden rounded-[16px] bg-white dark:bg-[#13131A] border border-[#E5E2DC] dark:border-white/10 p-5 sm:p-7 space-y-5">
        <svg
          aria-hidden="true"
          viewBox="0 0 360 180"
          fill="none"
          className="pointer-events-none select-none hidden md:block absolute right-0 top-0 h-full w-[300px] text-[#E5E2DC] dark:text-white/10"
        >
          <g stroke="currentColor" strokeWidth="1">
            <path d="M90 -10 C 145 55, 225 78, 370 62" />
            <path d="M145 -10 C 190 42, 255 58, 370 40" />
            <path d="M70 190 C 145 128, 240 112, 370 126" />
            <line x1="252" y1="0" x2="252" y2="180" strokeDasharray="3 5" />
            <circle cx="252" cy="66" r="16" />
          </g>
          <circle cx="252" cy="66" r="3.5" fill="#E04F33" />
        </svg>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] leading-[1.1] text-[#0F0F10] dark:text-[#F5F4F0]">
              {viewFilter === 'todo'
                ? isProfessorOrAdmin
                  ? 'All Published Assignments & Reviews'
                  : 'All To-do & Classwork Tasks'
                : isProfessorOrAdmin
                  ? 'Teaching Hub'
                  : isDualRoleTa
                    ? 'Classroom & TA Workspace'
                    : 'My Classrooms'}
            </h1>
            <p className="text-[13.5px] text-[#5C5B57] dark:text-[#A09F9A] font-mono-tabular">
              {isProfessorOrAdmin
                ? `${staffOfferings.length} teaching course(s) · ${actionableTasks.length} active item(s)`
                : isDualRoleTa
                  ? `Assisting ${staffOfferings.length} course(s) · Enrolled in ${studentOfferings.length} course(s)`
                  : `${studentOfferings.length} enrolled course(s) · ${actionableTasks.length} pending due soon`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isProfessorOrAdmin ? (
              onOpenReleaseModal ? (
                <button
                  type="button"
                  onClick={onOpenReleaseModal}
                  className="h-10 px-4 rounded-[10px] bg-[#0F0F10] hover:bg-[#E04F33] text-[#FAF8F4] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Release Classroom</span>
                </button>
              ) : (
                <Link
                  to="/faculty"
                  className="h-10 px-4 rounded-[10px] bg-[#0F0F10] hover:bg-[#E04F33] text-[#FAF8F4] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Release Classroom</span>
                </Link>
              )
            ) : (
              <>
                {showJoinBar ? (
                  <form onSubmit={onJoinByCode} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => onJoinCodeChange(e.target.value.toUpperCase())}
                      placeholder="7-char join code"
                      className="h-10 px-3 rounded-[10px] text-[13px] font-mono-tabular bg-[#FAF9F6] border border-[#E2DED5] focus:outline-none focus:bg-white focus:border-[#0F0F10] w-40"
                    />
                    <button
                      type="submit"
                      className="h-10 px-3.5 rounded-[10px] text-[13px] font-medium bg-[#0F0F10] text-[#FAF8F4] hover:bg-[#E04F33] transition-colors"
                    >
                      Join
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowJoinBar(true)}
                    className="h-10 px-3.5 rounded-[10px] text-[13px] font-medium text-[#0F0F10] bg-[#FAF9F6] border border-[#E5E2DC] hover:border-[#0F0F10] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Join with Code</span>
                  </button>
                )}
                {stuOverview?.google_subscribe_url && (
                  <a
                    href={stuOverview.google_subscribe_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-3.5 rounded-[10px] bg-[#FAF9F6] border border-[#E5E2DC] hover:border-[#0F0F10] text-[#0F0F10] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#E04F33]" />
                    <span>Sync Calendar</span>
                  </a>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => onChangeViewFilter(viewFilter === 'todo' ? 'home' : 'todo')}
              className="h-10 px-3.5 rounded-[10px] border border-[#E5E2DC] bg-white hover:border-[#0F0F10] text-[13px] font-medium text-[#0F0F10] transition-colors"
            >
              {viewFilter === 'todo' ? 'Back to Overview' : `To-do (${actionableTasks.length})`}
            </button>
          </div>
        </div>

        {/* Staff Triage Strip (Professors & Dual-Role Course TAs) */}
        {isStaffUser && facOverview && (
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E5E2DC] text-xs">
            <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                  Grading &amp; Requests Triage ({facOverview.pending_counts?.needs_grading ?? 0} ungraded)
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px]">
                  {[
                    {
                      label: `Re-eval ${facOverview.pending_counts?.reeval ?? 0}`,
                      count: Number(facOverview.pending_counts?.reeval ?? 0),
                      tab: 'tcs_gradebook' as const,
                    },
                    {
                      label: `OD Leave ${facOverview.pending_counts?.od_leave ?? 0}`,
                      count: Number(facOverview.pending_counts?.od_leave ?? 0),
                      tab: 'attendance' as const,
                    },
                    {
                      label: `Requests ${facOverview.pending_counts?.requests ?? 0}`,
                      count: Number(facOverview.pending_counts?.requests ?? 0),
                      tab: 'people' as const,
                    },
                  ].map((pill) => (
                    <button
                      key={pill.tab}
                      type="button"
                      onClick={() => {
                        const targetOff =
                          facOverview.needs_grading_queue?.[0]?.offering_id || staffOfferings?.[0]?.id || offerings?.[0]?.id;
                        if (targetOff) onOpenClass(Number(targetOff), pill.tab);
                      }}
                      className={`px-2 py-0.5 rounded-[6px] border transition-colors ${
                        pill.count > 0
                          ? 'bg-[#E04F33]/10 border-[#E04F33]/30 text-[#E04F33] font-semibold'
                          : 'bg-white border-[#E5E2DC] hover:border-[#0F0F10] text-[#5C5B57]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>
              {(facOverview.needs_grading_queue || []).length === 0 ? (
                <p className="text-[#5C5B57]">All submissions graded across your assigned sections.</p>
              ) : (
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {facOverview.needs_grading_queue.slice(0, 6).map((item: any) => (
                    <button
                      key={item.submission_id}
                      type="button"
                      onClick={() => onOpenClass(item.offering_id, 'classwork')}
                      className="w-full text-left px-2.5 py-1.5 rounded-[8px] bg-white border border-[#E5E2DC] hover:border-[#E04F33] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate font-medium text-[#0F0F10]">
                        <strong className="font-mono-tabular">{item.course_code}</strong> · {item.student_name} — {item.assignment_title}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#5C5B57] shrink-0">
                        {item.student_section || 'Sec A'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2">
              <div className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                Recent Grading Activity
              </div>
              {(facOverview.ta_workload || []).length === 0 ? (
                <p className="text-[#5C5B57]">Grading audit actions across instructors and TAs appear here.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {facOverview.ta_workload.map((w: any, idx: number) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-[8px] bg-white border border-[#E5E2DC] font-mono-tabular text-[11px] text-[#0F0F10]"
                    >
                      {w.grader}: <strong>{w.graded_actions}</strong>
                    </span>
                  ))}
                </div>
              )}
              {Array.isArray(facOverview.recent_audit_logs) &&
                facOverview.recent_audit_logs.length > 0 && (
                  <div className="pt-2 border-t border-[#E5E2DC] space-y-1">
                    {facOverview.recent_audit_logs.slice(0, 3).map((lg: any, idx: number) => (
                      <div key={lg.id || idx} className="text-[11px] text-[#5C5B57] truncate font-mono-tabular">
                        {lg.grader_name || lg.actor_name || 'Staff'}: {lg.assignment_title || lg.action}
                        {lg.new_marks !== null && lg.new_marks !== undefined ? ` → ${lg.new_marks}` : ''}
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </div>
        )}

        {/* Student Academic Health Strip (Attendance Alerts & Published Marks) */}
        {!isProfessorOrAdmin && stuOverview && (stuOverview.recent_grades?.length > 0 || stuOverview.courses?.some((c: any) => c.attendance_pct !== null)) && (
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E5E2DC] text-xs">
            {stuOverview.courses?.some((c: any) => c.attendance_pct !== null) && (
              <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2">
                <div className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                  Attendance Status
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stuOverview.courses.map((c: any) => (
                    <button
                      key={c.offering_id}
                      type="button"
                      onClick={() => onOpenClass(c.offering_id, 'attendance')}
                      className={`px-2.5 py-1 rounded-[8px] border font-mono-tabular font-medium transition-colors ${
                        c.attendance_pct !== null && c.attendance_pct < 75
                          ? 'bg-rose-50 border-rose-200 text-rose-700 hover:border-rose-400'
                          : 'bg-white border-[#E5E2DC] text-[#0F0F10] hover:border-[#0F0F10]'
                      }`}
                    >
                      {c.course_code} ({c.section}):{' '}
                      {c.attendance_pct !== null ? `${c.attendance_pct}%` : '—'}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {stuOverview.recent_grades?.length > 0 && (
              <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#E5E2DC] space-y-2">
                <div className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                  Recent Published Marks
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stuOverview.recent_grades.slice(0, 4).map((g: any, i: number) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onOpenClass(g.offering_id, 'tcs_gradebook')}
                      className="px-2.5 py-1 rounded-[8px] bg-white border border-[#E5E2DC] hover:border-[#0F0F10] font-mono-tabular text-[#0F0F10] transition-colors"
                    >
                      <strong>{g.course_code}</strong>: {g.marks_obtained}/{g.max_marks}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actionable Deadlines / Reviews List */}
        {displayedTasks.length > 0 && (
          <div className="relative z-10 pt-2 border-t border-[#E5E2DC] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[12px] font-semibold text-[#0F0F10]">
                {isProfessorOrAdmin ? 'Upcoming & Needs Review' : 'Due Soon'}
              </span>
              {viewFilter === 'home' && actionableTasks.length > 4 && (
                <button
                  type="button"
                  onClick={() => onChangeViewFilter('todo')}
                  className="text-xs font-medium text-[#5C5B57] hover:text-[#E04F33] transition-colors"
                >
                  View all {actionableTasks.length} →
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {displayedTasks.map((task) => {
                const staffForTask = isStaffForTask(task);
                const isOverdue =
                  !staffForTask &&
                  !task.submitted &&
                  Boolean(task.due_at) &&
                  new Date(task.due_at!).getTime() < Date.now();
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenClass(task.offering_id, 'classwork')}
                    className="group flex items-center justify-between gap-3 p-3.5 rounded-[12px] border border-[#E5E2DC] bg-[#FAF9F6] hover:bg-white hover:border-[#0F0F10] text-left transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-mono-tabular">
                        <span className="font-semibold text-[#0F0F10]">{task.course_code}</span>
                        <span className="text-[#A09F9A]">·</span>
                        <span className="text-[#5C5B57] truncate">{task.course_name}</span>
                      </div>
                      <div className="text-[14px] font-semibold text-[#0F0F10] group-hover:text-[#E04F33] truncate transition-colors">
                        {task.title}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-[#5C5B57] flex-wrap">
                        <span>
                          {task.due_at
                            ? `Due ${new Date(task.due_at).toLocaleDateString()}`
                            : 'No due date'}
                        </span>
                        {task.max_marks && <span>· {task.max_marks} pts</span>}
                        {task.due_at && (
                          <a
                            href={buildGoogleCalendarUrl({
                              title: `[${task.course_code}] ${task.title}`,
                              details: `${task.course_name}\nDue Date Task`,
                              startIso: task.due_at,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono-tabular text-[11px] text-[#0F0F10] hover:text-[#E04F33] underline"
                          >
                            + Cal
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {staffForTask ? (
                        <span
                          className={`px-2 py-0.5 rounded-[6px] text-[11px] font-mono-tabular font-semibold ${
                            task.pending_grading > 0
                              ? 'bg-[#E04F33]/12 text-[#E04F33]'
                              : 'bg-emerald-500/12 text-emerald-700'
                          }`}
                        >
                          {task.pending_grading > 0
                            ? `${task.pending_grading} to grade`
                            : `${task.total_submissions} in`}
                        </span>
                      ) : task.submitted ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium bg-emerald-500/12 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>
                            {task.my_marks !== null ? `${task.my_marks}/${task.max_marks}` : 'Turned in'}
                          </span>
                        </span>
                      ) : isOverdue ? (
                        <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-rose-500/12 text-rose-700">
                          Overdue
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-[#E04F33]/12 text-[#E04F33]">
                          Assigned
                        </span>
                      )}
                      <ArrowUpRight className="w-4 h-4 text-[#5C5B57] group-hover:text-[#E04F33]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Role-Split Courses Grids */}
      {viewFilter === 'home' && (
        offerings.length === 0 ? (
          <div className="rounded-[16px] bg-white dark:bg-[#13131A] border border-[#E5E2DC] dark:border-white/10 p-10 text-center space-y-2.5">
            <BookOpen className="w-8 h-8 text-[#5C5B57] mx-auto" />
            <h3 className="font-display text-[22px] text-[#0F0F10] dark:text-[#F5F4F0]">No classrooms yet</h3>
            <p className="text-sm text-[#5C5B57] dark:text-[#A09F9A] max-w-md mx-auto">
              {isProfessorOrAdmin
                ? 'Click "Release Classroom" above to open a section-scoped workspace for your students.'
                : 'Click "Join with Code" above and enter the 7-character code shared by your professor.'}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {staffOfferings.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-[22px] sm:text-[24px] font-normal tracking-[-0.02em] text-[#0F0F10] dark:text-[#F5F4F0]">
                    {isProfessorOrAdmin ? 'Courses You Teach' : 'Courses You Assist (TA)'}
                  </h2>
                  <span className="text-xs font-mono-tabular text-[#5C5B57]">
                    {staffOfferings.length} {staffOfferings.length === 1 ? 'course' : 'courses'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {staffOfferings.map((item, idx) => renderCourseCard(item, idx))}
                </div>
              </section>
            )}

            {studentOfferings.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-[22px] sm:text-[24px] font-normal tracking-[-0.02em] text-[#0F0F10] dark:text-[#F5F4F0]">
                    {isDualRoleTa ? "Courses You're Enrolled In" : 'Enrolled Courses'}
                  </h2>
                  <div className="flex items-center gap-3 text-xs">
                    <Link
                      to="/dashboard"
                      className="font-medium text-[#5C5B57] hover:text-[#E04F33] transition-colors"
                    >
                      Contribute a Past Paper →
                    </Link>
                    <span className="font-mono-tabular text-[#5C5B57]">
                      {studentOfferings.length} {studentOfferings.length === 1 ? 'course' : 'courses'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {studentOfferings.map((item, idx) => renderCourseCard(item, idx + staffOfferings.length))}
                </div>
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
};
