import React, { useState, useRef } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionValueEvent,
} from 'motion/react';
import {
  getSavedStudentPortalSession,
  parseStudentPortalFromUrlOrText,
  syncStudentPortalPwaState,
} from '../utils/studentPortalPwa';
import { INITIAL_DEMO_ATTENDANCE } from './landing/landingData';
import { LandingNavbar } from './landing/LandingNavbar';
import { LandingHeroStage } from './landing/LandingHeroStage';
import { LandingStorySection } from './landing/LandingStorySection';
import { LandingBentoAndSandbox } from './landing/LandingBentoAndSandbox';
import { LandingRoiFaqFooter } from './landing/LandingRoiFaqFooter';
import { StudentLinkModal } from './landing/StudentLinkModal';

interface LandingPageProps {
  onStartLogin: () => void;
}

export default function LandingPage({ onStartLogin }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedPortal] = useState(() => getSavedStudentPortalSession());
  const [showStudentLinkModal, setShowStudentLinkModal] = useState(false);
  const [studentLinkInput, setStudentLinkInput] = useState('');
  const [studentLinkError, setStudentLinkError] = useState('');
  const [isStandaloneMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator as any).standalone === true
    );
  });

  const handleOpenSavedPortal = () => {
    if (!savedPortal) return;
    syncStudentPortalPwaState(savedPortal.tutorId, savedPortal.studentId, savedPortal.studentName);
    window.location.href = `/shared/${savedPortal.tutorId}/${savedPortal.studentId}`;
  };

  const handleBindStudentLink = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentLinkError('');
    const parsed = parseStudentPortalFromUrlOrText(studentLinkInput);
    if (!parsed) {
      setStudentLinkError(
        'Đường dẫn chưa hợp lệ. Hãy dán đúng đường link Cổng Học Viên do Giáo viên gửi (ví dụ: https://.../shared/.../...).'
      );
      return;
    }
    const access = new URLSearchParams(studentLinkInput.split('#')[1] || '').get('access');
    const fragment = access && /^[a-f0-9]{64}$/.test(access) ? '#access=' + access : '';
    window.location.href = `/shared/${parsed.tutorId}/${parsed.studentId}` + fragment;
  };

  const [heroScreenMode, setHeroScreenMode] = useState<'overview' | 'quiz' | 'vietqr'>('overview');

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), { stiffness: 150, damping: 22 });
  const floatParallaxX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-18, 18]), { stiffness: 120, damping: 20 });
  const floatParallaxY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 20 });

  const rafMouseRef = useRef<number | null>(null);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (rafMouseRef.current !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafMouseRef.current = requestAnimationFrame(() => {
      const xPos = (clientX - rect.left) / rect.width - 0.5;
      const yPos = (clientY - rect.top) / rect.height - 0.5;
      mouseX.set(xPos);
      mouseY.set(yPos);
      rafMouseRef.current = null;
    });
  };

  const handleHeroMouseLeave = () => {
    if (rafMouseRef.current !== null) {
      cancelAnimationFrame(rafMouseRef.current);
      rafMouseRef.current = null;
    }
    mouseX.set(0);
    mouseY.set(0);
  };

  const storyContainerRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<number>(0);

  const [activeSandboxTab, setActiveSandboxTab] = useState<number>(0);
  const [demoAttendance, setDemoAttendance] = useState(INITIAL_DEMO_ATTENDANCE);
  const [selectedAnswer, setSelectedAnswer] = useState<number>(0);
  const [deductExcusedInDemo, setDeductExcusedInDemo] = useState<boolean>(true);
  const [selectedBank, setSelectedBank] = useState<'VCB' | 'TCB' | 'MB' | 'ACB'>('VCB');
  const [comparisonMode, setComparisonMode] = useState<'after' | 'before'>('after');

  const [studentCount, setStudentCount] = useState<number>(30);
  const [tuitionPerStudent, setTuitionPerStudent] = useState<number>(1500000);
  const [classesPerWeek, setClassesPerWeek] = useState<number>(6);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { scrollYProgress: pageScrollProgress } = useScroll();
  const smoothPageProgress = useSpring(pageScrollProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothHeroScroll = useSpring(heroScrollProgress, { stiffness: 90, damping: 24 });
  const scrollRotateX = useTransform(smoothHeroScroll, [0, 0.45, 1], [16, 0, -8]);
  const heroScale = useTransform(smoothHeroScroll, [0, 0.45, 1], [0.94, 1.01, 0.96]);
  const heroTranslateY = useTransform(smoothHeroScroll, [0, 0.5, 1], [24, 0, -35]);
  const heroGlareX = useTransform(smoothHeroScroll, [0, 0.65], ['-30%', '130%']);

  const { scrollYProgress: storyScrollProgress } = useScroll({
    target: storyContainerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(storyScrollProgress, 'change', (latest) => {
    if (latest < 0.25) {
      if (activeChapter !== 0) setActiveChapter(0);
    } else if (latest < 0.5) {
      if (activeChapter !== 1) setActiveChapter(1);
    } else if (latest < 0.75) {
      if (activeChapter !== 2) setActiveChapter(2);
    } else {
      if (activeChapter !== 3) setActiveChapter(3);
    }
  });

  const jumpToChapter = (chapterIndex: number) => {
    setActiveChapter(chapterIndex);
    if (!storyContainerRef.current) return;
    const rect = storyContainerRef.current.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top;
    const scrollableDistance = storyContainerRef.current.offsetHeight - window.innerHeight;
    const targetScroll = absoluteTop + (scrollableDistance * (chapterIndex + 0.12)) / 4;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const savedHours = Math.round(studentCount * 0.85 + classesPerWeek * 2.8);
  const monthlyRevenue = studentCount * tuitionPerStudent;
  const demoFinalTuition = deductExcusedInDemo ? 1650000 : 1800000;

  const toggleAttendanceStatus = (id: number) => {
    setDemoAttendance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextStatus =
            item.status === 'present' ? 'absent' : item.status === 'absent' ? 'excused' : 'present';
          const nextStreak =
            nextStatus === 'present' ? item.streak + 1 : Math.max(0, item.streak - 1);
          return { ...item, status: nextStatus, streak: nextStreak };
        }
        return item;
      })
    );
  };

  return (
    <div
      style={{ overflowX: 'clip' }}
      className="min-h-screen bg-[#F6F9FF] text-indigo-950 font-sans selection:bg-indigo-600 selection:text-white flex flex-col justify-between relative"
    >
      <motion.div
        style={{ scaleX: smoothPageProgress }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 origin-left z-[60]"
      />

      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 12% 14%, rgba(56, 189, 248, 0.18), transparent 42%), radial-gradient(circle at 88% 24%, rgba(168, 85, 247, 0.15), transparent 45%), radial-gradient(circle at 42% 85%, rgba(16, 185, 129, 0.14), transparent 42%)',
        }}
        className="pointer-events-none fixed inset-0 -z-10"
      />

      <LandingNavbar
        savedPortal={savedPortal}
        isStandaloneMode={isStandaloneMode}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onStartLogin={onStartLogin}
        onOpenSavedPortal={handleOpenSavedPortal}
        onOpenStudentLinkModal={() => setShowStudentLinkModal(true)}
      />

      <main className="flex-grow">
        <LandingHeroStage
          heroRef={heroRef}
          heroScreenMode={heroScreenMode}
          setHeroScreenMode={setHeroScreenMode}
          floatParallaxX={floatParallaxX}
          floatParallaxY={floatParallaxY}
          scrollRotateX={scrollRotateX}
          tiltY={tiltY}
          heroScale={heroScale}
          heroTranslateY={heroTranslateY}
          heroGlareX={heroGlareX}
          onHeroMouseMove={handleHeroMouseMove}
          onHeroMouseLeave={handleHeroMouseLeave}
          onStartLogin={onStartLogin}
        />

        <LandingStorySection
          storyContainerRef={storyContainerRef}
          activeChapter={activeChapter}
          jumpToChapter={jumpToChapter}
          demoAttendance={demoAttendance}
          toggleAttendanceStatus={toggleAttendanceStatus}
          selectedAnswer={selectedAnswer}
          setSelectedAnswer={setSelectedAnswer}
          deductExcusedInDemo={deductExcusedInDemo}
          setDeductExcusedInDemo={setDeductExcusedInDemo}
          demoFinalTuition={demoFinalTuition}
        />

        <LandingBentoAndSandbox
          selectedBank={selectedBank}
          setSelectedBank={setSelectedBank}
          comparisonMode={comparisonMode}
          setComparisonMode={setComparisonMode}
          activeSandboxTab={activeSandboxTab}
          setActiveSandboxTab={setActiveSandboxTab}
          demoAttendance={demoAttendance}
          toggleAttendanceStatus={toggleAttendanceStatus}
          selectedAnswer={selectedAnswer}
          setSelectedAnswer={setSelectedAnswer}
          deductExcusedInDemo={deductExcusedInDemo}
          setDeductExcusedInDemo={setDeductExcusedInDemo}
          demoFinalTuition={demoFinalTuition}
        />

        <LandingRoiFaqFooter
          studentCount={studentCount}
          setStudentCount={setStudentCount}
          tuitionPerStudent={tuitionPerStudent}
          setTuitionPerStudent={setTuitionPerStudent}
          classesPerWeek={classesPerWeek}
          setClassesPerWeek={setClassesPerWeek}
          savedHours={savedHours}
          monthlyRevenue={monthlyRevenue}
          openFaq={openFaq}
          setOpenFaq={setOpenFaq}
          onStartLogin={onStartLogin}
        />
      </main>

      <StudentLinkModal
        isOpen={showStudentLinkModal}
        onClose={() => setShowStudentLinkModal(false)}
        studentLinkInput={studentLinkInput}
        setStudentLinkInput={setStudentLinkInput}
        studentLinkError={studentLinkError}
        setStudentLinkError={setStudentLinkError}
        onSubmit={handleBindStudentLink}
      />
    </div>
  );
}
