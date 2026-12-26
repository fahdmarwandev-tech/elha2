"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  ExternalLink,
  HeartHandshake,
  Landmark,
  MapPin,
  Menu,
  Phone,
  QrCode,
  RotateCcw,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AboutMosque from "@/components/AboutMosque";
import { getPrayerTimes } from "@/lib/api";

function formatPrayerTime(timeStr: string): string {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  if (parts.length < 2) return timeStr;
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  const isPM = hours >= 12;
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  const period = isPM ? "م" : "ص";
  return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

function MosqueDomeIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2v2.5" />
      <circle cx="12" cy="2" r="0.75" fill="currentColor" />
      <path d="M12 4.5C8.5 7 7.5 11 7.5 15V22H16.5V15C16.5 11 15.5 7 12 4.5Z" />
      <path d="M10 22v-4.5a2 2 0 0 1 4 0V22" />
      <path d="M4 17v5H7.5" />
      <path d="M20 17v5H16.5" />
    </svg>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("الرئيسية");
  const [videoEnded, setVideoEnded] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sadaqahQrOpen, setSadaqahQrOpen] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const videoLoadedRef = useRef(false);
  const [desktopHqLoaded, setDesktopHqLoaded] = useState(false);
  const [mobileHqLoaded, setMobileHqLoaded] = useState(false);

  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);

  const handleVideoPlaying = () => {
    videoLoadedRef.current = true;
    setVideoLoaded(true);
  };

  const handleMobileTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.currentTime > 0.05 && !videoLoadedRef.current) {
      videoLoadedRef.current = true;
      setVideoLoaded(true);
    }
    // Mobile video reaches end (duration ~3.48s)
    if (video.duration && video.currentTime >= video.duration - 0.08) {
      video.pause();
      try {
        video.currentTime = video.duration;
      } catch {}
      setVideoEnded(true);
    }
  };

  const handleMobileEnded = () => {
    if (mobileVideoRef.current) {
      mobileVideoRef.current.pause();
      try {
        if (mobileVideoRef.current.duration) {
          mobileVideoRef.current.currentTime = mobileVideoRef.current.duration;
        }
      } catch {}
    }
    setVideoEnded(true);
  };

  const handleDesktopTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.currentTime > 0.05 && !videoLoadedRef.current) {
      videoLoadedRef.current = true;
      setVideoLoaded(true);
    }
    // Desktop video reaches end (duration ~3.13s)
    if (video.duration && video.currentTime >= video.duration - 0.08) {
      video.pause();
      try {
        video.currentTime = video.duration;
      } catch {}
      setVideoEnded(true);
    }
  };

  const handleDesktopEnded = () => {
    if (desktopVideoRef.current) {
      desktopVideoRef.current.pause();
      try {
        if (desktopVideoRef.current.duration) {
          desktopVideoRef.current.currentTime = desktopVideoRef.current.duration;
        }
      } catch {}
    }
    setVideoEnded(true);
  };

  const handleSkip = () => {
    videoLoadedRef.current = true;
    setVideoLoaded(true);
    if (desktopVideoRef.current) {
      desktopVideoRef.current.pause();
      try {
        desktopVideoRef.current.currentTime = desktopVideoRef.current.duration || 3.13;
      } catch {}
    }
    if (mobileVideoRef.current) {
      mobileVideoRef.current.pause();
      try {
        mobileVideoRef.current.currentTime = mobileVideoRef.current.duration || 3.48;
      } catch {}
    }
    setVideoEnded(true);
  };

  const isMobilePortrait = () => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 1024 && !window.matchMedia("(orientation: landscape)").matches;
  };

  const handleReplay = () => {
    setVideoEnded(false);
    if (isMobilePortrait()) {
      if (mobileVideoRef.current) {
        mobileVideoRef.current.currentTime = 0;
        mobileVideoRef.current.play().catch(() => {});
      }
    } else {
      if (desktopVideoRef.current) {
        desktopVideoRef.current.currentTime = 0;
        desktopVideoRef.current.play().catch(() => {});
      }
    }
  };

  const scrollToAbout = (e: React.MouseEvent, isMobile = false) => {
    e.preventDefault();
    const targetId = isMobile ? "about-mobile" : "about";
    const el = document.getElementById(targetId) || document.getElementById("about") || document.getElementById("about-mobile");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Scroll listener: smoothly tracks scrollY for navbar convergence animation
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Smooth scroll convergence physics (0.0 to 1.0 over first 180px of scroll)
  const scrollFactor = Math.min(1, Math.max(0, scrollY / 180));
  // Gap shrinks as you scroll
  const dynamicGap = Math.max(12, Math.round((1 - scrollFactor) * 44 + 28));
  const mobileDynamicGap = Math.max(6, Math.round((1 - scrollFactor) * 16));

  // Nav cluster translates horizontally towards the 3-bar sidebar button at top-right
  const navTranslateX = scrollFactor * 340;
  const mobileNavTranslateX = scrollFactor * 90;

  // Desktop Nav fade and scale
  const navOpacity = scrollFactor >= 0.7 ? Math.max(0, 1 - (scrollFactor - 0.7) / 0.3) : 1;
  const navScale = scrollFactor >= 0.6 ? Math.max(0.2, 1 - (scrollFactor - 0.6) * 2) : Math.max(0.85, 1 - scrollFactor * 0.15);

  // Mobile Nav: Smoothly shrinks & dissolves as it approaches the button spot
  const mobileNavOpacity = scrollFactor <= 0.2 ? 1 : Math.max(0, 1 - (scrollFactor - 0.2) / 0.45);
  const mobileNavScale = scrollFactor <= 0.15 ? 1 : Math.max(0.1, 1 - Math.pow(scrollFactor, 1.3) * 0.9);

  // Sidebar button appears and expands smoothly to receive the dissolving navbar (0.25 to 0.7)
  const sidebarButtonOpacity = scrollFactor <= 0.25 ? 0 : Math.min(1, (scrollFactor - 0.25) / 0.4);
  const sidebarButtonScale = scrollFactor <= 0.25 ? 0.3 : Math.min(1, 0.3 + ((scrollFactor - 0.25) / 0.4) * 0.7);

  // Header extras (logo & left actions) fade out gently as scroll begins
  const headerExtrasOpacity = Math.max(0, 1 - scrollFactor * 2.2);

  // Proactively start playing video on mount and check cached images
  useEffect(() => {
    if (typeof window !== "undefined") {
      const imgMobile = new Image();
      imgMobile.src = "/mobile_first_frame.jpg";
      if (imgMobile.complete) setMobileHqLoaded(true);

      const imgDesktop = new Image();
      imgDesktop.src = "/landing_first_frame.jpg";
      if (imgDesktop.complete) setDesktopHqLoaded(true);

      // Preload the guaranteed last frames
      const imgMobileLast = new Image();
      imgMobileLast.src = "/mobile_last_frame.jpg";
      const imgMobileLandscapeLast = new Image();
      imgMobileLandscapeLast.src = "/mobile_landscape_last_frame.jpg?v=1";
      const imgDesktopLast = new Image();
      imgDesktopLast.src = "/landing_last_frame.jpg";

      if (isMobilePortrait()) {
        if (mobileVideoRef.current) {
          mobileVideoRef.current.play().catch(() => {
            setVideoLoaded(true);
            setVideoEnded(true);
          });
        }
      } else {
        if (desktopVideoRef.current) {
          desktopVideoRef.current.play().catch(() => {
            setVideoLoaded(true);
            setVideoEnded(true);
          });
        }
      }

      const landscapeQuery = window.matchMedia("(orientation: landscape)");
      const handleOrientationChange = () => {
        if (isMobilePortrait()) {
          if (mobileVideoRef.current && mobileVideoRef.current.paused && !videoEnded) {
            mobileVideoRef.current.play().catch(() => {});
          }
        } else {
          if (desktopVideoRef.current && desktopVideoRef.current.paused && !videoEnded) {
            desktopVideoRef.current.play().catch(() => {});
          }
        }
      };
      landscapeQuery.addEventListener("change", handleOrientationChange);

      // Safety watchdog: ensure UI and last frame always show within 4.5s
      const timer = setTimeout(() => {
        setVideoLoaded(true);
        setVideoEnded(true);
      }, 4500);

      return () => {
        clearTimeout(timer);
        landscapeQuery.removeEventListener("change", handleOrientationChange);
      };
    }
  }, []);

  const [prayerTimes, setPrayerTimes] = useState([
    { key: "FAJR", name: "الفجر", time: "04:45 ص", isNext: true },
    { key: "SUNRISE", name: "الشروق", time: "06:05 ص", isNext: false },
    { key: "DHUHR", name: "الظهر", time: "12:15 م", isNext: false },
    { key: "ASR", name: "العصر", time: "03:30 م", isNext: false },
    { key: "MAGHRIB", name: "المغرب", time: "06:10 م", isNext: false },
    { key: "ISHA", name: "العشاء", time: "07:40 م", isNext: false },
  ]);

  useEffect(() => {
    getPrayerTimes()
      .then((data) => {
        if (!data) return;
        const next = (data.nextPrayer || "FAJR").toUpperCase();
        setPrayerTimes([
          { key: "FAJR", name: "الفجر", time: formatPrayerTime(data.fajr), isNext: next === "FAJR" },
          { key: "SUNRISE", name: "الشروق", time: formatPrayerTime(data.sunrise), isNext: next === "SUNRISE" },
          { key: "DHUHR", name: "الظهر", time: formatPrayerTime(data.dhuhr), isNext: next === "DHUHR" },
          { key: "ASR", name: "العصر", time: formatPrayerTime(data.asr), isNext: next === "ASR" },
          { key: "MAGHRIB", name: "المغرب", time: formatPrayerTime(data.maghrib), isNext: next === "MAGHRIB" },
          { key: "ISHA", name: "العشاء", time: formatPrayerTime(data.isha), isNext: next === "ISHA" },
        ]);
      })
      .catch((err) => {
        console.warn("Could not fetch prayer times, using default times", err);
      });
  }, []);

  return (
    <>
      {/* =========================================================================
          MOBILE PORTRAIT VIEW (< 1024px & portrait / block lg:hidden landscape:hidden)
          Full-screen edge-to-edge. Video plays in background and halts on last frame.
          Navbar is an overlay directly in the video frame at the top.
          ========================================================================= */}
      <div className="block lg:hidden landscape:hidden min-h-screen bg-[#050A14] relative overflow-x-clip text-right">
        {/* Fullscreen Mobile Hero Container */}
        <section className="relative min-h-[100dvh] flex flex-col justify-between overflow-hidden bg-black">
          {/* Background Video: Edge to edge, plays on load and halts on last frame */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <video
              ref={mobileVideoRef}
              autoPlay
              muted
              playsInline
              preload="auto"
              poster="/mobile_first_frame.jpg"
              onPlaying={handleVideoPlaying}
              onTimeUpdate={handleMobileTimeUpdate}
              onEnded={handleMobileEnded}
              onError={() => {
                setVideoLoaded(true);
                setVideoEnded(true);
              }}
              className="h-full w-full object-cover object-center"
            >
              <source src={process.env.NEXT_PUBLIC_MOBILE_HERO_VIDEO || "/1012(1).mp4"} type="video/mp4" />
            </video>

            {/* Guaranteed Last Frame Poster (fades in once video reaches the end, ensuring it is always on the last frame) */}
            <img
              src="/mobile_last_frame.jpg"
              alt=""
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out pointer-events-none ${
                videoEnded ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Progressive First Frame Placeholder: Blurry LQ -> Smoothly fades to crisp HQ -> Smoothly dissolves into Video */}
            <div
              className={`absolute inset-0 z-10 pointer-events-none overflow-hidden transition-opacity duration-700 ease-out ${
                videoLoaded ? "opacity-0" : "opacity-100"
              }`}
            >
              {/* Step 1: Blurry low-quality image (loads instantly in ~10ms, 13KB) */}
              <img
                src="/mobile_first_frame_lq.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center filter blur-lg scale-105"
              />

              {/* Step 2: High quality picture fades in over the blurry one once loaded */}
              <img
                src="/mobile_first_frame.jpg"
                alt=""
                onLoad={() => setMobileHqLoaded(true)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
                  mobileHqLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>
          </div>

          {/* Gradient strictly on the right side behind text, leaving the left side and minaret clear and bright */}
          <div
            className={`absolute inset-y-0 right-0 w-[72%] z-10 bg-gradient-to-l from-[#040914] via-[#061224]/85 via-[#081830]/40 to-transparent transition-opacity duration-1000 pointer-events-none ${
              videoEnded ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Quick Skip button while video is playing */}
          {!videoEnded && (
            <button
              onClick={handleSkip}
              className="absolute top-4 left-4 z-40 px-3.5 py-1.5 rounded-full bg-[#0A1628]/85 text-[#FAF7F0] hover:text-[#FFF2D2] text-xs font-semibold backdrop-blur-md border border-[#1E3A63] flex items-center gap-1.5 shadow-lg active:scale-95 transition"
            >
              <span>تخطي</span>
              <ArrowLeft className="w-3 h-3 text-[#D4AF85]" />
            </button>
          )}

          {/* Mobile Top App Bar: 3-column split across the whole width */}
          <header
            className={`fixed top-0 inset-x-0 z-30 w-full px-3 sm:px-6 pt-3.5 sm:pt-5 pb-2 transition-opacity duration-700 ${
              videoEnded ? "opacity-100" : "opacity-0 pointer-events-none"
            } ${
              scrollFactor >= 0.98 ? "pointer-events-none" : ""
            }`}
          >
            <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center">
              {/* Right: المجلس */}
              <div
                style={{
                  opacity: mobileNavOpacity,
                  pointerEvents: mobileNavOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex items-center justify-start text-right"
              >
                <Link
                  href="/booking"
                  className="py-1 px-1.5 sm:px-2 text-sm sm:text-base font-sans font-black whitespace-nowrap text-white/95 hover:text-[#FFF2D2] transition-all drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] group"
                >
                  <span className="transition-all duration-200 group-hover:bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] group-hover:bg-clip-text group-hover:text-transparent">
                    المجلس
                  </span>
                </Link>
              </div>

              {/* Center: Mosque Logo & Location */}
              <div
                style={{
                  opacity: headerExtrasOpacity,
                  pointerEvents: headerExtrasOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex flex-col items-center justify-center text-center px-1"
              >
                <Link
                  href="/"
                  className="group flex flex-col items-center justify-center transition-all active:scale-95 shrink-0"
                  aria-label="جامع الحق"
                >
                  <img
                    src="/logo-gold.png"
                    alt="جامع الحق"
                    className="h-28 sm:h-36 w-auto max-h-[115px] sm:max-h-[145px] object-contain drop-shadow-[0_4px_28px_rgba(212,175,133,0.6)] group-hover:scale-105 transition-all"
                  />
                </Link>
                {/* Location Tag */}
                <a
                  href="https://maps.app.goo.gl/rKbPS45B3J92M1dF7?g_st=awb"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="موقع الجامع على خرائط جوجل"
                  className="flex items-center justify-center gap-1 mt-1 text-[11px] sm:text-sm font-bold whitespace-nowrap bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#C59B63_100%)] bg-clip-text text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] hover:scale-105 active:scale-95 transition-transform"
                >
                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#D4AF85] shrink-0" />
                  <span className="whitespace-nowrap">الموالح الجنوبية - السيب</span>
                </a>
              </div>

              {/* Left: الخطب والدروس */}
              <div
                style={{
                  opacity: mobileNavOpacity,
                  pointerEvents: mobileNavOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex items-center justify-end text-left"
              >
                <Link
                  href="/videos"
                  className="py-1 px-1.5 sm:px-2 text-sm sm:text-base font-sans font-black text-white/95 hover:text-[#FFF2D2] transition-all drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] group flex flex-col items-center leading-tight text-center"
                >
                  <span className="whitespace-nowrap transition-all duration-200 group-hover:bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] group-hover:bg-clip-text group-hover:text-transparent">
                    الخطب والدروس
                  </span>
                  <span className="whitespace-nowrap transition-all duration-200 group-hover:bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] group-hover:bg-clip-text group-hover:text-transparent">
                    بالجامع
                  </span>
                </Link>
              </div>
            </div>
          </header>

          {/* Main Hero Content (Strictly Right-Aligned over the sunset marble courtyard) */}
          <div
            className={`relative z-20 flex flex-col justify-center items-start text-right pr-2.5 pl-2 pt-16 sm:pt-20 pb-10 my-auto w-full transition-all duration-1000 ease-out ${
              videoEnded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
            }`}
          >
            <div className="w-fit mr-1 sm:mr-3 ml-auto flex flex-col items-center text-center gap-2.5 mt-8 sm:mt-10 translate-y-4">
              {/* CTA Button: Dark blue gradient with golden border and golden gradient text */}
              <div className="self-start mr-1 flex flex-wrap items-center justify-center gap-2 mt-1.5">
                <a
                  href="#about-mobile"
                  onClick={(e) => scrollToAbout(e, true)}
                  className="relative group inline-flex items-center justify-center bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] hover:bg-[linear-gradient(to_left,#081120_0%,#0E203A_30%,#183561_65%,#265394_100%)] px-4 py-1.5 rounded-full text-sm sm:text-base border border-[#D4AF85]/80 hover:border-[#FFF0C8] shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3),inset_0_1px_1.5px_rgba(255,255,255,0.25)] active:scale-95 transition-all duration-300 cursor-pointer overflow-hidden tracking-wide"
                >
                  <span className="relative z-10 bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent font-extrabold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    عن المسجد
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Mobile Bottom Features Bar (3 columns with dividers) */}
          <div
            className={`relative z-20 w-full grid grid-cols-3 border-t border-[#1E3A63]/60 pt-3 pb-5 px-1 bg-gradient-to-t from-[#050A14] to-transparent transition-opacity duration-1000 ${
              videoEnded ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Column 1 (صدقة جارية - renders on right in RTL) */}
            <button
              type="button"
              onClick={() => setSadaqahQrOpen(true)}
              className="flex flex-col items-center text-center px-1 cursor-pointer group active:scale-95 transition-transform animate-gold-glow"
            >
              <div className="relative w-11 h-11 rounded-full bg-[#0D1A2D] backdrop-blur-md border border-[#D4AF85]/70 flex items-center justify-center text-[#FFE8B8] mb-1.5 shadow-sm">
                <HeartHandshake className="w-5 h-5 text-[#FFE8B8]" />
                <span className="absolute -bottom-1 -left-1 w-4 h-4 rounded-full bg-[#D4AF85] text-[#050B14] flex items-center justify-center shadow">
                  <QrCode className="w-2.5 h-2.5" />
                </span>
              </div>
              <span className="text-xs font-extrabold bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent">
                صدقة جارية
              </span>
              <span className="text-[10px] text-[#FFE8B8]/85 flex items-center gap-1">
                <span>تبرع عبر QR</span>
              </span>
            </button>

            {/* Column 2 (علم ونور - renders in center) with vertical dividers */}
            <div className="flex flex-col items-center text-center px-1 border-r border-l border-[#1E3A63]/60">
              <div className="w-11 h-11 rounded-full bg-[#0D1A2D] backdrop-blur-md border border-[#1E3A63] flex items-center justify-center text-[#D4AF85] mb-1.5 shadow-sm">
                <BookOpen className="w-5 h-5 text-[#D4AF85]" />
              </div>
              <span className="text-xs font-bold text-[#FAF7F0]">علمٌ ونور</span>
              <span className="text-[10px] text-[#8EA3BF]">لبناء جيل واعٍ</span>
            </div>

            {/* Column 3 (مشاريع الجامع - renders on left in RTL) */}
            <Link
              href="/projects"
              className="flex flex-col items-center text-center px-1 cursor-pointer group active:scale-95 transition-transform"
            >
              <div className="w-11 h-11 rounded-full bg-[#0D1A2D] backdrop-blur-md border border-[#1E3A63] group-hover:border-[#D4AF85]/70 flex items-center justify-center text-[#D4AF85] mb-1.5 shadow-sm transition-colors">
                <Users className="w-5 h-5 text-[#D4AF85]" />
              </div>
              <span className="text-xs font-bold text-[#FAF7F0] group-hover:text-[#FFE8B8] transition-colors">مشاريع الجامع</span>
              <span className="text-[10px] text-[#8EA3BF]">معاً نصنع الأثر</span>
            </Link>
          </div>
        </section>

        {/* Mobile About Mosque Section (Fade-in on scroll) */}
        <AboutMosque id="about-mobile" />

        {/* Mobile Prayer Times Strip */}
        <section id="prayer-times-mobile" className="border-t border-[#1E3A63]/60 bg-[#050A14] px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="will-change-[opacity,transform]"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-extrabold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] bg-clip-text text-transparent inline-block px-2 pt-0.5 pb-2 leading-[1.45]">أوقات الصلاة</h3>
                <p className="text-xs text-[#8EA3BF]">حسب التوقيت المحلي لجامع الحق</p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 bg-[#0A1628] text-[#D4AF85] border border-[#1E3A63] rounded-full">
                ● محدث الآن
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {prayerTimes.map((prayer, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    prayer.isNext
                      ? "bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] text-[#FFF2D2] border-2 border-[#D4AF85] shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3)]"
                      : "bg-[#0A1628] text-[#FAF7F0] border border-[#1E3A63]"
                  }`}
                >
                  <span className={`text-[11px] font-semibold block mb-0.5 ${prayer.isNext ? "text-[#D4AF85]" : "text-[#8EA3BF]"}`}>
                    {prayer.name}
                  </span>
                  <span className="text-base font-bold font-mono tracking-tight block text-[#FAF7F0]">
                    {prayer.time}
                  </span>
                  {prayer.isNext && (
                    <span className="inline-block mt-1 text-[9px] bg-[#D4AF85] text-[#050B14] font-bold px-2 py-0.5 rounded-full">
                      القادمة
                    </span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Mobile Footer */}
        <footer className="border-t border-[#1E3A63]/60 bg-[#03060C] py-6 px-4 text-center text-xs text-[#8EA3BF] flex flex-col gap-2">
          <span>© جميع الحقوق محفوظة لجامع الحق — صرح الإيمان والسكينة.</span>
          <div className="flex items-center justify-center gap-4 text-[11px] text-[#8EA3BF]">
            <a
              href="https://maps.app.goo.gl/rKbPS45B3J92M1dF7?g_st=awb"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="موقع الجامع على خرائط جوجل"
              className="flex items-center gap-1 hover:text-[#FFE8B8] transition-colors"
            >
              <MapPin className="w-3 h-3 text-[#D4AF85]" />
              <span>سلطنة عمان — ولاية السيب (الموالح الجنوبية)</span>
            </a>
            <a
              href="tel:+96899377001"
              className="flex items-center gap-1 hover:text-[#FFE8B8] transition-colors"
            >
              <Phone className="w-3 h-3 text-[#D4AF85]" />
              <span>للتواصل والاستفسار:</span>
              <span dir="ltr" className="text-[#D4AF85] font-semibold">99377001</span>
            </a>
          </div>
        </footer>
      </div>

      {/* =========================================================================
          DESKTOP / LAPTOP & PHONE LANDSCAPE VIEW (>= 1024px or landscape / hidden lg:flex landscape:flex)
          - NO FRAME: Website is 100% full screen edge-to-edge.
          - Video starts at the absolute top (0px) filling the full viewport.
          - Navbar is directly INSIDE the video frame at the top.
          - When video ends, it pauses on the last frame, and the text fades in.
          ========================================================================= */}
      <main className="hidden lg:flex landscape:flex flex-col w-full min-h-screen bg-[#050A14] text-[#FAF7F0] overflow-x-clip">
        {/* Fullscreen Edge-to-Edge Hero Section */}
        <section className="relative w-full min-h-[100dvh] lg:min-h-screen [@media(max-height:520px)]:h-[100dvh] [@media(max-height:520px)]:min-h-0 flex flex-col justify-between overflow-hidden bg-black">
          {/* Background Video: Edge-to-edge starting at the absolute top (0px) */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <video
              ref={desktopVideoRef}
              autoPlay
              muted
              playsInline
              preload="auto"
              poster="/landing_first_frame.jpg"
              onPlaying={handleVideoPlaying}
              onTimeUpdate={handleDesktopTimeUpdate}
              onEnded={handleDesktopEnded}
              onError={() => {
                setVideoLoaded(true);
                setVideoEnded(true);
              }}
              className="h-full w-full object-cover object-center"
            >
              <source src={process.env.NEXT_PUBLIC_DESKTOP_HERO_VIDEO || "/1014.mp4"} type="video/mp4" />
            </video>

            {/* Guaranteed Last Frame Poster (fades in once video reaches the end, ensuring it is always on the last frame) */}
            <picture
              className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-out pointer-events-none ${
                videoEnded ? "opacity-100" : "opacity-0"
              }`}
            >
              <source
                media="(max-height: 520px) and (orientation: landscape)"
                srcSet="/mobile_landscape_last_frame.jpg?v=1"
              />
              <img
                src="/landing_last_frame.jpg"
                alt=""
                className="h-full w-full object-cover object-center [@media(max-height:520px)]:object-[center_55%]"
              />
            </picture>

            {/* Progressive First Frame Placeholder: Blurry LQ -> Smoothly fades to crisp HQ -> Smoothly dissolves into Video */}
            <div
              className={`absolute inset-0 z-10 pointer-events-none overflow-hidden transition-opacity duration-700 ease-out ${
                videoLoaded ? "opacity-0" : "opacity-100"
              }`}
            >
              {/* Step 1: Blurry low-quality image (loads instantly in ~10ms, 12KB) */}
              <img
                src="/landing_first_frame_lq.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center filter blur-lg scale-105"
              />

              {/* Step 2: High quality picture fades in over the blurry one once loaded */}
              <img
                src="/landing_first_frame.jpg"
                alt=""
                onLoad={() => setDesktopHqLoaded(true)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
                  desktopHqLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>
          </div>

          {/* Gradient strictly on the right side behind text, leaving the mosque, minarets, sky, and courtyard completely bright and clear */}
          <div
            className={`absolute inset-y-0 right-0 w-[56%] lg:w-[52%] xl:w-[48%] z-10 bg-gradient-to-l from-[#040914] via-[#061224]/85 via-[#081830]/40 to-transparent transition-opacity duration-1000 pointer-events-none ${
              videoEnded ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Quick Skip button while video is playing */}
          {!videoEnded && (
            <button
              onClick={handleSkip}
              className="absolute top-6 [@media(max-height:520px)]:top-3 left-[max(1.5rem,env(safe-area-inset-left))] z-40 px-4 py-2 rounded-full bg-[#0A1628]/85 hover:bg-[#122849] text-[#FAF7F0] hover:text-[#FFF2D2] text-xs font-semibold backdrop-blur-md border border-[#1E3A63] transition-all flex items-center gap-2 shadow-xl active:scale-95"
            >
              <span>تخطي</span>
              <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF85]" />
            </button>
          )}

          {/* Desktop Navigation Bar: 3-column split across the whole width */}
          <header
            className={`fixed top-0 inset-x-0 z-30 w-full pl-[max(3.75rem,env(safe-area-inset-left))] pr-[max(3.75rem,env(safe-area-inset-right))] lg:px-14 py-4 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:bg-gradient-to-b [@media(max-height:520px)]:from-[#040914]/75 [@media(max-height:520px)]:via-[#040914]/30 [@media(max-height:520px)]:to-transparent transition-opacity duration-700 ease-in-out ${
              videoEnded ? "opacity-100" : "opacity-0 pointer-events-none"
            } ${
              scrollFactor >= 0.98 ? "pointer-events-none" : ""
            }`}
          >
            <div className="w-full grid grid-cols-3 items-center min-h-[96px] [@media(max-height:520px)]:min-h-0">
              {/* 1. Right: المجلس */}
              <div
                style={{
                  opacity: navOpacity,
                  pointerEvents: navOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex items-center justify-start text-right"
              >
                <Link
                  href="/booking"
                  className="py-2 [@media(max-height:520px)]:py-1 px-2 sm:px-4 text-base sm:text-lg lg:text-2xl font-sans font-black text-white/95 transition-all drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] whitespace-nowrap group"
                >
                  <span className="transition-all duration-200 group-hover:bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] group-hover:bg-clip-text group-hover:text-transparent">
                    المجلس
                  </span>
                </Link>
              </div>

              {/* 2. Center: Mosque Logo & Location */}
              <div
                style={{
                  opacity: headerExtrasOpacity,
                  pointerEvents: headerExtrasOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex flex-col items-center justify-center text-center"
              >
                <Link
                  href="/"
                  className="group flex flex-col items-center justify-center transition-all active:scale-95 shrink-0"
                  aria-label="جامع الحق"
                >
                  <img
                    src="/logo-gold.png"
                    alt="جامع الحق"
                    className="h-28 sm:h-32 lg:h-36 xl:h-40 w-auto max-h-[110px] lg:max-h-[135px] xl:max-h-[145px] [@media(max-height:520px)]:h-14 [@media(max-height:520px)]:max-h-[56px] object-contain drop-shadow-[0_4px_28px_rgba(212,175,133,0.65)] group-hover:scale-105 transition-all duration-300"
                  />
                </Link>
                {/* Location Tag */}
                <a
                  href="https://maps.app.goo.gl/rKbPS45B3J92M1dF7?g_st=awb"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="موقع الجامع على خرائط جوجل"
                  className="flex items-center justify-center gap-1.5 mt-1 [@media(max-height:520px)]:mt-0 text-xs [@media(max-height:520px)]:text-[10px] lg:text-sm font-bold whitespace-nowrap bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#C59B63_100%)] bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] hover:scale-105 active:scale-95 transition-transform"
                >
                  <MapPin className="w-3.5 h-3.5 [@media(max-height:520px)]:w-2.5 [@media(max-height:520px)]:h-2.5 lg:w-4 lg:h-4 text-[#D4AF85] shrink-0" />
                  <span>الموالح الجنوبية - السيب</span>
                </a>
              </div>

              {/* 3. Left: الخطب والدروس */}
              <div
                style={{
                  opacity: navOpacity,
                  pointerEvents: navOpacity > 0.2 ? "auto" : "none",
                }}
                className="flex items-center justify-end text-left"
              >
                <Link
                  href="/videos"
                  className="py-2 [@media(max-height:520px)]:py-1 px-2 sm:px-4 text-base sm:text-lg lg:text-2xl font-sans font-black text-white/95 hover:text-[#FFF2D2] transition-colors drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)] whitespace-nowrap group"
                >
                  <span className="transition-all duration-200 group-hover:bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] group-hover:bg-clip-text group-hover:text-transparent">
                    الخطب والدروس بالجامع
                  </span>
                </Link>
              </div>
            </div>
          </header>

          {/* Desktop Hero Content: INSIDE the video frame on the right side */}
          <div
            className={`relative z-20 ml-auto flex flex-1 w-[55%] min-h-[100dvh] lg:min-h-screen [@media(max-height:520px)]:min-h-0 flex-col justify-center pr-[max(3.75rem,env(safe-area-inset-right))] lg:pr-14 pl-10 pt-28 pb-24 [@media(max-height:520px)]:pt-12 [@media(max-height:520px)]:pb-10 transition-all duration-1000 ease-out ${
              videoEnded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
            }`}
          >
            {/* CTA Button: Dark blue gradient with golden border and golden gradient text */}
            <div className="flex flex-col items-start gap-3 text-right">
              <a
                href="#about"
                onClick={(e) => scrollToAbout(e, false)}
                className="relative group inline-flex min-h-10 lg:min-h-12 py-2 lg:py-2.5 [@media(max-height:520px)]:min-h-9 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:px-5 [@media(max-height:520px)]:text-sm items-center justify-center rounded-full bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] hover:bg-[linear-gradient(to_left,#081120_0%,#0E203A_30%,#183561_65%,#265394_100%)] px-6 lg:px-8 text-base sm:text-lg lg:text-2xl border border-[#D4AF85]/80 hover:border-[#FFF0C8] shadow-[0_12px_32px_-4px_rgba(0,0,0,0.85),0_0_20px_rgba(212,175,133,0.35),inset_0_1px_2px_rgba(255,255,255,0.25)] hover:shadow-[0_16px_40px_-4px_rgba(0,0,0,0.95),0_0_28px_rgba(212,175,133,0.55)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer tracking-wide"
              >
                <span className="relative z-10 bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent font-extrabold drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                  عن المسجد
                </span>
              </a>
            </div>
          </div>

          {/* 3 Bottom Feature Badges: Balanced full-width strip anchored across the bottom of the hero */}
          <div
            className={`absolute bottom-6 sm:bottom-8 [@media(max-height:520px)]:bottom-3 inset-x-0 z-20 w-full pl-[max(3.75rem,env(safe-area-inset-left))] pr-[max(3.75rem,env(safe-area-inset-right))] lg:px-14 pointer-events-auto transition-all duration-1000 ease-out ${
              videoEnded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
            }`}
          >
            <div className="grid w-full grid-cols-3 gap-3 lg:gap-6 max-w-5xl mx-auto">
              {[
                { icon: HeartHandshake, title: "صدقة جارية", detail: "الأجر المستدام", onClick: () => setSadaqahQrOpen(true) },
                { icon: BookOpen, title: "علم ونور", detail: "لبناء جيل واعٍ" },
                { icon: Users, title: "مشاريع الجامع", detail: "معًا نصنع الأثر", href: "/projects" },
              ].map((item) =>
                item.onClick ? (
                  <button
                    type="button"
                    key={item.title}
                    onClick={item.onClick}
                    className="flex min-w-0 flex-row items-center gap-2 lg:gap-3 text-right justify-center cursor-pointer group hover:scale-105 active:scale-95 transition-transform animate-gold-glow"
                  >
                    <span className="flex h-9 w-9 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-xl bg-black/45 backdrop-blur-md border border-[#D4AF85]/70 text-[#FFE8B8]">
                      <item.icon className="h-4 w-4 lg:h-5 lg:w-5 text-[#FFE8B8]" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs sm:text-sm lg:text-base font-extrabold bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent whitespace-nowrap">
                        {item.title}
                      </span>
                      <span className="text-[10px] sm:text-[11px] lg:text-xs text-[#FFE8B8]/85 font-semibold whitespace-nowrap flex items-center gap-1">
                        <QrCode className="w-3 h-3 text-[#D4AF85] shrink-0" />
                        <span>تبرع عبر QR</span>
                      </span>
                    </span>
                  </button>
                ) : item.href ? (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="flex min-w-0 flex-row items-center gap-2 lg:gap-3 text-right justify-center cursor-pointer group hover:scale-105 active:scale-95 transition-transform"
                  >
                    <span className="flex h-9 w-9 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-xl bg-black/45 backdrop-blur-md border border-white/10 group-hover:border-[#D4AF85]/70 text-[#D4AF85] shadow-[0_4px_12px_rgba(0,0,0,0.6)] transition-colors">
                      <item.icon className="h-4 w-4 lg:h-5 lg:w-5 text-[#D4AF85]" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs sm:text-sm lg:text-base font-bold text-white group-hover:text-[#FFE8B8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] whitespace-nowrap transition-colors">
                        {item.title}
                      </span>
                      <span className="text-[10px] sm:text-[11px] lg:text-xs text-[#D4AF85] font-medium drop-shadow-sm whitespace-nowrap">
                        {item.detail}
                      </span>
                    </span>
                  </Link>
                ) : (
                  <div
                    key={item.title}
                    className="flex min-w-0 flex-row items-center gap-2 lg:gap-3 text-right justify-center"
                  >
                    <span className="flex h-9 w-9 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-xl bg-black/45 backdrop-blur-md border border-white/10 text-[#D4AF85] shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
                      <item.icon className="h-4 w-4 lg:h-5 lg:w-5 text-[#D4AF85]" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs sm:text-sm lg:text-base font-bold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] whitespace-nowrap">
                        {item.title}
                      </span>
                      <span className="text-[10px] sm:text-[11px] lg:text-xs text-[#D4AF85] font-medium drop-shadow-sm whitespace-nowrap">
                        {item.detail}
                      </span>
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </section>

        {/* Desktop About Mosque Section (Fade-in on scroll) */}
        <AboutMosque id="about" />

        {/* Dar Monasbat & Videos Showcase Section (Full Width Desktop) */}
        <section id="monasbat-section" className="w-full border-t border-[#1E3A63]/60 bg-[#050A14] px-8 lg:px-16 py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1560px] mx-auto space-y-12 will-change-[opacity,transform]"
          >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 text-right">
              <div>
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold bg-[#0D1A2D] text-[#D4AF85] border border-[#1E3A63] mb-2 shadow-sm">
                  <Calendar className="w-3.5 h-3.5 text-[#D4AF85]" />
                  <span>المجلس العام • جامع الحق</span>
                </span>
                <div>
                  <h3 className="text-3xl font-extrabold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] bg-clip-text text-transparent inline-block px-3 pt-1 pb-3 leading-[1.45]">
                    حجز قاعات المناسبات (عقد زواج وعزاء)
                  </h3>
                </div>
                <p className="text-sm text-[#8EA3BF] mt-1 max-w-2xl">
                  قاعات فسيحة ومجهزة بأحدث الأنظمة الصوتية والمرئية، مع إمكانية استعراض التقويم المباشر وحجز موعدك فورياً.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/booking"
                  className="px-6 py-3 rounded-full bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] border border-[#D4AF85]/80 hover:border-[#D4AF85] text-[#FFF2D2] text-xs font-bold transition flex items-center gap-2 shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3)]"
                >
                  <span>جدول الحجوزات الكامل</span>
                  <ArrowLeft className="w-4 h-4 text-[#D4AF85]" />
                </Link>
                <Link
                  href="/videos"
                  className="px-6 py-3 rounded-full bg-[#0A1628] hover:bg-[#122849] text-[#D4AF85] border border-[#1E3A63] hover:border-[#D4AF85]/60 text-xs font-bold transition flex items-center gap-2"
                >
                  <Video className="w-4 h-4 text-[#D4AF85]" />
                  <span>الفيديوهات والدروس الدينية</span>
                </Link>
              </div>
            </div>

            {/* 3 Interactive Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: 3a2d Keran */}
              <div className="bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-[#1E3A63]/80 rounded-3xl p-6 flex flex-col justify-between hover:border-[#D4AF85] shadow-[0_15px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_10px_30px_rgba(18,40,73,0.5)] transition group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#0A1628] border border-[#1E3A63] flex items-center justify-center text-[#D4AF85] mb-4 group-hover:scale-110 transition-transform">
                    <HeartHandshake className="w-6 h-6 text-[#D4AF85]" />
                  </div>
                  <h4 className="text-xl font-bold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#FAF7F0] group-hover:to-[#D4AF85] bg-clip-text text-transparent transition-colors mb-2 inline-block px-2 pt-1 pb-2.5 leading-[1.55]">
                    حجز عقد زواج
                  </h4>
                  <p className="text-xs text-[#8EA3BF] leading-relaxed mb-4">
                    أجواء مباركة وفخامة تليق بيومكم السعيد، مع قاعات مجهزة بكافة متطلبات الإشهار، ضيافة راقية، وتوثيق مرئي.
                  </p>
                  <ul className="text-[11px] text-[#D4AF85] space-y-1.5 mb-6">
                    <li>• اختيار القاعة المناسبة حسب عدد الضيوف</li>
                    <li>• تقويم مواعيد تفاعلي لاختيار اليوم والفترة</li>
                    <li>• خدمات صوتية وشاشات عرض ونظام ضيافة</li>
                  </ul>
                </div>
                <Link
                  href="/booking?type=katbketab"
                  className="w-full py-3 rounded-full bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] border border-[#D4AF85]/80 hover:border-[#D4AF85] text-[#FFF2D2] font-black text-xs transition shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3)] flex items-center justify-center gap-2 active:scale-95"
                >
                  <Calendar className="w-4 h-4 text-[#D4AF85]" />
                  <span>احجز موعد عقد الزواج (التقويم)</span>
                </Link>
              </div>

              {/* Card 2: 3aza */}
              <div className="bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-[#1E3A63]/80 rounded-3xl p-6 flex flex-col justify-between hover:border-[#D4AF85] shadow-[0_15px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_10px_30px_rgba(18,40,73,0.5)] transition group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#0A1628] border border-[#1E3A63] flex items-center justify-center text-[#D4AF85] mb-4 group-hover:scale-110 transition-transform">
                    <Building2 className="w-6 h-6 text-[#D4AF85]" />
                  </div>
                  <h4 className="text-xl font-bold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#FAF7F0] group-hover:to-[#D4AF85] bg-clip-text text-transparent transition-colors mb-2 inline-block px-2 pt-1 pb-2.5 leading-[1.55]">
                    حجز عزاء (دار التعازي)
                  </h4>
                  <p className="text-xs text-[#8EA3BF] leading-relaxed mb-4">
                    مجالس تأبين وعزاء تراعي الوقار والسكينة، قاعات مستقلة للرجال وأخرى للسيدات، مع تلاوات خاشعة لكبار القراء.
                  </p>
                  <ul className="text-[11px] text-[#D4AF85] space-y-1.5 mb-6">
                    <li>• قاعات كبرى ووسطى تسع حتى 500 معزٍ</li>
                    <li>• طاقم ضيافة متميز وخدمة فندقية</li>
                    <li>• توفير قراء معتمدين ونظام صوتي عالي النقاء</li>
                  </ul>
                </div>
                <Link
                  href="/booking?type=3aza"
                  className="w-full py-3 rounded-full bg-[#0A1628] hover:bg-[#122849] text-[#FAF7F0] border border-[#1E3A63] hover:border-[#D4AF85]/60 font-bold text-xs transition shadow-md flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4 text-[#D4AF85]" />
                  <span>احجز موعد العزاء (التقويم)</span>
                </Link>
              </div>

              {/* Card 3: Islamic Videos Showcase */}
              <div className="bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-[#1E3A63]/80 rounded-3xl p-6 flex flex-col justify-between hover:border-[#D4AF85] shadow-[0_15px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_10px_30px_rgba(18,40,73,0.5)] transition group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#0A1628] border border-[#1E3A63] flex items-center justify-center text-[#D4AF85] mb-4 group-hover:scale-110 transition-transform">
                    <Video className="w-6 h-6 text-[#D4AF85]" />
                  </div>
                  <h4 className="text-xl font-bold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#FAF7F0] group-hover:to-[#D4AF85] bg-clip-text text-transparent transition-colors mb-2 inline-block px-2 pt-1 pb-2.5 leading-[1.55]">
                    الفيديوهات والدروس والخطب
                  </h4>
                  <p className="text-xs text-[#8EA3BF] leading-relaxed mb-4">
                    شاهد واستمع إلى خطب الجمعة المباركة، والدروس والمحاضرات الدينية، والتلاوات القرآنية الخاشعة من محراب ومنبر جامع الحق.
                  </p>
                  <ul className="text-[11px] text-[#D4AF85] space-y-1.5 mb-6">
                    <li>• خطب الجمعة المباركة والمناسبات الدينية</li>
                    <li>• الدروس والمحاضرات العلمية والتوعوية</li>
                    <li>• تلاوات قرآنية خاشعة من محراب الجامع</li>
                  </ul>
                </div>
                <Link
                  href="/videos"
                  className="w-full py-3 rounded-full bg-[#0A1628] hover:bg-[#122849] text-[#FAF7F0] border border-[#1E3A63] hover:border-[#D4AF85]/60 font-bold text-xs transition flex items-center justify-center gap-2 text-center"
                >
                  <Video className="w-4 h-4 text-[#D4AF85]" />
                  <span>استعراض الفيديوهات والدروس الدينية</span>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Desktop Interactive Prayer Times Strip (Full Width) */}
        <section id="prayer-times" className="w-full border-t border-[#1E3A63]/60 bg-[#070F1E] px-8 lg:px-16 py-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1560px] mx-auto will-change-[opacity,transform]"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-extrabold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] bg-clip-text text-transparent inline-block px-3 pt-1 pb-3 leading-[1.45]">
                  أوقات الصلاة
                </h3>
                <p className="text-sm text-[#8EA3BF]">حسب التوقيت المحلي لجامع الحق</p>
              </div>
              <span className="text-xs font-bold px-3.5 py-1.5 bg-[#0D1A2D] text-[#D4AF85] border border-[#1E3A63] rounded-full shadow-sm">
                ● محدث مباشرة
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 lg:gap-4">
              {prayerTimes.map((prayer, i) => (
                <div
                  key={i}
                  className={`p-3 lg:p-5 rounded-2xl border text-center transition-all ${
                    prayer.isNext
                      ? "bg-[linear-gradient(to_left,#050B14_0%,#0A1628_30%,#122849_65%,#1E447B_100%)] text-[#FFF2D2] border-2 border-[#D4AF85] shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3)] scale-105"
                      : "bg-[#050C18] text-[#FAF7F0] border border-[#1E3A63] hover:border-[#D4AF85]/50"
                  }`}
                >
                  <span
                    className={`text-xs font-semibold block mb-1.5 ${
                      prayer.isNext ? "text-[#D4AF85]" : "text-[#8EA3BF]"
                    }`}
                  >
                    {prayer.name}
                  </span>
                  <span className="text-base lg:text-xl font-bold font-mono tracking-tight block text-[#FAF7F0]">
                    {prayer.time}
                  </span>
                  {prayer.isNext && (
                    <span className="inline-block mt-2.5 text-[10px] bg-[#D4AF85] text-[#050B14] font-bold px-2.5 py-0.5 rounded-full">
                      القادمة
                    </span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Desktop Footer (Full Width) */}
        <footer className="w-full border-t border-[#1E3A63]/60 bg-[#03060C] px-8 lg:px-16 py-8">
          <div className="max-w-[1560px] mx-auto flex items-center justify-between gap-3 text-right text-xs text-[#8EA3BF]">
            <span>© جميع الحقوق محفوظة لجامع الحق — صرح الإيمان والسكينة.</span>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a
                href="https://maps.app.goo.gl/rKbPS45B3J92M1dF7?g_st=awb"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="موقع الجامع على خرائط جوجل"
                className="flex items-center gap-2 hover:text-[#FFE8B8] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#D4AF85]" />
                <span>سلطنة عمان — ولاية السيب (الموالح الجنوبية)</span>
              </a>
              <a
                href="tel:+96899377001"
                className="flex items-center gap-2 hover:text-[#FFE8B8] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#D4AF85]" />
                <span>للتواصل والاستفسار:</span>
                <span dir="ltr" className="text-[#D4AF85] font-semibold">99377001</span>
              </a>
            </div>
          </div>
        </footer>
      </main>

      {/* Floating 3-bar Sidebar Trigger Button that appears smoothly when scrolled */}
      <div
        style={{
          opacity: sidebarButtonOpacity,
          transform: `scale(${sidebarButtonScale})`,
          pointerEvents: sidebarButtonOpacity > 0.2 ? "auto" : "none",
        }}
        className="fixed top-3.5 right-3.5 sm:top-6 sm:right-6 lg:right-10 z-50 transition-all duration-150 will-change-transform"
      >
        <button
          onClick={() => setSidebarOpen(true)}
          aria-label="فتح القائمة الجانبية"
          className="group flex items-center gap-2.5 bg-[#060D1A]/95 hover:bg-[#0A1628] text-white backdrop-blur-xl px-4 py-2 sm:py-2.5 rounded-full border border-[#1E3A63] hover:border-[#D4AF85]/80 shadow-[0_10px_25px_-4px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,133,0.3)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Menu className="w-5 h-5 text-[#D4AF85] group-hover:text-[#FFF2D2] transition-transform duration-300 group-hover:scale-110" strokeWidth={2} />
          <span className="text-sm font-bold text-white group-hover:text-[#FFF2D2] transition-colors tracking-wide drop-shadow-sm">القائمة</span>
        </button>
      </div>

      {/* Slide-out Sidebar Drawer */}
      <div
        className={`fixed inset-0 z-50 transition-all duration-500 ${
          sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Soft, minimal backdrop overlay that lets the architecture stay visible */}
        <div
          onClick={() => setSidebarOpen(false)}
          className={`absolute inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity duration-500 ${
            sidebarOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Transparent Frosted Glass Sidebar panel matching reference layout */}
        <div
          className={`absolute top-0 right-0 h-full w-[310px] sm:w-[380px] lg:w-[420px] bg-black/25 backdrop-blur-3xl border-l border-white/15 px-7 sm:px-9 py-8 overflow-y-auto shadow-[-16px_0_48px_rgba(0,0,0,0.5)] flex flex-col justify-between transition-transform duration-500 ease-out text-center ${
            sidebarOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Top Brand (like ALFA / COSTA MATE) */}
          <div className="relative flex flex-col items-center pt-2">
            <button
              onClick={() => setSidebarOpen(false)}
              aria-label="إغلاق القائمة"
              className="absolute top-0 left-0 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition active:scale-90 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="flex flex-col items-center gap-1 group"
            >
              <img
                src="/logo-gold.png"
                alt="جامع الحق"
                className="h-24 sm:h-28 md:h-32 w-auto max-h-[120px] object-contain drop-shadow-[0_4px_18px_rgba(212,175,133,0.45)] group-hover:scale-105 transition-all duration-300 mb-2"
              />
              <span className="font-naskh text-3xl font-bold text-white tracking-normal group-hover:text-[#D4AF85] transition-colors drop-shadow-md">
                جامع الحق
              </span>
              <span className="text-[11px] font-semibold text-[#D4AF85] tracking-[0.2em] uppercase drop-shadow-sm">
                صرح الإيمان والسكينة
              </span>
            </Link>
          </div>

          {/* Middle Content */}
          <div className="flex flex-col items-center my-auto py-6">
            <h3 className="text-xl sm:text-2xl font-bold text-white drop-shadow-md tracking-tight mb-4">
              صرح الإيمان والسكينة
            </h3>

            {/* Delicate thin divider */}
            <div className="w-16 h-[1px] bg-white/25 mb-6" />

            {/* Navigation links centered with elegant spacing */}
            <nav className="flex flex-col items-center gap-5 w-full">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="text-base sm:text-lg font-bold text-white/90 hover:text-[#D4AF85] transition tracking-wide drop-shadow-sm"
              >
                الرئيسية
              </Link>

              <Link
                href="/videos"
                onClick={() => setSidebarOpen(false)}
                className="text-base sm:text-lg font-bold text-white/90 hover:text-[#D4AF85] transition tracking-wide drop-shadow-sm"
              >
                الخطب والدروس بالجامع
              </Link>

              <Link
                href="/booking"
                onClick={() => setSidebarOpen(false)}
                className="text-base sm:text-lg font-bold text-white/90 hover:text-[#D4AF85] transition tracking-wide drop-shadow-sm"
              >
                المجلس
              </Link>

              <a
                href="#about"
                onClick={(e) => {
                  setSidebarOpen(false);
                  scrollToAbout(e, isMobilePortrait());
                }}
                className="text-base sm:text-lg font-bold text-white/90 hover:text-[#D4AF85] transition tracking-wide drop-shadow-sm"
              >
                عن المسجد
              </a>

              <a
                href="#prayer-times"
                onClick={(e) => {
                  e.preventDefault();
                  setSidebarOpen(false);
                  const targetId = isMobilePortrait() ? "prayer-times-mobile" : "prayer-times";
                  const el = document.getElementById(targetId) || document.getElementById("prayer-times") || document.getElementById("prayer-times-mobile");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="text-base sm:text-lg font-bold text-white/90 hover:text-[#D4AF85] transition tracking-wide drop-shadow-sm"
              >
                أوقات الصلاة
              </a>

              <a
                href="https://maps.app.goo.gl/rKbPS45B3J92M1dF7?g_st=awb"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex items-center justify-center gap-2 text-base sm:text-lg font-bold text-[#D4AF85] hover:text-[#FFF2D2] transition tracking-wide drop-shadow-sm"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>موقع الجامع على الخريطة</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </nav>

            {/* Delicate thin divider */}
            <div className="w-16 h-[1px] bg-white/25 mt-6" />
          </div>
        </div>
      </div>

      {/* Sadaqah Jariyah QR Code Payment Modal */}
      {sadaqahQrOpen && (
        <div
          onClick={() => setSadaqahQrOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#0D1A2D] to-[#060D1A] border border-[#D4AF85]/60 p-6 sm:p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,133,0.2)]"
          >
            <button
              type="button"
              onClick={() => setSadaqahQrOpen(false)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0A1628] border border-[#D4AF85]/40 text-[#D4AF85] mb-3">
              <HeartHandshake className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-extrabold font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] bg-clip-text text-transparent mb-1">
              صدقة جارية
            </h3>
            <p className="text-xs text-[#8EA3BF] mb-4">
              امسح رمز QR عبر تطبيق البنك للمساهمة في الصدقة الجارية لجامع الحق
            </p>

            <div className="mx-auto w-72 sm:w-80 max-w-full rounded-2xl bg-white p-3 border-2 border-[#D4AF85]/80 shadow-xl">
              <img
                src="/payment-qr.jpg"
                alt="رمز QR للصدقة الجارية"
                className="w-full aspect-square object-contain rounded-xl"
              />
            </div>

            <div className="mt-4 flex flex-col items-center gap-2">
              <a
                href="tel:+96899377001"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0A1628] border border-[#1E3A63] hover:border-[#D4AF85]/70 text-xs text-[#FAF7F0] hover:text-[#FFE8B8] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#D4AF85]" />
                <span>للتواصل والاستفسار:</span>
                <span dir="ltr" className="text-[#D4AF85] font-bold">99377001</span>
              </a>
              <p className="text-[11px] font-semibold text-[#D4AF85]">
                تقبّل الله منكم وجعله في ميزان حسناتكم
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
