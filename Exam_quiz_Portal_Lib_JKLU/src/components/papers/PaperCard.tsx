import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  Eye,
  Download,
  Share2,
  Check,
  GraduationCap,
  Copy,
  X,
  Mail,
  MessageCircle,
  Send,
  Smartphone,
} from 'lucide-react';
import api from '@/utils/api';
import { SPRING_FLUID, projectMomentum } from '@/components/animations/MotionPrimitives';
import { usePrefersReducedMotion } from '@/components/viz/chartTokens';

export interface PaperCardProps {
  paper: {
    id: number;
    course_id: number;
    course_code?: string;
    course_name?: string;
    title: string;
    description?: string;
    paper_type: string;
    exam_session?: string | null;
    year: number;
    semester: string;
    department?: string;
    file_name: string;
    file_size?: number;
    uploaded_at: string;
    uploader_name?: string;
    public_link_id?: string;
    public_url?: string;
    download_count?: number;
  };
  onPreview: (paper: any) => void;
  onDownload: (paper: any) => void;
  isSelected?: boolean;
  onToggleSelect?: (paper: any) => void;
  courseYears?: number[];
  onSelectYear?: (year: number) => void;
}

const PaperCard: React.FC<PaperCardProps> = ({
  paper,
  onPreview,
  onDownload,
  isSelected = false,
  onToggleSelect,
  courseYears,
  onSelectYear,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const yearCacheRef = useRef<Record<number, PaperCardProps['paper']>>({ [paper.year]: paper });
  const [activePaper, setActivePaper] = useState(paper);
  const [switchingYear, setSwitchingYear] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    yearCacheRef.current = { [paper.year]: paper };
    setActivePaper(paper);
  }, [paper.id]);

  const handleSwitchYear = async (yr: number) => {
    if (yr === activePaper.year || switchingYear === yr) return;
    if (yearCacheRef.current[yr]) {
      setActivePaper(yearCacheRef.current[yr]);
      return;
    }
    if (!paper.course_id && !paper.course_code) {
      onSelectYear?.(yr);
      return;
    }
    setSwitchingYear(yr);
    try {
      const reqParams: Record<string, any> = { year: yr, limit: 10 };
      if (paper.course_id) reqParams.course_id = paper.course_id;
      if (paper.course_code) reqParams.course_code = paper.course_code;
      const { data: res } = await api.get('/papers', { params: reqParams });
      const list: PaperCardProps['paper'][] = Array.isArray(res) ? res : res?.papers || [];
      const targetCode = (paper.course_code || '').trim().toUpperCase();
      const sameCourse = list.filter((p) => {
        const sameYear = Number(p.year) === Number(yr);
        const sameId = paper.course_id && Number(p.course_id) === Number(paper.course_id);
        const sameCode = targetCode && (p.course_code || '').trim().toUpperCase() === targetCode;
        return sameYear && (sameId || sameCode);
      });
      if (sameCourse.length > 0) {
        const preferred =
          sameCourse.find(
            (p) => (p.paper_type || '').toUpperCase() === (activePaper.paper_type || '').toUpperCase()
          ) || sameCourse[0];
        yearCacheRef.current[yr] = preferred;
        setActivePaper(preferred);
      }
    } catch {
      // Keep current paper if network fails
    } finally {
      setSwitchingYear(null);
    }
  };

  useEffect(() => {
    if (!shareOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shareOpen]);

  const handleShareDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const projected = info.offset.y + projectMomentum(info.velocity.y);
    if (projected > 110) {
      setShareOpen(false);
    }
  };

  const typeUpper = (activePaper.paper_type || 'ENDTERM').toUpperCase();
  const typeLabel =
    typeUpper === 'ENDTERM'
      ? 'End-Term'
      : typeUpper === 'MIDTERM'
      ? 'Mid-Term'
      : typeUpper === 'QUIZ'
      ? 'Quiz'
      : typeUpper;

  const typeBadgeStyle =
    typeUpper === 'ENDTERM'
      ? 'bg-[#FAF9F6] text-[#0F0F10] border-[#E5E2DC]'
      : typeUpper === 'MIDTERM'
      ? 'bg-[#FAF9F6] text-[#5C5B57] border-[#E5E2DC]'
      : 'bg-[#FAF9F6] text-[#5C5B57] border-[#E5E2DC]';

  // Extract clean session label from exam_session or parenthetical in title
  const sessionText = React.useMemo(() => {
    if (activePaper.exam_session) return activePaper.exam_session;
    const match = /\(([^)]+)\)/.exec(activePaper.title || '');
    if (match && match[1]) return match[1];
    return `${typeLabel} Examination ${activePaper.year}, JKLU`;
  }, [activePaper.exam_session, activePaper.title, typeLabel, activePaper.year]);

  const getShareUrl = () => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://learnjklu.vercel.app';
    const params = new URLSearchParams();
    if (activePaper.course_code) params.set('q', activePaper.course_code);
    params.set('paper', String(activePaper.id));
    return `${origin}/past-papers?${params.toString()}`;
  };

  const shareUrl = getShareUrl();
  const shareTitle = `${activePaper.course_code ? `${activePaper.course_code} — ` : ''}${activePaper.course_name || activePaper.title}`;
  const shareText = `Check out this JKLU past question paper: ${shareTitle} (${activePaper.year})`;

  const handleOpenShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShareOpen(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        setShareOpen(false);
      } catch {
        // User cancelled native share sheet
      }
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return 'Verified PDF';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div
      ref={cardRef}
      onClick={() => onPreview(activePaper)}
      className={`paper-card-anim hover-lift relative overflow-hidden rounded-[16px] p-5 flex flex-col justify-between cursor-pointer group bg-white dark:bg-[#111117] border hover:border-[#0F0F10] dark:hover:border-[#A855F7]/50 transition-[transform,border-color] duration-200 transform-gpu ${
        isSelected
          ? 'border-[#E04F33] ring-2 ring-[#E04F33]/30 dark:border-[#A855F7] dark:ring-[#A855F7]/40'
          : 'border-[#E5E2DC] dark:border-white/10'
      }`}
    >
      <div>
        {/* Top Row: Optional Batch Checkbox + Unified Course Code · Programme + Subtle Type Tag */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {onToggleSelect && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(activePaper);
                }}
                aria-label={isSelected ? 'Deselect paper' : 'Select paper for batch download'}
                title={isSelected ? 'Selected' : 'Select for batch download (max 5)'}
                className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[#0F0F10] border-[#0F0F10] text-white'
                    : 'bg-white border-[#D4D0C8] text-transparent hover:border-[#0F0F10]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="flex items-center gap-1.5 font-mono-tabular text-[13px] truncate">
              <span className="font-semibold text-[#0F0F10] dark:text-[#F5F4F0]">
                {activePaper.course_code || 'COURSE'}
              </span>
              {activePaper.department && (
                <>
                  <span className="text-[#A09F9A]">·</span>
                  <span className="text-[#5C5B57] dark:text-[#A09F9A]">{activePaper.department}</span>
                </>
              )}
            </div>
          </div>

          <span
            className={`font-mono-tabular text-[11px] font-medium px-2 py-0.5 rounded-[6px] border shrink-0 ${typeBadgeStyle}`}
          >
            {typeLabel}
          </span>
        </div>

        {/* Animated Paper Content Swap on In-Card Year Switch */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePaper.id}
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -3 }}
            transition={{ duration: reducedMotion ? 0 : 0.14, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Main Subject Name & Session Subtitle */}
            <div className="space-y-1">
              <h3 className="text-[17px] font-semibold tracking-[-0.012em] leading-[1.3] text-[#0F0F10] dark:text-[#F5F4F0] group-hover:text-[#E04F33] transition-colors line-clamp-2">
                {activePaper.course_name || activePaper.title}
              </h3>

              <p className="text-[13px] text-[#5C5B57] dark:text-[#A09F9A] truncate">
                {sessionText}
              </p>
            </div>

            {/* Compact Metadata Line */}
            <div className="mt-3 pt-2.5 border-t border-[#E5E2DC]/70 dark:border-white/10 flex items-center gap-2 text-[12px] font-mono-tabular text-[#5C5B57] dark:text-[#A09F9A]">
              <span className="font-semibold text-[#0F0F10] dark:text-[#F5F4F0]">{activePaper.year}</span>
              <span>·</span>
              <span>Sem {activePaper.semester}</span>
              <span>·</span>
              <span>{formatSize(activePaper.file_size)}</span>
            </div>
          </motion.div>
        </AnimatePresence>

        {courseYears && courseYears.length > 0 && (
          <div
            className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[11px] font-mono-tabular text-[#5C5B57] dark:text-[#8E8D88] shrink-0">
              Sessions
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {courseYears.map((yr) => {
                const isCurrent = yr === activePaper.year;
                const isLoading = switchingYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSwitchYear(yr)}
                    aria-label={`Load ${yr} paper in this card`}
                    aria-pressed={isCurrent}
                    className={`relative overflow-hidden min-h-[36px] sm:min-h-[28px] px-2.5 sm:px-2 rounded-[8px] font-mono-tabular text-[12px] sm:text-[11px] font-medium transition-colors shrink-0 active:scale-[0.97] ${
                      isCurrent
                        ? 'text-white border border-[#E04F33]'
                        : 'bg-[#FAF9F6] dark:bg-white/[0.05] text-[#0F0F10] dark:text-[#F5F4F0] border border-[#E5E2DC] dark:border-white/15 hover:border-[#0F0F10] dark:hover:border-white/40'
                    } ${isLoading ? 'opacity-55' : ''}`}
                  >
                    {isCurrent && (
                      <motion.span
                        layoutId={`paperCardYear-${paper.id}`}
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 460, damping: 34 }
                        }
                        className="absolute inset-0 bg-[#E04F33]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{isLoading ? '…' : yr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons Row (320px Overflow-Safe) */}
      <div
        className="mt-4 pt-3.5 border-t border-[#E5E2DC]/80 dark:border-white/10 flex items-center gap-1.5 sm:gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => onPreview(activePaper)}
          title="Instant PDF Preview"
          className="flex-1 min-w-0 h-11 px-2 sm:px-3 rounded-[10px] border border-[#E5E2DC] dark:border-white/15 bg-[#FAF9F6] dark:bg-white/[0.05] hover:border-[#0F0F10] hover:bg-white text-[#0F0F10] dark:text-[#F5F4F0] text-[12.5px] sm:text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors active:scale-[0.98]"
        >
          <Eye className="w-4 h-4 text-[#5C5B57] shrink-0" />
          <span className="truncate">Preview</span>
        </button>

        <button
          onClick={() => onDownload(activePaper)}
          title="Download Official Question Paper PDF"
          className="flex-1 min-w-0 h-11 px-2.5 sm:px-3 rounded-[10px] bg-[#0F0F10] dark:bg-[#F5F4F0] text-[#FAF8F4] dark:text-[#0F0F10] hover:bg-[#E04F33] dark:hover:bg-[#E04F33] dark:hover:text-white text-[12.5px] sm:text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors active:scale-[0.98]"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Download<span className="hidden sm:inline"> PDF</span>
          </span>
        </button>

        <button
          onClick={handleOpenShare}
          title="Share Question Paper"
          aria-label="Share Question Paper"
          className="w-10 sm:w-11 h-11 rounded-[10px] border border-[#E5E2DC] dark:border-white/15 bg-[#FAF9F6] dark:bg-white/[0.05] hover:border-[#0F0F10] text-[#5C5B57] dark:text-[#C4C3BE] inline-flex items-center justify-center transition-colors active:scale-[0.98] shrink-0"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600" />
          ) : (
            <Share2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Share Popup Modal (Apps + Copy Link, Apple Drag-to-Dismiss Sheet on Mobile) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {shareOpen && (
              <motion.div
                initial={reducedMotion ? undefined : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
                onClick={() => setShareOpen(false)}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Share ${shareTitle}`}
                  initial={reducedMotion ? undefined : { opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 20, scale: 0.97 }}
                  transition={SPRING_FLUID}
                  drag={reducedMotion ? false : 'y'}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0.08, bottom: 0.55 }}
                  onDragEnd={handleShareDragEnd}
                  className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#14141B] border border-[#E5E2DC] dark:border-white/10 shadow-[var(--shadow-elevated)] p-5 sm:p-6 space-y-5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Mobile Grab Handle Indicator */}
                  <div
                    aria-hidden="true"
                    className="sm:hidden w-10 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto -mt-1.5 mb-1"
                  />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#896ABD] dark:text-[#C084FC] font-semibold">
                    Share Question Paper
                  </span>
                  <h4 className="text-base font-bold text-[#0A0A0C] dark:text-[#F5F4F0] truncate mt-0.5">
                    {shareTitle}
                  </h4>
                </div>
                <button
                  onClick={() => setShareOpen(false)}
                  className="p-1.5 rounded-lg text-[#5C5B57] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
                  aria-label="Close share popup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Share Apps Grid */}
              <div className="grid grid-cols-4 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span className="text-[11px] font-medium">WhatsApp</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 transition-colors"
                >
                  <Send className="w-5 h-5" />
                  <span className="text-[11px] font-medium">Telegram</span>
                </a>

                <a
                  href={`mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 transition-colors"
                >
                  <Mail className="w-5 h-5" />
                  <span className="text-[11px] font-medium">Email</span>
                </a>

                {typeof navigator !== 'undefined' && 'share' in navigator ? (
                  <button
                    onClick={handleNativeShare}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[#896ABD]/15 hover:bg-[#896ABD]/25 text-[#6D4AFF] dark:text-[#C4B5FD] transition-colors"
                  >
                    <Smartphone className="w-5 h-5" />
                    <span className="text-[11px] font-medium">More Apps</span>
                  </button>
                ) : (
                  <button
                    onClick={handleCopyLink}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[#896ABD]/15 hover:bg-[#896ABD]/25 text-[#6D4AFF] dark:text-[#C4B5FD] transition-colors"
                  >
                    {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                    <span className="text-[11px] font-medium">{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              {/* Copy Link Input Row */}
              <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0A0A0C] border border-[#E5E2DC] dark:border-white/10">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 min-w-0 bg-transparent text-xs font-mono-tabular text-[#5C5B57] dark:text-[#C4C3BE] px-2 focus:outline-none"
                />
                <button
                  onClick={handleCopyLink}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0A0A0C] dark:bg-[#F5F4F0] text-[#FAF9F6] dark:text-[#0A0A0C] hover:bg-[#896ABD] dark:hover:bg-[#A855F7] dark:hover:text-white'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default PaperCard;
