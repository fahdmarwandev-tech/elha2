"use client";

import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import Navbar from "@/components/Navbar";
import MajlisShaderBackground from "@/components/MajlisShaderBackground";
import BankMuscatPaymentCard, {
  BANK_MUSCAT_DETAILS,
} from "@/components/BankMuscatPaymentCard";
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Phone,
  Mail,
  Info,
  ChevronRight,
  ChevronLeft,
  HeartHandshake,
  ShieldCheck,
  Building2,
  Sparkles,
  Camera,
  Maximize2,
  X,
  QrCode,
  AlertCircle,
  Sun,
  Upload,
  Image as ImageIcon,
  FileText,
} from "lucide-react";
import {
  getHalls,
  getHallAvailability,
  getPrayerTimes,
  createBooking,
  uploadPaymentReceiptFile,
  resolveReceiptImageUrl,
  getStoredUser,
  HallResponse,
  HourlyAvailabilityResponse,
  BookingResponse,
  DayAvailabilityResponse,
} from "@/lib/api";

function formatHourLabel(h: number): string {
  if (h === 0) return "12:00 منتصف الليل (بداية اليوم)";
  if (h === 24) return "12:00 منتصف الليل (نهاية اليوم)";
  if (h === 12) return "12:00 ظهراً";
  const hour12 = h > 12 ? h - 12 : h;
  const period = h >= 12 ? (h >= 17 ? "مساءً" : h >= 15 ? "عصراً" : "ظهراً") : h >= 4 ? "صباحاً" : "ليلاً";
  return `${String(hour12).padStart(2, "0")}:00 ${period}`;
}

function formatShortHour(h: number): string {
  if (h === 0 || h === 24) return "12:00 ص";
  if (h === 12) return "12:00 م";
  const hour12 = h > 12 ? h - 12 : h;
  const period = h >= 12 ? "م" : "ص";
  return `${String(hour12).padStart(2, "0")}:00 ${period}`;
}

interface SelectedDateItem {
  year: number;
  month: number;
  day: number;
  iso: string;
  label: string;
}

export default function BookingPage() {
  const [bookingType, setBookingType] = useState<"katbketab" | "3aza">("katbketab");
  const [activeHall, setActiveHall] = useState<HallResponse>({
    id: 1,
    name: "قاعة المجلس العام",
    slug: "main-majlis-hall",
    description: "قاعة المجلس العام مجهزة بالكامل لكافة مناسبات عقد الزواج ومجالس العزاء",
    capacity: 700,
    hourlyRate: 20,
    currency: "ر.ع",
    bufferHours: 1,
    openHour: 0,
    closeHour: 24,
    featuresJson: "[]",
    isActive: true,
    mediaList: [],
  });

  // Current today reference (local calendar date) so past days are always greyed out & disabled
  const [today] = useState(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  });

  // Calendar year and month navigation (defaults to today)
  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(() => new Date().getMonth() + 1); // 1-12
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate());
  const [monthAvailability, setMonthAvailability] = useState<HourlyAvailabilityResponse | null>(null);
  const [nextMonthAvailability, setNextMonthAvailability] = useState<HourlyAvailabilityResponse | null>(null);
  const [calendarHint, setCalendarHint] = useState<string | null>(null);

  // Morning & Maghrib window for 3aza (internal slot-blocking 08:00 to 18:00)
  const AZA_START_HOUR = 8;
  const [maghribHour, setMaghribHour] = useState<number>(18);
  const [maghribTimeStr, setMaghribTimeStr] = useState<string>("06:05 مساءً");

  // Interactive Hour Grid range selector (startHour..endHour)
  const [startHour, setStartHour] = useState<number>(18);
  const [endHour, setEndHour] = useState<number>(22);
  const [isPickingEndHour, setIsPickingEndHour] = useState<boolean>(false);

  // Gallery featuring the newly attached portrait facility photos (optimized for portrait cards on phone & laptop)
  const [galleryImages] = useState([
    {
      id: "5",
      src: "/facilities/portrait/sunset-courtyard.jpg",
      title: "الصرح الخارجي وإطلالة الغروب الذهبي",
      subtitle: "الساحة الرحبة والمآذن الشامخة والمظلة المعمارية المضاءة",
    },
    {
      id: "1",
      src: "/facilities/portrait/admin.jpg",
      title: "مدخل ومكتب الإدارة والواجهة الشامخة",
      subtitle: "الواجهة المعمارية الإسلامية والمدخل والدرج الدائري الفاخر",
    },
    {
      id: "2",
      src: "/facilities/portrait/kitchen.jpg",
      title: "مطبخ المجلس العام وتجهيزات الضيافة",
      subtitle: "أفران الحلوى العمانية وأحدث معدات الطهي والإعاشة الفندقية",
    },
    {
      id: "3",
      src: "/facilities/portrait/ablution.jpg",
      title: "ميضأة ومرافق الجامع الحديثة",
      subtitle: "أرقى تشطيبات الرخام والأروقة الحجرية المجهزة لراحة الزوار",
    },
    {
      id: "4",
      src: "/facilities/portrait/majlis.jpg?v=3",
      title: "بهو قاعة المجلس العام والزخارف",
      subtitle: "الأسقف المزخرفة والأعمدة المنقوشة والتجهيزات الفندقية الكاملة",
    },
    {
      id: "6",
      src: "/facilities/portrait/prayer-hall.jpg",
      title: "الجامع والصحن الداخلي والثريا الكبرى",
      subtitle: "المحراب المرصع بماء الذهب والقبة المركزية والرخام العماني",
    },
    {
      id: "7",
      src: "/facilities/portrait/minarets.jpg?v=1",
      desktopSrc: "/facilities/minarets.jpg?v=1",
      title: "المنارتان الشامختان وصرح الجامع",
      subtitle: "ترتفعان على علو 24 متراً بنقوش إسلامية أصيلة وإضاءة داخلية تشعّ فوق صرح الجامع",
    },
    {
      id: "8",
      src: "/facilities/portrait/women-hall.jpg?v=1",
      desktopSrc: "/facilities/women-hall.jpg?v=1",
      title: "قاعة مصلى النساء الموسع",
      subtitle: "خصوصية كاملة وربط مرئي وصوتي مباشر وتجهيزات متطورة",
    },
  ]);
  const [showGallery, setShowGallery] = useState(true);
  const [selectedLightboxImage, setSelectedLightboxImage] = useState<string | null>(null);
  const [selectedLightboxIndex, setSelectedLightboxIndex] = useState<number | null>(null);
  const [hoveredGalleryIndex, setHoveredGalleryIndex] = useState<number | null>(null);
  const fanStageRef = useRef<HTMLDivElement | null>(null);
  const [fanProgress, setFanProgress] = useState<number>(0);
  const [viewportWidth, setViewportWidth] = useState<number>(1200);

  // Scroll-driven split animation: cards start stacked under each other in the center (0) and split into a fan (1) as user scrolls
  useEffect(() => {
    let rafId: number | null = null;

    const updateFanOnScroll = () => {
      const w = window.innerWidth;
      setViewportWidth(w);

      const el = fanStageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      // When stage enters lower viewport (rect.top >= vh * 0.78), progress = 0 (all cards stacked under each other).
      // As user scrolls down so rect.top moves from vh * 0.78 to vh * 0.25, progress smoothly goes 0 -> 1 (cards split & fan out).
      const startTrigger = vh * 0.78;
      const endTrigger = vh * 0.25;
      const raw = (startTrigger - rect.top) / Math.max(1, startTrigger - endTrigger);
      const clamped = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - clamped, 2.6);
      setFanProgress(eased);
    };

    const onScrollOrResize = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateFanOnScroll);
    };

    updateFanOnScroll();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [showGallery]);

  // Client form inputs
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [secondaryPhone, setSecondaryPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [notes, setNotes] = useState("");

  // Booking Flow States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    nationalId?: string;
    email?: string;
    phone?: string;
  }>({});
  const [confirmedBooking, setConfirmedBooking] = useState<BookingResponse | null>(null);

  // Payment Proof / Receipt Upload States
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);

  const monthNames = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  const currentMonthName = `${monthNames[currentMonth - 1]} ${currentYear}`;

  // Load URL query params & stored user
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const type = params.get("type");
      if (type === "3aza" || type === "katbketab") {
        setBookingType(type);
      }
    }
    const user = getStoredUser();
    if (user) {
      if (user.fullName) setFullName(user.fullName);
      if (user.phone) setPhone(user.phone);
      if (user.email) setEmail(user.email);
    }
  }, []);

  // Fetch prayer times to get Maghrib time accurately
  useEffect(() => {
    getPrayerTimes()
      .then((pt) => {
        if (pt?.maghrib) {
          const clean = pt.maghrib.trim().split(" ")[0];
          const parts = clean.split(":");
          const h = parseInt(parts[0], 10);
          const m = parts.length > 1 ? parseInt(parts[1], 10) : 0;
          if (!isNaN(h) && h >= 16 && h <= 20) {
            setMaghribHour(h);
            const h12 = h > 12 ? h - 12 : h;
            setMaghribTimeStr(`${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} مساءً`);
          }
        }
      })
      .catch(() => {});
  }, []);

  // Fetch active halls from backend
  useEffect(() => {
    getHalls()
      .then((halls) => {
        if (halls && halls.length > 0) {
          const primary = halls[0];
          setActiveHall({
            ...primary,
            openHour: 0,
            closeHour: 24,
          });
        }
      })
      .catch((err) => {
        console.warn("Could not load halls, using default hall configuration", err);
      });
  }, []);

  // Reusable availability fetcher for current month & next month (shared 1-hall state)
  const refreshAvailability = React.useCallback(() => {
    if (!activeHall?.id) return;
    const nextM = currentMonth === 12 ? 1 : currentMonth + 1;
    const nextY = currentMonth === 12 ? currentYear + 1 : currentYear;

    Promise.all([
      getHallAvailability(activeHall.id, currentYear, currentMonth).catch((err) => {
        console.warn("Could not load availability:", err);
        return null;
      }),
      getHallAvailability(activeHall.id, nextY, nextM).catch(() => null),
    ]).then(([currRes, nextRes]) => {
      if (currRes) {
        setMonthAvailability(currRes);
        if (currRes?.maghribHour && currRes.maghribHour >= 16 && currRes.maghribHour <= 20) {
          setMaghribHour(currRes.maghribHour);
        }
      }
      setNextMonthAvailability(nextRes);
    });
  }, [activeHall?.id, currentYear, currentMonth]);

  // Fetch availability for current month & next month (and when switching bookingType)
  useEffect(() => {
    refreshAvailability();
  }, [refreshAvailability, bookingType]);

  // Calendar calculations
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth, 0).getDate();
  }, [currentYear, currentMonth]);

  const startDayOffset = useMemo(() => {
    return new Date(currentYear, currentMonth - 1, 1).getDay();
  }, [currentYear, currentMonth]);

  // Availability lookup by YYYY-MM-DD across current & next month
  const availabilityByIsoDate = useMemo(() => {
    const map = new Map<string, DayAvailabilityResponse>();
    const addDays = (avail: HourlyAvailabilityResponse | null) => {
      if (!avail?.days) return;
      avail.days.forEach((d) => {
        const iso = d.date || `${avail.year}-${String(avail.month).padStart(2, "0")}-${String(d.dayNumber).padStart(2, "0")}`;
        map.set(iso, d);
      });
    };
    addDays(monthAvailability);
    addDays(nextMonthAvailability);
    return map;
  }, [monthAvailability, nextMonthAvailability]);

  // Selected Dates: 1 day for katbketab, 3 consecutive days at once for 3aza
  const daysCount = bookingType === "3aza" ? 3 : 1;

  const selectedDates = useMemo<SelectedDateItem[]>(() => {
    const list: SelectedDateItem[] = [];
    for (let i = 0; i < daysCount; i++) {
      const dt = new Date(currentYear, currentMonth - 1, selectedDay + i);
      const y = dt.getFullYear();
      const m = dt.getMonth() + 1;
      const d = dt.getDate();
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      list.push({
        year: y,
        month: m,
        day: d,
        iso,
        label: `${d} ${monthNames[m - 1]} ${y}`,
      });
    }
    return list;
  }, [currentYear, currentMonth, selectedDay, daysCount]);

  // Allowed hour range based on bookingType:
  // - katbketab: full 24 hours (0 to 24, slots 0..23)
  // - 3aza: fixed from Morning (8:00) to Maghrib (18:00) for 3 days (hidden from user)
  const minAllowedStartHour = bookingType === "3aza" ? AZA_START_HOUR : 0;
  const maxAllowedEndHour = bookingType === "3aza" ? maghribHour : 24;

  // Compute status of each visible hour (minAllowedStartHour .. maxAllowedEndHour - 1) across all selectedDates
  // Because there is only 1 shared hall, any reservation (confirmed or pending, katbketab or 3aza) locks the hours.
  const visibleHourSlots = useMemo(() => {
    const slots: {
      hour: number;
      status: "AVAILABLE" | "PENDING" | "BOOKED" | "BUFFER" | "BLACKOUT";
    }[] = [];

    for (let h = minAllowedStartHour; h < maxAllowedEndHour; h++) {
      let combinedStatus: "AVAILABLE" | "PENDING" | "BOOKED" | "BUFFER" | "BLACKOUT" = "AVAILABLE";

      for (const sd of selectedDates) {
        const dayAvail = availabilityByIsoDate.get(sd.iso);
        if (!dayAvail) continue;
        if (dayAvail.status === "FULLY_BOOKED" && (!dayAvail.hours || dayAvail.hours.length === 0)) {
          combinedStatus = "BLACKOUT";
          break;
        }
        const slotObj = dayAvail.hours?.find((s) => s.hour === h);
        if (slotObj && slotObj.status !== "AVAILABLE") {
          if (slotObj.status === "BOOKED") {
            combinedStatus = "BOOKED";
            break;
          } else if (slotObj.status === "PENDING") {
            combinedStatus = "PENDING";
            break;
          } else if (slotObj.status === "BLACKOUT") {
            combinedStatus = "BLACKOUT";
            break;
          } else if (slotObj.status === "BUFFER") {
            combinedStatus = "BUFFER";
          }
        }
      }

      slots.push({ hour: h, status: combinedStatus });
    }
    return slots;
  }, [minAllowedStartHour, maxAllowedEndHour, selectedDates, availabilityByIsoDate]);

  const effectiveBufferHours = activeHall.bufferHours ?? 1;

  // Helper to check if a range [s, e) is completely available (including after-only turnaround buffer)
  const isRangeAvailable = (s: number, e: number): boolean => {
    if (s < minAllowedStartHour || e > maxAllowedEndHour || s >= e) return false;
    for (let h = s; h < e; h++) {
      const slot = visibleHourSlots.find((item) => item.hour === h);
      if (!slot || slot.status !== "AVAILABLE") return false;
    }
    if (effectiveBufferHours > 0) {
      const bufferEnd = Math.min(e + effectiveBufferHours, 24);
      for (let h = e; h < bufferEnd; h++) {
        for (const sd of selectedDates) {
          const dayAvail = availabilityByIsoDate.get(sd.iso);
          const slotObj = dayAvail?.hours?.find((item) => item.hour === h);
          if (slotObj && (slotObj.status === "BOOKED" || slotObj.status === "PENDING")) {
            return false;
          }
        }
      }
    }
    return true;
  };

  // Helper to check if a calendar date has already passed (strictly before today)
  const isPastCalendarDay = (day: number, month = currentMonth, year = currentYear): boolean => {
    if (year < today.year) return true;
    if (year > today.year) return false;
    if (month < today.month) return true;
    if (month > today.month) return false;
    return day < today.day;
  };

  // Helper to check if a single ISO date itself conflicts with a 3aza window (Morning..Maghrib + after-only buffer)
  const isIsoDateBlockedForAza = (iso: string): boolean => {
    const dayData = availabilityByIsoDate.get(iso);
    if (!dayData) return false;

    if (dayData.status === "FULLY_BOOKED" && (!dayData.hours || dayData.hours.length === 0)) {
      return true;
    }

    const azaHours = (dayData.hours || []).filter(
      (h) => h.hour >= AZA_START_HOUR && h.hour < maghribHour
    );
    if (azaHours.length > 0) {
      const hasConflictInAzaWindow = azaHours.some((h) => h.status !== "AVAILABLE");
      const azaBufferEnd = Math.min(maghribHour + effectiveBufferHours, 24);
      const hasConflictInAzaBuffer =
        effectiveBufferHours > 0 &&
        (dayData.hours || []).some(
          (h) =>
            h.hour >= maghribHour &&
            h.hour < azaBufferEnd &&
            (h.status === "BOOKED" || h.status === "PENDING")
        );
      if (hasConflictInAzaWindow || hasConflictInAzaBuffer) {
        return true;
      }
    }
    return false;
  };

  // Helper to check if a calendar day `day` can be selected
  // - Any day strictly before today is "PAST" (greyed out and cannot be pressed).
  // - For 3aza: distinguishes:
  //   * "FULLY_BOOKED": day itself is booked/blocked during Morning..Maghrib.
  //   * "CANNOT_START": day itself is FREE (can be Day 2 or Day 3 of an earlier 3aza),
  //     but cannot START a 3-day 3aza because day+1 or day+2 has a conflicting reservation.
  //   * "AVAILABLE": all 3 days (day, day+1, day+2) are free for 3aza.
  // - For katbketab: checks all 24 hours on `day`.
  const getCalendarDayStatus = (
    day: number
  ): "PAST" | "AVAILABLE" | "PARTIALLY_BOOKED" | "CANNOT_START" | "FULLY_BOOKED" => {
    if (isPastCalendarDay(day, currentMonth, currentYear)) {
      return "PAST";
    }

    if (bookingType === "3aza") {
      const isos: string[] = [];
      for (let i = 0; i < 3; i++) {
        const dt = new Date(currentYear, currentMonth - 1, day + i);
        isos.push(
          `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`
        );
      }
      if (isIsoDateBlockedForAza(isos[0])) {
        return "FULLY_BOOKED";
      }
      if (isIsoDateBlockedForAza(isos[1]) || isIsoDateBlockedForAza(isos[2])) {
        return "CANNOT_START";
      }
      return "AVAILABLE";
    }

    // katbketab (1 day, 24 hours)
    const dt = new Date(currentYear, currentMonth - 1, day);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const dayData = availabilityByIsoDate.get(iso);
    if (!dayData) return "AVAILABLE";

    const relevantHours = dayData.hours || [];
    if (relevantHours.length > 0) {
      const bookableCount = relevantHours.filter((h) => {
        if (h.status !== "AVAILABLE") return false;
        if (effectiveBufferHours <= 0) return true;
        const bufEnd = Math.min(h.hour + 1 + effectiveBufferHours, 24);
        return !relevantHours.some(
          (next) =>
            next.hour >= h.hour + 1 &&
            next.hour < bufEnd &&
            (next.status === "BOOKED" || next.status === "PENDING")
        );
      }).length;
      if (bookableCount === 0) return "FULLY_BOOKED";
      if (bookableCount < relevantHours.length) return "PARTIALLY_BOOKED";
      return "AVAILABLE";
    }

    if (dayData.status === "FULLY_BOOKED") return "FULLY_BOOKED";
    if (dayData.status === "PARTIALLY_BOOKED") return "PARTIALLY_BOOKED";
    return "AVAILABLE";
  };

  const selectedDayStatus = getCalendarDayStatus(selectedDay);
  const isSelectedStartValid =
    selectedDay <= daysInMonth &&
    (selectedDayStatus === "AVAILABLE" || selectedDayStatus === "PARTIALLY_BOOKED");

  // Auto-advance selectedDay if it falls on a PAST, FULLY_BOOKED, CANNOT_START day, or exceeds daysInMonth
  useEffect(() => {
    setCalendarHint(null);
    const status = getCalendarDayStatus(selectedDay);
    if (
      selectedDay > daysInMonth ||
      status === "PAST" ||
      status === "FULLY_BOOKED" ||
      status === "CANNOT_START"
    ) {
      for (let d = 1; d <= daysInMonth; d++) {
        const st = getCalendarDayStatus(d);
        if (st === "AVAILABLE" || st === "PARTIALLY_BOOKED") {
          if (d !== selectedDay) {
            setSelectedDay(d);
          }
          return;
        }
      }
    }
  }, [currentYear, currentMonth, daysInMonth, bookingType, availabilityByIsoDate, maghribHour, effectiveBufferHours]);

  // Auto-adjust startHour & endHour when switching bookingType or selectedDay
  useEffect(() => {
    setIsPickingEndHour(false);

    if (bookingType === "3aza") {
      // 3aza is always fixed from Morning to Maghrib for 3 days
      setStartHour(AZA_START_HOUR);
      setEndHour(maghribHour);
      return;
    }

    if (isRangeAvailable(startHour, endHour)) {
      return;
    }

    // Preferred default window for katbketab: 6:00 PM - 10:00 PM
    if (isRangeAvailable(18, 22)) {
      setStartHour(18);
      setEndHour(22);
      return;
    }

    // Otherwise find first available slot on that day (respecting after-only buffer)
    const firstAvail = visibleHourSlots.find((s) => isRangeAvailable(s.hour, s.hour + 1));
    if (firstAvail) {
      const s = firstAvail.hour;
      let e = s + 1;
      while (e < Math.min(s + 3, maxAllowedEndHour) && isRangeAvailable(s, e + 1)) {
        e++;
      }
      setStartHour(s);
      setEndHour(e);
    }
  }, [bookingType, maghribHour, minAllowedStartHour, maxAllowedEndHour, selectedDay, currentMonth, currentYear, visibleHourSlots, effectiveBufferHours]);

  // Handle clicking an hour tile in the interactive grid (works just like selecting dates)
  const handleHourTileClick = (clickedHour: number) => {
    const slot = visibleHourSlots.find((s) => s.hour === clickedHour);
    if (!slot || slot.status !== "AVAILABLE") return;

    setErrorMessage(null);

    if (bookingType === "3aza") {
      // 3aza hours are locked (Morning to Maghrib)
      setStartHour(AZA_START_HOUR);
      setEndHour(maghribHour);
      setIsPickingEndHour(false);
      return;
    }

    const canEndAtClicked = isRangeAvailable(clickedHour, clickedHour + 1);

    if (!isPickingEndHour || clickedHour < startHour) {
      if (!canEndAtClicked) {
        setErrorMessage(
          `لا يمكن اختيار الساعة ${formatShortHour(clickedHour)} لأن الحجز يتطلب ${effectiveBufferHours} ساعة تجهيز بعد انتهائه قبل بدء الحجز التالي.`
        );
        return;
      }
      // First click (or clicked an earlier hour): start a new selection at clickedHour
      setStartHour(clickedHour);
      setEndHour(clickedHour + 1);
      setIsPickingEndHour(true);
      return;
    }

    if (clickedHour === startHour) {
      // Clicked same hour again: confirm 1-hour booking
      setStartHour(clickedHour);
      setEndHour(clickedHour + 1);
      setIsPickingEndHour(false);
      return;
    }

    // clickedHour > startHour: check if all hours in [startHour, clickedHour + 1) and its after-buffer are available
    if (isRangeAvailable(startHour, clickedHour + 1)) {
      setEndHour(clickedHour + 1);
      setIsPickingEndHour(false);
    } else if (canEndAtClicked) {
      // Blocked slot in between -> start fresh selection at clickedHour
      setStartHour(clickedHour);
      setEndHour(clickedHour + 1);
      setIsPickingEndHour(true);
    } else {
      setErrorMessage(
        `لا يمكن إنهاء الحجز عند الساعة ${formatShortHour(clickedHour + 1)} لأن الحجز يتطلب ${effectiveBufferHours} ساعة تجهيز بعد انتهائه قبل بدء الحجز التالي.`
      );
    }
  };

  // Fixed flat fee: 100 OMR for marriage (regardless of hours) and 100 OMR total for 3aza (3 days)
  const dailyDurationHours = Math.max(1, endHour - startHour);
  const totalPrice = 100;

  const dailyDurationText =
    dailyDurationHours === 1
      ? "ساعة واحدة"
      : dailyDurationHours === 2
      ? "ساعتان"
      : `${dailyDurationHours} ساعات`;

  const selectedDateSummaryText =
    bookingType === "3aza" && selectedDates.length === 3
      ? `من ${selectedDates[0].label} إلى ${selectedDates[2].label} (3 أيام متتالية)`
      : `${selectedDates[0]?.label || ""}`;

  const handleButtonMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
  };

  const clearReceiptSelection = () => {
    if (receiptPreviewUrl && receiptPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(receiptPreviewUrl);
    }
    setReceiptFile(null);
    setReceiptPreviewUrl(null);
  };

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type.toLowerCase())) {
      setErrorMessage("يرجى اختيار ملف صورة صالح (JPG, PNG, WebP) لإيصال التحويل.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("حجم الصورة كبير جداً، الحد الأقصى 10 ميجابايت.");
      return;
    }
    if (receiptPreviewUrl && receiptPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(receiptPreviewUrl);
    }
    setReceiptFile(file);
    const objectUrl = URL.createObjectURL(file);
    setReceiptPreviewUrl(objectUrl);
    setErrorMessage(null);
  };

  // Handle Booking Form Submit
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validate fields neatly
    const errors: typeof fieldErrors = {};
    if (!fullName.trim()) {
      errors.fullName = "يرجى إدخال اسم صاحب الحجز (الثلاثي أو الرباعي)";
    }
    if (!nationalId.trim()) {
      errors.nationalId = "يرجى إدخال الرقم المدني / الهوية الوطنية";
    }
    if (!email.trim()) {
      errors.email = "يرجى إدخال البريد الإلكتروني لاستلام السند والتأكيد";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "يرجى كتابة بريد إلكتروني صحيح (مثال: name@example.com)";
    }
    if (!phone.trim()) {
      errors.phone = "يرجى إدخال رقم الهاتف للتواصل";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage("يرجى استكمال البيانات الإلزامية المحددة بالأسفل للمتابعة.");
      // Smooth scroll to the first field with an error
      const firstErrorKey = Object.keys(errors)[0];
      const el = document.getElementById(`booking-field-${firstErrorKey}`);
      if (el) {
        el.focus();
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    setFieldErrors({});

    if (isPastCalendarDay(selectedDay, currentMonth, currentYear)) {
      setErrorMessage("لا يمكن الحجز في تاريخ فائت — يرجى اختيار تاريخ من اليوم فصاعداً.");
      return;
    }

    if (!isSelectedStartValid) {
      setErrorMessage(
        bookingType === "3aza"
          ? "لا تتوفر 3 أيام متتالية بدءاً من التاريخ المحدد بسبب تعارض مع حجز آخر — يرجى اختيار تاريخ متاح أو الانتقال للشهر التالي."
          : "التاريخ المحدد غير متاح للحجز — يرجى اختيار تاريخ متاح."
      );
      return;
    }

    const effectiveStartHour = bookingType === "3aza" ? AZA_START_HOUR : startHour;
    const effectiveEndHour = bookingType === "3aza" ? maghribHour : endHour;

    if (effectiveEndHour <= effectiveStartHour) {
      setErrorMessage("ساعة الانتهاء يجب أن تكون بعد ساعة البدء.");
      return;
    }

    if (!isRangeAvailable(effectiveStartHour, effectiveEndHour)) {
      setErrorMessage(
        "القاعة محجوزة بالفعل في هذه الفترة (توجد قاعة واحدة فقط مشتركة لعقد الزواج والعزاء) — يرجى اختيار تاريخ أو وقت متاح."
      );
      return;
    }

    if (!receiptFile && !receiptPreviewUrl) {
      setErrorMessage("يرجى إرفاق صورة إشعار أو إيصال سداد المبلغ عبر التحويل البنكي للمتابعة.");
      const el = document.getElementById("booking-field-receipt");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    const eventDate = selectedDates[0].iso;
    const endDate = selectedDates[selectedDates.length - 1].iso;

    try {
      setIsSubmitting(true);
      let uploadedReceiptUrl: string | undefined = undefined;
      if (receiptFile) {
        setIsUploadingReceipt(true);
        const uploadRes = await uploadPaymentReceiptFile(receiptFile);
        uploadedReceiptUrl = uploadRes.imageUrl;
      }

      const res = await createBooking({
        hallId: activeHall.id,
        fullName: fullName.trim(),
        nationalId: nationalId.trim(),
        phone: phone.trim(),
        secondaryPhone: secondaryPhone.trim() || undefined,
        email: email.trim(),
        bookingType,
        eventDate,
        endDate,
        daysCount,
        startHour: effectiveStartHour,
        endHour: effectiveEndHour,
        notes: notes.trim() || undefined,
        paymentReceiptImageUrl: uploadedReceiptUrl,
      });

      if (res?.booking && uploadedReceiptUrl && !res.booking.paymentReceiptImageUrl) {
        res.booking.paymentReceiptImageUrl = resolveReceiptImageUrl(uploadedReceiptUrl);
      }

      setConfirmedBooking(res.booking);
      clearReceiptSelection();
      setNotes("");
      refreshAvailability();
      window.scrollTo({ top: 150, behavior: "smooth" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل تسجيل الحجز، يرجى مراجعة البيانات والمحاولة مجدداً.";
      setErrorMessage(msg);
      refreshAvailability();
    } finally {
      setIsSubmitting(false);
      setIsUploadingReceipt(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#040812] text-[#FAF7F0] flex flex-col font-sans text-right selection:bg-[#D4AF85] selection:text-[#0B1220] overflow-x-hidden">
      <MajlisShaderBackground imageSrc="/majlis-hall.jpg?v=3" />
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-12 sm:pb-24 w-full flex-1">
        {/* Toggle Occasion Type */}
        <div data-glass-card="true" className="glass-card max-w-md mx-auto grid grid-cols-2 gap-3 mb-10 sm:mb-14 p-1.5 bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
          <button
            onClick={() => setBookingType("katbketab")}
            onMouseMove={handleButtonMouseMove}
            className={`relative group overflow-hidden py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer ${
              bookingType === "katbketab"
                ? "bg-gradient-to-r from-[#D4AF85]/40 via-white/20 to-[#1E447B]/60 backdrop-blur-xl border border-[#FFF0C8] text-[#FFF9E6] font-black shadow-lg scale-[1.02]"
                : "bg-white/[0.06] hover:bg-white/[0.16] border border-white/10 text-white/80"
            }`}
          >
            <HeartHandshake className="w-4 h-4 text-[#D4AF85] relative z-10" />
            <span className="relative z-10">حجز عقد زواج</span>
          </button>
          <button
            onClick={() => setBookingType("3aza")}
            onMouseMove={handleButtonMouseMove}
            className={`relative group overflow-hidden py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer ${
              bookingType === "3aza"
                ? "bg-gradient-to-r from-[#D4AF85]/40 via-white/20 to-[#1E447B]/60 backdrop-blur-xl border border-[#FFF0C8] text-[#FFF9E6] font-black shadow-lg scale-[1.02]"
                : "bg-white/[0.06] hover:bg-white/[0.16] border border-white/10 text-white/80"
            }`}
          >
            <Building2 className="w-4 h-4 text-[#D4AF85] relative z-10" />
            <span className="relative z-10">حجز عزاء (3 أيام)</span>
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="max-w-2xl mx-auto mb-8 p-4 rounded-2xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs sm:text-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-white/60 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP B: CONFIRMED OR PENDING APPROVAL VOUCHER (DAR-XXXXXX) */}
        {confirmedBooking && (
          <div data-glass-card="true" className="glass-card max-w-2xl mx-auto bg-slate-950/40 backdrop-blur-xl border border-white/25 rounded-3xl p-6 sm:p-10 text-center shadow-[0_25px_60px_rgba(0,0,0,0.5)] relative overflow-hidden space-y-6">
            {confirmedBooking.status === "PENDING_APPROVAL" ? (
              <div className="w-20 h-20 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-300 flex items-center justify-center mx-auto shadow-lg animate-pulse">
                <Clock className="w-10 h-10 text-amber-400" />
              </div>
            ) : (
              <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300 flex items-center justify-center mx-auto shadow-lg animate-bounce">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>
            )}

            <div>
              {confirmedBooking.status === "PENDING_APPROVAL" ? (
                <span className="text-xs font-bold px-3.5 py-1 bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/40">
                  تم استلام الطلب وبانتظار اعتماد الإدارة (PENDING_APPROVAL)
                </span>
              ) : (
                <span className="text-xs font-bold px-3.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/40">
                  الحجز مؤكد ومسجل رسمياً (CONFIRMED)
                </span>
              )}

              <h2 className="text-2xl sm:text-3xl font-black text-[#FFF2D2] mt-3">
                {confirmedBooking.status === "PENDING_APPROVAL"
                  ? "تم استلام طلب الحجز وإيصال السداد بنجاح"
                  : confirmedBooking.bookingType === "katbketab"
                  ? "بارك الله لكما وبارك عليكما وجمع بينكما في خير"
                  : "عظم الله أجركم وأحسن عزاءكم ورحم ميتكم"}
              </h2>
              <p className="text-[#DCE6F2] text-xs sm:text-sm mt-1">
                {confirmedBooking.status === "PENDING_APPROVAL"
                  ? "طلبكم قيد مراجعة وتدقيق إدارة المجلس، وسيتم اعتماد الحجز والتواصل معكم بعد مراجعة إيصال السداد."
                  : "تم اعتماد وتأكيد حجزكم في مجلس جامع الحق وتم إرسال تفاصيل السند إلى بريدك الإلكتروني:"}
                <strong className="block text-[#FFE8B8] font-mono text-sm mt-1 dir-ltr">{confirmedBooking.email}</strong>
              </p>
            </div>

            {/* Official Voucher Card */}
            <div className="bg-white/[0.06] border border-white/20 rounded-2xl p-6 text-right text-xs space-y-3 shadow-inner">
              <div className="flex justify-between items-center border-b border-white/15 pb-3">
                <div>
                  <span className="text-[#8EA3BF] block text-[10px]">كود السند المرجعي</span>
                  <span className="text-xl font-mono font-bold text-white">{confirmedBooking.code}</span>
                </div>
                {confirmedBooking.status === "PENDING_APPROVAL" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    الحالة: بانتظار الاعتماد
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    الحالة: مؤكد CONFIRMED
                  </span>
                )}
              </div>

              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">اسم القاعة:</span>
                <span className="font-bold text-white">{confirmedBooking.hallName}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">صاحب الحجز:</span>
                <span className="font-bold text-white">{confirmedBooking.fullName}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">الرقم المدني:</span>
                <span className="font-bold text-white font-mono">{confirmedBooking.nationalId}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">الهاتف:</span>
                <span className="font-bold text-white font-mono dir-ltr">{confirmedBooking.phone}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">تاريخ المناسبة:</span>
                <span className="font-bold text-white font-mono">
                  {confirmedBooking.endDate && confirmedBooking.endDate !== confirmedBooking.eventDate
                    ? `من ${confirmedBooking.eventDate} إلى ${confirmedBooking.endDate} (${confirmedBooking.daysCount || 3} أيام)`
                    : confirmedBooking.eventDate}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">
                  {confirmedBooking.bookingType === "3aza" ? "توقيت العزاء:" : "الساعات المحجوزة:"}
                </span>
                <span className="font-bold text-white">
                  {confirmedBooking.bookingType === "3aza"
                    ? "من الصباح حتى المغرب"
                    : `من ${formatShortHour(confirmedBooking.startHour)} حتى ${formatShortHour(confirmedBooking.endHour)} (${confirmedBooking.durationHours} ساعات)`}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">فترة التجهيز المطبقة (Buffer):</span>
                <span className="font-bold text-[#FFE8B8]">
                  {confirmedBooking.appliedBufferHours} ساعة مخصصة تلقائياً بعد الحجز
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-b border-white/10 pb-2">
                <span className="text-[#8EA3BF]">المبلغ الإجمالي:</span>
                <span className="font-black text-emerald-400 font-mono text-base">
                  {confirmedBooking.totalAmount} {confirmedBooking.currency || "ر.ع"}
                </span>
              </div>

              {/* Attached Payment Receipt Preview in Voucher */}
              {confirmedBooking.paymentReceiptImageUrl && (
                <div className="pt-2 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-amber-300 font-bold flex items-center gap-1.5 text-xs">
                      <ImageIcon className="w-4 h-4 text-amber-400" />
                      <span>إيصال السداد المرفق:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLightboxImage(confirmedBooking.paymentReceiptImageUrl!)}
                      className="text-[11px] text-[#FFE8B8] hover:underline"
                    >
                      معاينة الإيصال مكبراً
                    </button>
                  </div>
                  <div
                    onClick={() => setSelectedLightboxImage(confirmedBooking.paymentReceiptImageUrl!)}
                    className="relative rounded-xl overflow-hidden border border-white/20 bg-black/40 max-h-52 flex items-center justify-center p-2 cursor-pointer hover:border-[#D4AF85] transition"
                  >
                    <img
                      src={confirmedBooking.paymentReceiptImageUrl}
                      alt="إيصال السداد"
                      className="max-h-48 max-w-full rounded-lg object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* New Booking Button */}
            <div className="flex justify-center">
              <button
                onClick={() => {
                  setConfirmedBooking(null);
                  clearReceiptSelection();
                  setNotes("");
                  refreshAvailability();
                }}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#D4AF85] via-[#FFE8B8] to-[#C59B63] text-[#0A1628] font-black text-xs sm:text-sm shadow-lg hover:scale-[1.01] active:scale-95 transition cursor-pointer"
              >
                تسجيل حجز جديد
              </button>
            </div>
          </div>
        )}

        {/* STEP C: ACTIVE RESERVATION WIZARD */}
        {!confirmedBooking && (
          <div className="space-y-8 sm:space-y-10">
            {/* Step 1 & Step 2 Side-by-Side: Symmetrical Equal-Size Boxes on Laptop View */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-8 xl:gap-10 items-stretch">
              {/* Step 1: Calendar Widget */}
              <div className="flex flex-col h-full">
                <div
                  data-glass-card="true"
                  className="glass-card bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[32px] p-5 sm:p-7 shadow-[0_25px_60px_rgba(0,0,0,0.45)] text-[#FAF7F0] relative overflow-hidden flex flex-col justify-between h-full"
                >
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-white/15">
                      <div>
                        <h2 className="text-lg sm:text-xl font-black font-sans flex items-center">
                          <span className="text-[#FFE8B8] font-mono font-black ml-2">1.</span>
                          <span className="bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent inline-block pe-2 ps-1 py-0.5 leading-normal">
                            {bookingType === "3aza"
                              ? "اختر تاريخ بداية العزاء (٣ أيام متتالية)"
                              : "اختر تاريخ المناسبة من التقويم"}
                          </span>
                        </h2>
                        <p className="text-xs text-[#DCE6F2] mt-0.5">
                          {bookingType === "3aza"
                            ? "اضغط على اليوم الأول ليتم تحديد 3 أيام متتالية لمجلس العزاء تلقائياً"
                            : "اضغط على اليوم المطلوب لتحديده والاطلاع على الساعات المتاحة"}
                        </p>
                      </div>

                      {/* Month Controls */}
                      <div className="flex items-center gap-1.5 bg-white/[0.08] border border-white/20 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          disabled={currentYear < today.year || (currentYear === today.year && currentMonth <= today.month)}
                          onClick={() => {
                            if (currentYear < today.year || (currentYear === today.year && currentMonth <= today.month)) {
                              return;
                            }
                            if (currentMonth === 1) {
                              setCurrentMonth(12);
                              setCurrentYear((y) => y - 1);
                            } else {
                              setCurrentMonth((m) => m - 1);
                            }
                          }}
                          className={`p-1.5 rounded-lg transition ${
                            currentYear < today.year || (currentYear === today.year && currentMonth <= today.month)
                              ? "text-white/20 cursor-not-allowed"
                              : "hover:bg-white/20 text-[#FFE8B8] cursor-pointer"
                          }`}
                          title="الشهر السابق"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <span className="text-xs font-bold text-[#FFF2D2] px-3 min-w-[105px] text-center">
                          {currentMonthName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (currentMonth === 12) {
                              setCurrentMonth(1);
                              setCurrentYear((y) => y + 1);
                            } else {
                              setCurrentMonth((m) => m + 1);
                            }
                          }}
                          className="p-1.5 rounded-lg hover:bg-white/20 text-[#D4AF85] transition cursor-pointer"
                          title="الشهر التالي"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* 3-Day Selection Banner for 3aza */}
                    {bookingType === "3aza" && (
                      isSelectedStartValid ? (
                        <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-[#D4AF85]/15 border border-[#D4AF85]/40 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 text-[#FFF2D2] font-bold">
                            <CalendarIcon className="w-4 h-4 text-[#FFE8B8] shrink-0" />
                            <span>تحديد 3 أيام متتالية للعزاء:</span>
                          </div>
                          <span className="font-bold text-[#FFE8B8]">
                            {selectedDateSummaryText}
                          </span>
                        </div>
                      ) : (
                        <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
                          <div className="flex items-center gap-2 font-bold">
                            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                            <span>لا تتوفر 3 أيام متتالية للبدء في هذا الشهر — يرجى الانتقال إلى الشهر التالي.</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (currentMonth === 12) {
                                setCurrentMonth(1);
                                setCurrentYear((y) => y + 1);
                              } else {
                                setCurrentMonth((m) => m + 1);
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-[#D4AF85]/25 hover:bg-[#D4AF85]/40 border border-[#D4AF85]/50 text-[#FFE8B8] font-bold transition cursor-pointer"
                          >
                            الشهر التالي
                          </button>
                        </div>
                      )
                    )}

                    {/* Weekday names */}
                    <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#FFE8B8] mb-3 py-2.5 bg-white/[0.06] rounded-xl">
                      <span>الأحد</span>
                      <span>الإثنين</span>
                      <span>الثلاثاء</span>
                      <span>الأربعاء</span>
                      <span>الخميس</span>
                      <span>الجمعة</span>
                      <span>السبت</span>
                    </div>

                    {/* Day Buttons with backend live availability status & 3-day selection highlight */}
                    <div className="grid grid-cols-7 gap-2">
                      {Array.from({ length: startDayOffset }).map((_, i) => (
                        <div key={`offset-${i}`} className="h-11 sm:h-12" />
                      ))}

                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1;
                        const dayStatus = getCalendarDayStatus(day);
                        const isPast = dayStatus === "PAST";
                        const isFullyBooked = dayStatus === "FULLY_BOOKED";
                        const isCannotStart = dayStatus === "CANNOT_START";
                        const isPartiallyBooked = dayStatus === "PARTIALLY_BOOKED";
                        const isHardDisabled = isPast || isFullyBooked;

                        // Allow free-but-cannot-start days (e.g. Dec 30 when Jan 1 is booked)
                        // to light up properly as Day 2 or Day 3 of an earlier valid 3-day 3aza!
                        const selectedIdx =
                          isSelectedStartValid && !isHardDisabled
                            ? selectedDates.findIndex(
                                (sd) => sd.year === currentYear && sd.month === currentMonth && sd.day === day
                              )
                            : -1;
                        const isSelected = selectedIdx !== -1;

                        return (
                          <button
                            key={day}
                            type="button"
                            disabled={isHardDisabled}
                            aria-disabled={isHardDisabled || isCannotStart}
                            title={
                              isCannotStart
                                ? "اليوم نفسه متاح ضمن حجز سابق، لكن لا يمكن بدء عزاء (3 أيام) منه لوجود حجز خلال اليومين التاليين"
                                : undefined
                            }
                            onClick={() => {
                              if (isHardDisabled) return;
                              if (isCannotStart) {
                                setCalendarHint(
                                  `لا يمكن بدء حجز العزاء (3 أيام) يوم ${day} ${currentMonthName} لوجود حجز قائم خلال اليومين التاليين. يمكنك اختيار يوم أسبق تكتمل أيامه الـ 3 قبل الحجز القادم.`
                                );
                                return;
                              }
                              setCalendarHint(null);
                              setSelectedDay(day);
                            }}
                            onMouseMove={isHardDisabled || isCannotStart ? undefined : handleButtonMouseMove}
                            className={`relative group overflow-hidden h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-bold transition flex flex-col items-center justify-center ${
                              isSelected
                                ? "bg-gradient-to-br from-[#D4AF85]/60 via-white/30 to-[#122849]/75 border-2 border-[#FFF0C8] text-[#FFF9E6] shadow-lg scale-105 z-10 cursor-pointer"
                                : isPast
                                ? "bg-slate-600/25 text-slate-400/40 border border-slate-500/20 cursor-not-allowed select-none opacity-55"
                                : isFullyBooked
                                ? "bg-black/40 text-white/30 cursor-not-allowed line-through border border-white/5"
                                : isCannotStart
                                ? "bg-amber-950/25 text-amber-200/55 border border-dashed border-amber-400/35 cursor-not-allowed"
                                : isPartiallyBooked
                                ? "bg-amber-400/[0.15] text-[#FFF3D6] border border-amber-300/40 hover:bg-amber-400/[0.25] cursor-pointer"
                                : "bg-white/[0.08] hover:bg-white/[0.2] text-white border border-white/20 cursor-pointer"
                            }`}
                          >
                            <span className="relative z-10 leading-none">{day}</span>
                            {isSelected && bookingType === "3aza" && (
                              <span className="relative z-10 text-[9px] font-extrabold text-[#FFE8B8] mt-0.5 leading-none">
                                اليوم {selectedIdx + 1}
                              </span>
                            )}
                            {isPartiallyBooked && !isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 absolute bottom-1.5 shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Friendly feedback when user taps a CANNOT_START day */}
                    {calendarHint && bookingType === "3aza" && (
                      <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-100 flex items-start gap-2 text-right leading-relaxed">
                        <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <span>{calendarHint}</span>
                      </div>
                    )}

                    {/* Spillover notice if Day 2 or Day 3 is in next month */}
                    {bookingType === "3aza" &&
                      isSelectedStartValid &&
                      selectedDates.some((sd) => sd.month !== currentMonth || sd.year !== currentYear) && (
                        <div className="mt-3 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 text-[11px] text-[#FFE8B8] text-center">
                          يمتد الحجز إلى الشهر التالي:{" "}
                          {selectedDates.map((sd, idx) => `اليوم ${idx + 1} (${sd.label})`).join(" • ")}
                        </div>
                      )}
                  </div>

                  {/* Legend */}
                  <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-6 pt-4 border-t border-white/15 text-xs text-[#DCE6F2]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-gradient-to-r from-[#D4AF85] to-[#1E447B] border border-white" />
                      <span className="text-[#FFF2D2] font-semibold">
                        {bookingType === "3aza" ? "الأيام الـ 3 المحددة" : `المحدد (${selectedDay} ${currentMonthName})`}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-white/20 border border-white/40" />
                      <span>متاح بالكامل</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-amber-400" />
                      <span>متاح جزئياً</span>
                    </span>
                    {bookingType === "3aza" && (
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-amber-950/60 border border-dashed border-amber-400/70" />
                        <span className="text-amber-200/75">لا يكفي 3 أيام متتالية</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-black/50 border border-white/20" />
                      <span className="text-white/40">محجوز / مغلق</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-slate-500/40 border border-slate-400/30" />
                      <span className="text-slate-400/70">تاريخ فائت</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 2: Interactive Hour Grid Selector */}
              <div className="flex flex-col h-full">
                <div
                  data-glass-card="true"
                  className="glass-card bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[32px] p-5 sm:p-7 shadow-[0_25px_60px_rgba(0,0,0,0.45)] relative overflow-hidden flex flex-col justify-between h-full space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/15">
                      <div>
                        <h2 className="text-lg sm:text-xl font-black font-sans flex items-center">
                          <span className="text-[#FFE8B8] font-mono font-black ml-2">2.</span>
                          <span className="bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent font-black inline-block pe-2 ps-1 py-0.5 leading-normal">
                            {bookingType === "3aza"
                              ? "توقيت العزاء (من الصباح حتى المغرب)"
                              : "اختر الساعات بنفس طريقة اختيار التاريخ"}
                          </span>
                        </h2>
                        <p className="text-xs text-[#DCE6F2] mt-0.5">
                          {bookingType === "3aza"
                            ? "توقيت مجلس العزاء ثابت يومياً من الصباح حتى المغرب لمدة 3 أيام متتالية"
                            : isPickingEndHour
                            ? `تم تحديد البداية (${formatShortHour(startHour)}) — اضغط الآن على ساعة النهاية لتوسيع الفترة`
                            : "اضغط على ساعة البدء ثم اضغط على ساعة الانتهاء لتحديد الفترة المطلوبة"}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#D4AF85]/20 text-[#FFE8B8] border border-[#D4AF85]/30">
                        {bookingType === "3aza"
                          ? `100 ${activeHall.currency || "ر.ع"} (لـ 3 أيام)`
                          : `رسوم ثابتة: 100 ${activeHall.currency || "ر.ع"}`}
                      </span>
                    </div>

                    {/* Mode Banner: 24 Hours for Marriage vs Fixed Morning-to-Maghrib for 3aza */}
                    {bookingType === "3aza" ? (
                      <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-400/40 text-sm text-[#FFF2D2] space-y-3">
                        <div className="flex items-center gap-2.5 text-[#FFE8B8] font-black">
                          <Sun className="w-5 h-5 text-amber-300 shrink-0" />
                          <span>مواعيد مجلس العزاء: من الصباح حتى المغرب</span>
                        </div>
                        <p className="text-xs text-[#DCE6F2] leading-relaxed">
                          يُحجز مجلس العزاء لمدة <strong>3 أيام متتالية</strong> بشكل ثابت <strong>من الصباح حتى المغرب</strong> دون الحاجة لاختيار ساعات محددة، وبسعر إجمالي ثابت <strong>100 {activeHall.currency || "ر.ع"}</strong> للأيام الثلاثة كاملة.
                        </p>
                        <div className="pt-2 border-t border-amber-400/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FFE8B8]">
                          <span>الأيام المحددة:</span>
                          <span className="font-bold">{selectedDateSummaryText}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-white/[0.06] border border-white/15 text-xs text-[#DCE6F2] flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-[#D4AF85] shrink-0" />
                        <span>
                          جميع ساعات اليوم (<strong>٢٤ ساعة</strong>) متاحة لحجز عقد الزواج برسوم ثابتة <strong>100 {activeHall.currency || "ر.ع"}</strong> مهما كان عدد الساعات (الساعات المحجوزة لعقد زواج أو عزاء تظهر غير متاحة لأنها قاعة واحدة).
                        </span>
                      </div>
                    )}

                    {/* Conflict Alert if selected day(s) have a reservation */}
                    {!isRangeAvailable(
                      bookingType === "3aza" ? AZA_START_HOUR : startHour,
                      bookingType === "3aza" ? maghribHour : endHour
                    ) && (
                      <div className="p-3 rounded-2xl bg-red-950/60 border border-red-500/50 text-xs text-red-200 flex items-center gap-2.5">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>
                          {bookingType === "3aza"
                            ? "القاعة محجوزة بالفعل خلال أحد الأيام الثلاثة المحددة (لعقد زواج أو عزاء) — يرجى اختيار تاريخ آخر متاح."
                            : "توجد ساعات محجوزة في الفترة المحددة — يرجى اختيار ساعات متاحة."}
                        </span>
                      </div>
                    )}

                    {/* Interactive Hour Tiles Grid (only shown for Marriage / katbketab; hidden for 3aza) */}
                    {bookingType !== "3aza" && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                      {visibleHourSlots.map(({ hour, status }) => {
                        const isAvailable = status === "AVAILABLE";
                        const isSelected = hour >= startHour && hour < endHour;
                        const isStart = hour === startHour;
                        const isEnd = hour === endHour - 1;
                        const isSingleHour = isStart && isEnd;

                        let subLabel = `إلى ${formatShortHour(hour + 1)}`;
                        if (!isAvailable) {
                          subLabel =
                            status === "BUFFER"
                              ? "تجهيز"
                              : status === "BLACKOUT"
                              ? "مغلق"
                              : status === "PENDING"
                              ? "قيد المراجعة"
                              : "محجوز";
                        } else if (isSelected) {
                          if (isSingleHour) {
                            subLabel = isPickingEndHour ? "نقطة البدء" : "ساعة واحدة";
                          } else if (isStart) {
                            subLabel = "وقت البدء";
                          } else if (isEnd) {
                            subLabel = "وقت الانتهاء";
                          } else {
                            subLabel = "ضمن الفترة";
                          }
                        }

                        return (
                          <button
                            key={hour}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => handleHourTileClick(hour)}
                            onMouseMove={handleButtonMouseMove}
                            className={`relative group overflow-hidden h-14 rounded-xl px-1.5 py-1.5 text-center transition flex flex-col items-center justify-center cursor-pointer ${
                              isSelected
                                ? "bg-gradient-to-br from-[#D4AF85]/60 via-white/30 to-[#122849]/75 border-2 border-[#FFF0C8] text-[#FFF9E6] shadow-lg scale-[1.03] z-10"
                                : !isAvailable
                                ? status === "PENDING"
                                  ? "bg-amber-500/15 text-amber-200/70 cursor-not-allowed border border-amber-400/35"
                                  : status === "BUFFER"
                                  ? "bg-amber-950/30 text-amber-300/40 cursor-not-allowed line-through border border-amber-500/20"
                                  : "bg-black/40 text-white/30 cursor-not-allowed line-through border border-white/5"
                                : "bg-white/[0.08] hover:bg-white/[0.2] text-white border border-white/20"
                            }`}
                          >
                            <span className="relative z-10 text-xs font-black tracking-tight leading-tight">
                              {formatShortHour(hour)}
                            </span>
                            <span
                              className={`relative z-10 text-[9px] mt-0.5 leading-none font-bold ${
                                isSelected
                                  ? "text-[#FFE8B8]"
                                  : !isAvailable
                                  ? "text-white/30"
                                  : "text-[#8EA3BF]"
                              }`}
                            >
                              {subLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    )}
                  </div>

                  {/* Fixed Price & Summary Calculation */}
                  <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-auto">
                    <div className="space-y-0.5">
                      <span className="block text-[11px] text-[#8EA3BF]">
                        {bookingType === "3aza" ? "توقيت العزاء (لمدة 3 أيام متتالية):" : "إجمالي مدة الحجز:"}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-white block">
                        {bookingType === "3aza"
                          ? "من الصباح حتى المغرب"
                          : `${dailyDurationText} (من ${formatShortHour(startHour)} إلى ${formatShortHour(endHour)})`}
                      </span>
                      {bookingType === "3aza" && (
                        <span className="text-[11px] text-[#FFE8B8] font-semibold block">
                          {selectedDateSummaryText}
                        </span>
                      )}
                    </div>
                    <div className="text-right sm:text-left shrink-0">
                      <span className="block text-[11px] text-[#8EA3BF]">
                        {bookingType === "3aza" ? "إجمالي الرسوم (للأيام الـ 3):" : "إجمالي الرسوم (سعر ثابت):"}
                      </span>
                      <span className="text-lg font-black text-emerald-400 font-mono">
                        {totalPrice} {activeHall.currency || "ر.ع"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Hall Overview */}
            <div data-glass-card="true" className="glass-card bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[32px] p-5 sm:p-6 shadow-[0_25px_60px_rgba(0,0,0,0.45)] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-black font-sans flex items-center">
                  <span className="text-[#FFE8B8] font-mono font-black ml-2">3.</span>
                  <span className="bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent font-black inline-block pe-2 ps-1 py-0.5 leading-normal">
                    قاعة المجلس المعتمدة
                  </span>
                </h2>
                <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-[#FFE8B8] border border-white/20 font-bold">
                  تتسع حتى {activeHall.capacity} فرد
                </span>
              </div>

              <p className="text-xs text-[#DCE6F2] leading-relaxed">
                {activeHall.description || "قاعة المجلس العام مجهزة بأحدث وسائل التكييف، الصوتيات الرقمية، وشاشات العرض."}
              </p>

              <div className="pt-2 border-t border-white/15">
                <span className="text-[11px] text-[#FFE8B8]">
                  {bookingType === "3aza"
                    ? "مواعيد العزاء: من الصباح حتى المغرب (لمدة 3 أيام متتالية)"
                    : "ساعات الاستقبال لعقد الزواج: متاح ٢٤ ساعة"}
                </span>
              </div>
            </div>

            {/* Gallery Section - Lando Norris Style Stack-to-Fan Split on Scroll */}
            {showGallery && (
              <div className="relative w-full rounded-[32px] py-6 px-0 sm:p-10 space-y-6 overflow-visible">
                {/* Glass Card Box & Border: Visible at top header & bottom caption, transparent in the middle part where the pics are */}
                <div
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 74%, rgba(0,0,0,1) 84%, rgba(0,0,0,1) 100%)",
                    maskImage:
                      "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 74%, rgba(0,0,0,1) 84%, rgba(0,0,0,1) 100%)",
                  }}
                  className="absolute inset-0 rounded-[32px] bg-slate-950/35 backdrop-blur-xl border border-white/20 shadow-[0_25px_60px_rgba(0,0,0,0.45)] pointer-events-none z-0"
                />

                <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/15 pb-4 px-6 sm:px-0 gap-2">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-[#FFF2D2] flex items-center gap-2">
                      <Camera className="w-5 h-5 text-[#D4AF85]" />
                      <span>معرض صور جامع الحق والمجلس العام</span>
                    </h3>
                    <p className="text-xs text-[#8EA3BF] mt-1">
                      استكشف مرافق وصرح المجلس العام (مرّر للأسفل لتفرّق الصور أو انقر لتكبير أي صورة)
                    </p>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-[#FFE8B8] border border-white/15 font-bold">
                    {galleryImages.length} لقطات حصرية
                  </span>
                </div>

                {/* Centered Stack-to-Fan Stage (All cards stacked under each other first, then split on scroll) */}
                <div
                  ref={fanStageRef}
                  className="relative w-full h-[285px] sm:h-[460px] md:h-[500px] lg:h-[540px] flex items-start justify-center pt-2 sm:pt-6 overflow-visible select-none"
                >
                  {galleryImages.map((img, idx) => {
                    const total = galleryImages.length;
                    const mid = (total - 1) / 2;
                    // In RTL page, negate offset so index 0 fans left and last index fans right symmetrically
                    const offset = idx - mid;
                    const absOffset = Math.abs(offset);

                    const isMobile = viewportWidth < 640;
                    const isTablet = viewportWidth >= 640 && viewportWidth < 1024;

                    const stepX = isMobile
                      ? Math.min(27, Math.max(20, viewportWidth * 0.068))
                      : isTablet
                      ? 58
                      : 82;
                    const stepY = isMobile ? 13 : isTablet ? 23 : 26;
                    const stepRot = isMobile ? 6 : 7;

                    // Target fanned coordinates (when scrolled into view: fanProgress = 1)
                    const targetX = offset * stepX;
                    const targetY = Math.pow(absOffset, 1.42) * stepY;
                    const targetRot = offset * stepRot;

                    // Initial stacked coordinates (when first entering view: fanProgress = 0 -> all directly under each other)
                    const stackedX = 0;
                    const stackedY = absOffset * (isMobile ? 2 : 3);
                    const stackedRot = 0;
                    const stackedScale = 1 - absOffset * 0.025;

                    // Smoothly interpolate from stacked (0) to split fan (1) as user scrolls
                    const currentX = stackedX + (targetX - stackedX) * fanProgress;
                    const currentY = stackedY + (targetY - stackedY) * fanProgress;
                    const currentRot = stackedRot + (targetRot - stackedRot) * fanProgress;
                    const currentScale = stackedScale + (1 - stackedScale) * fanProgress;

                    const baseZ = Math.round(35 - absOffset * 4);
                    const isHovered = hoveredGalleryIndex === idx;

                    const finalX = currentX;
                    const finalY = isHovered ? currentY - (isMobile ? 16 : 26) : currentY;
                    const finalRot = isHovered ? currentRot * 0.25 : currentRot;
                    const finalScale = isHovered ? 1.07 : currentScale;

                    return (
                      <div
                        key={img.id}
                        onMouseEnter={() => setHoveredGalleryIndex(idx)}
                        onMouseLeave={() => setHoveredGalleryIndex(null)}
                        onClick={() => {
                          if (isMobile && hoveredGalleryIndex !== idx) {
                            setHoveredGalleryIndex(idx);
                          } else {
                            setSelectedLightboxIndex(idx);
                          }
                        }}
                        style={{
                          left: "50%",
                          top: isMobile ? "10px" : "20px",
                          transform: `translate3d(calc(-50% + ${finalX.toFixed(1)}px), ${finalY.toFixed(1)}px, 0) rotate(${finalRot.toFixed(2)}deg) scale(${finalScale.toFixed(3)})`,
                          zIndex: isHovered ? 60 : baseZ,
                          transformOrigin: "center 85%",
                          transition:
                            "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease, border-color 300ms ease",
                        }}
                        className={`absolute w-[34vw] max-w-[136px] min-w-[116px] sm:w-[205px] sm:max-w-none md:w-[225px] lg:w-[245px] aspect-[9/14] rounded-[22px] sm:rounded-[38px] overflow-hidden cursor-pointer shadow-[0_18px_40px_rgba(0,0,0,0.75)] group ${
                          isHovered
                            ? "ring-2 ring-[#FFE8B8] shadow-[0_30px_65px_rgba(0,0,0,0.92),0_0_35px_rgba(212,175,133,0.45)]"
                            : "border border-white/10"
                        }`}
                      >
                        <img
                          src={img.src}
                          alt={img.title}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none select-none"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Active Caption & Dot Nav Below Fan */}
                {(() => {
                  const centerIndex = Math.floor(galleryImages.length / 2);
                  const activeIndex = hoveredGalleryIndex !== null ? hoveredGalleryIndex : centerIndex;
                  const activeItem = galleryImages[activeIndex];
                  return (
                    <div className="relative z-10 pt-2 px-6 text-center space-y-3">
                      <div className="min-h-[52px] flex flex-col items-center justify-center transition-all duration-300">
                        <h4 className="text-base sm:text-lg font-bold font-aref text-[#FFF2D2]">
                          {activeItem?.title}
                        </h4>
                        <p className="text-xs text-[#8EA3BF] mt-0.5">
                          {activeItem?.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => activeItem && setSelectedLightboxIndex(activeIndex)}
                          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#D4AF85] hover:text-[#FFE8B8] transition cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>عرض الصورة بالحجم الكامل</span>
                        </button>
                      </div>

                      {/* Dot Indicators */}
                      <div className="flex items-center justify-center gap-2">
                        {galleryImages.map((img, i) => {
                          const isActive = activeIndex === i;
                          return (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => {
                                setHoveredGalleryIndex(i);
                              }}
                              onMouseEnter={() => setHoveredGalleryIndex(i)}
                              className={`transition-all duration-300 rounded-full cursor-pointer ${
                                isActive
                                  ? "w-8 h-2 bg-gradient-to-r from-[#D4AF85] to-[#FFE8B8] shadow-[0_0_10px_rgba(212,175,133,0.5)]"
                                  : "w-2 h-2 bg-white/20 hover:bg-white/40"
                              }`}
                              title={img.title}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Step 4: Client Info & Submit */}
            <div className="max-w-4xl mx-auto">
              <div data-glass-card="true" className="glass-card bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[32px] p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.45)] space-y-6">
                <div className="border-b border-white/15 pb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black font-sans flex items-center">
                      <span className="text-[#FFE8B8] font-mono font-black ml-2.5">4.</span>
                      <span className="bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent font-black inline-block pe-2 ps-1 py-0.5 leading-normal">
                        بيانات صاحب الحجز واعتماد الطلب
                      </span>
                    </h2>
                    <p className="text-xs text-[#8EA3BF] mt-1">
                      الخطوة النهائية: التحويل عبر رمز QR أو رقم الحساب وإرفاق لقطة شاشة لإثبات التحويل
                    </p>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                    الإجمالي: {totalPrice} {activeHall.currency || "ر.ع"}
                  </span>
                </div>

                <form onSubmit={handleBookingSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                        الاسم الثلاثي أو الرباعي *
                      </label>
                      <input
                        id="booking-field-fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                        }}
                        placeholder="أدخل اسم صاحب الحجز"
                        className={`w-full px-4 py-3 rounded-xl bg-white/[0.08] border text-white text-xs focus:outline-none transition ${
                          fieldErrors.fullName
                            ? "border-amber-400/90 bg-amber-500/[0.08] shadow-[0_0_15px_rgba(251,191,36,0.18)] focus:border-amber-300"
                            : "border-white/25 focus:border-[#FFE8B8]"
                        }`}
                      />
                      {fieldErrors.fullName && (
                        <p className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{fieldErrors.fullName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                        الرقم المدني / الهوية الوطنية *
                      </label>
                      <input
                        id="booking-field-nationalId"
                        type="text"
                        value={nationalId}
                        onChange={(e) => {
                          setNationalId(e.target.value);
                          if (fieldErrors.nationalId) setFieldErrors((prev) => ({ ...prev, nationalId: undefined }));
                        }}
                        placeholder="أدخل الرقم المدني"
                        dir="ltr"
                        className={`w-full px-4 py-3 rounded-xl bg-white/[0.08] border text-white text-xs focus:outline-none transition ${
                          fieldErrors.nationalId
                            ? "border-amber-400/90 bg-amber-500/[0.08] shadow-[0_0_15px_rgba(251,191,36,0.18)] focus:border-amber-300"
                            : "border-white/25 focus:border-[#FFE8B8]"
                        }`}
                      />
                      {fieldErrors.nationalId && (
                        <p className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{fieldErrors.nationalId}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                        البريد الإلكتروني (لاستلام السند والتأكيد) *
                      </label>
                      <input
                        id="booking-field-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="name@example.com"
                        dir="ltr"
                        className={`w-full px-4 py-3 rounded-xl bg-white/[0.08] border text-white text-xs focus:outline-none transition ${
                          fieldErrors.email
                            ? "border-amber-400/90 bg-amber-500/[0.08] shadow-[0_0_15px_rgba(251,191,36,0.18)] focus:border-amber-300"
                            : "border-white/25 focus:border-[#FFE8B8]"
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{fieldErrors.email}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                        رقم الهاتف للتواصل *
                      </label>
                      <input
                        id="booking-field-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="968XXXXXXXX"
                        dir="ltr"
                        className={`w-full px-4 py-3 rounded-xl bg-white/[0.08] border text-white text-xs focus:outline-none transition ${
                          fieldErrors.phone
                            ? "border-amber-400/90 bg-amber-500/[0.08] shadow-[0_0_15px_rgba(251,191,36,0.18)] focus:border-amber-300"
                            : "border-white/25 focus:border-[#FFE8B8]"
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{fieldErrors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                        رقم هاتف إضافي (اختياري)
                      </label>
                      <input
                        type="tel"
                        value={secondaryPhone}
                        onChange={(e) => setSecondaryPhone(e.target.value)}
                        placeholder="رقم للتواصل الإضافي"
                        dir="ltr"
                        className="w-full px-4 py-3 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#FFE8B8] transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#DCE6F2] mb-1.5">
                      {bookingType === "katbketab" ? "اسم الزوج" : "اسم المتوفى رحمه الله وملاحظات العزاء"}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        bookingType === "katbketab"
                          ? "أدخل اسم الزوج"
                          : "مثال: المرحوم بإذن الله فلان الفلاني..."
                      }
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#FFE8B8] transition"
                    />
                  </div>

                  {/* Summary Box */}
                  <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/20 text-xs text-[#DCE6F2] space-y-2">
                    <div className="flex justify-between">
                      <span>المناسبة وتاريخها:</span>
                      <span className="font-bold text-[#FFF2D2]">
                        {bookingType === "katbketab" ? "عقد زواج" : "مجلس عزاء (3 أيام)"} • {selectedDateSummaryText}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{bookingType === "3aza" ? "توقيت العزاء:" : "الساعات المحجوزة:"}</span>
                      <span className="font-bold text-[#FFE8B8]">
                        {bookingType === "3aza"
                          ? "من الصباح حتى المغرب (3 أيام متتالية)"
                          : `من ${formatShortHour(startHour)} إلى ${formatShortHour(endHour)} (${dailyDurationText})`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>فترة التجهيز المخصصة (Buffer):</span>
                      <span className="font-bold text-[#FFE8B8]">
                        {activeHall.bufferHours ?? 1} ساعة بعد الحجز
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-white/10 pt-2">
                      <span className="font-bold">المبلغ المطلوب سداده:</span>
                      <span className="font-black text-emerald-400 text-sm font-mono">
                        {totalPrice} {activeHall.currency || "ر.ع"}
                      </span>
                    </div>
                  </div>

                  {/* Payment Proof / QR Code & Manual Bank Transfer Section */}
                  <div id="booking-field-receipt" className="p-4 sm:p-5 rounded-2xl bg-white/[0.05] border border-white/20 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2">
                        <QrCode className="w-5 h-5 text-[#FFE8B8]" />
                        <span className="text-xs sm:text-sm font-bold text-white">سداد رسوم الحجز عبر بنك مسقط (مسح ودفع QR أو تحويل بنكي) وإثبات التحويل</span>
                      </div>
                      <span className="text-[11px] text-[#8EA3BF]">
                        المبلغ المطلوب تحويله: <strong className="text-emerald-400 font-mono text-sm">{totalPrice} {activeHall.currency || "ر.ع"}</strong>
                      </span>
                    </div>

                    <div className="space-y-4 pt-1">
                      {/* Enhanced Bank Muscat QR + Download + Manual Transfer Card */}
                      <BankMuscatPaymentCard
                        variant="section"
                        amountLabel={`${totalPrice} ${activeHall.currency || "ر.ع"}`}
                        onZoomQr={(src) => setSelectedLightboxImage(src)}
                        extraContent={
                          <div className="space-y-2 text-xs text-[#DCE6F2]">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF85]/15 border border-[#D4AF85]/40 text-[#FFE8B8] font-bold text-[11px]">
                              <QrCode className="w-3.5 h-3.5" />
                              <span>خطوات إتمام الحجز</span>
                            </div>
                            <ol className="space-y-1.5 list-decimal list-inside text-[#DCE6F2] leading-relaxed">
                              <li>
                                حوّل مبلغ{" "}
                                <strong className="text-emerald-400 font-mono">{totalPrice} {activeHall.currency || "ر.ع"}</strong>{" "}
                                عبر مسح/تحميل رمز <strong className="text-[#FFE8B8]">QR</strong> أو التحويل البنكي اليدوي باستخدام البيانات أعلاه.
                              </li>
                              <li>
                                التقط <strong className="text-white">لقطة شاشة (Screenshot)</strong> لإيصال أو إشعار التحويل البنكي.
                              </li>
                              <li>
                                أرفق صورة الإيصال بالأسفل وأرسل الطلب — سيتم <strong className="text-amber-300">حجز الموعد مؤقتاً (قيد المراجعة)</strong> وإشعار إدارة الجامع للاعتماد.
                              </li>
                            </ol>
                          </div>
                        }
                      />

                      {/* Upload Box */}
                      <div>
                        <label className="block text-xs font-bold text-[#FFE8B8] mb-1.5">
                          إرفاق لقطة شاشة لإثبات التحويل *
                        </label>
                        {receiptPreviewUrl ? (
                          <div className="relative rounded-2xl border border-amber-400/40 bg-black/40 p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
                            <div className="flex items-center gap-3">
                              <img
                                src={receiptPreviewUrl}
                                alt="معاينة إيصال التحويل"
                                className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl border border-white/20 cursor-pointer hover:opacity-80 transition"
                                onClick={() => setSelectedLightboxImage(receiptPreviewUrl)}
                              />
                              <div className="text-right">
                                <span className="text-xs font-bold text-white block">تم اختيار إثبات التحويل</span>
                                <span className="text-[11px] text-[#8EA3BF] block mt-0.5 font-mono">
                                  {receiptFile?.name || "receipt.jpg"}
                                </span>
                                <span className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1 font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>جاهز للإرسال مع الطلب للاعتماد</span>
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer border border-white/20">
                                تغيير الصورة
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={handleReceiptFileChange}
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={clearReceiptSelection}
                                className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 transition cursor-pointer"
                                title="إزالة الإيصال"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/25 hover:border-[#D4AF85] rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] transition cursor-pointer group text-center">
                            <div className="w-12 h-12 rounded-full bg-white/10 group-hover:bg-[#D4AF85]/20 flex items-center justify-center text-[#FFE8B8] mb-2.5 transition">
                              <Upload className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-[#FFE8B8] transition">
                              انقر هنا لإرفاق لقطة شاشة إثبات التحويل
                            </span>
                            <span className="text-[10px] text-[#8EA3BF] mt-1">
                              صيغ الصور المدعومة: JPG, PNG, WebP (الحد الأقصى: 10 ميجابايت)
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleReceiptFileChange}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Inline Error Alert if any error */}
                  {errorMessage && (
                    <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3 animate-in fade-in duration-200 shadow-lg">
                      <div className="flex items-center gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span className="font-medium">{errorMessage}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setErrorMessage(null)}
                        className="text-rose-300 hover:text-white transition p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || isUploadingReceipt}
                    onMouseMove={handleButtonMouseMove}
                    className="relative group overflow-hidden w-full py-4 rounded-full bg-gradient-to-r from-[#D4AF85]/90 via-[#FFE8B8]/95 to-[#C59B63]/90 text-[#0A1628] text-sm sm:text-base font-black border border-white shadow-lg hover:scale-[1.01] active:scale-95 transition-all duration-300 cursor-pointer disabled:opacity-50"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {isSubmitting || isUploadingReceipt ? (
                        <span>{isUploadingReceipt ? "جاري رفع إيصال السداد..." : "جاري تسجيل الحجز..."}</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-[#0A1628]" />
                          <span>إرسال طلب الحجز وإيصال السداد للاعتماد</span>
                        </>
                      )}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Gallery Lightbox Modal with Horizontal Scroll, Swipe, Arrows & Thumbnails */}
      {selectedLightboxIndex !== null && (
        <LightboxModal
          images={galleryImages}
          initialIndex={selectedLightboxIndex}
          onClose={() => setSelectedLightboxIndex(null)}
        />
      )}

      {/* Single-Image Lightbox Modal (Receipts / QR) */}
      {selectedLightboxImage && (
        <div
          onClick={() => setSelectedLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200"
        >
          <button
            onClick={() => setSelectedLightboxImage(null)}
            className="absolute top-4 left-4 p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition cursor-pointer z-10"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={selectedLightboxImage}
            alt="صورة مكبرة"
            onClick={(e) => e.stopPropagation()}
            className={`max-w-full max-h-[82vh] rounded-2xl object-contain border border-white/20 shadow-2xl ${
              selectedLightboxImage === BANK_MUSCAT_DETAILS.qrImageSrc ||
              selectedLightboxImage === "/payment-qr.jpg"
                ? "bg-white p-3"
                : ""
            }`}
          />
        </div>
      )}
    </div>
  );
}

function LightboxModal({
  images,
  initialIndex,
  onClose,
}: {
  images: { id: string; src: string; desktopSrc?: string; title: string; subtitle: string }[];
  initialIndex: number;
  onClose: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  const scrollToIndex = (index: number, behavior: ScrollBehavior = "smooth") => {
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    setActiveIndex(clamped);
    const container = scrollRef.current;
    if (!container) return;
    const child = container.children[clamped] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior, inline: "center", block: "nearest" });
    }
  };

  useLayoutEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Position synchronously before first paint so it opens directly on the chosen image
    scrollToIndex(initialIndex, "instant" as ScrollBehavior);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") scrollToIndex(activeIndex + 1);
      else if (e.key === "ArrowRight") scrollToIndex(activeIndex - 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const center = containerRect.left + containerRect.width / 2;
    let closestIdx = activeIndex;
    let closestDist = Infinity;
    Array.from(container.children).forEach((child, idx) => {
      const rect = (child as HTMLElement).getBoundingClientRect();
      const childCenter = rect.left + rect.width / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  const current = images[activeIndex] || images[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-between py-4 sm:py-6 px-2 sm:px-6 animate-in fade-in duration-200"
    >
      {/* Top Bar: Counter + Title + Close */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl flex items-center justify-between gap-4 px-2 z-20"
      >
        <div className="text-right min-w-0">
          <p className="text-sm sm:text-base font-bold text-[#FFF2D2] truncate">{current.title}</p>
          <p className="text-[11px] sm:text-xs text-[#8EA3BF] truncate">{current.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono text-[#D4AF85] bg-white/10 px-2.5 py-1 rounded-full border border-white/15">
            {activeIndex + 1} / {images.length}
          </span>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Image Track + Side Arrows */}
      <div className="relative w-full max-w-6xl flex-1 min-h-0 flex items-center justify-center my-2">
        {/* Previous (Right in RTL) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            scrollToIndex(activeIndex - 1);
          }}
          disabled={activeIndex === 0}
          aria-label="الصورة السابقة"
          className="hidden sm:flex absolute right-2 lg:right-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-[#122849] text-white border border-white/20 hover:border-[#D4AF85] transition disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronRight className="w-6 h-6 text-[#D4AF85]" />
        </button>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar items-center"
          style={{ scrollbarWidth: "none" }}
        >
          {images.map((img) => (
            <div
              key={img.id}
              className="w-full h-full shrink-0 snap-center flex items-center justify-center px-2 sm:px-14"
            >
              {img.desktopSrc ? (
                <picture className="flex items-center justify-center max-w-full max-h-full">
                  <source media="(max-width: 768px) and (orientation: portrait)" srcSet={img.src} />
                  <img
                    src={img.desktopSrc}
                    alt={img.title}
                    className="max-w-full max-h-[68vh] sm:max-h-[72vh] rounded-2xl object-contain border border-white/20 shadow-2xl select-none"
                  />
                </picture>
              ) : (
                <img
                  src={img.src}
                  alt={img.title}
                  className="max-w-full max-h-[68vh] sm:max-h-[72vh] rounded-2xl object-contain border border-white/20 shadow-2xl select-none"
                />
              )}
            </div>
          ))}
        </div>

        {/* Next (Left in RTL) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            scrollToIndex(activeIndex + 1);
          }}
          disabled={activeIndex === images.length - 1}
          aria-label="الصورة التالية"
          className="hidden sm:flex absolute left-2 lg:left-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-[#122849] text-white border border-white/20 hover:border-[#D4AF85] transition disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-[#D4AF85]" />
        </button>
      </div>

      {/* Bottom Scrollable Thumbnail Strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl flex items-center justify-start sm:justify-center gap-2 overflow-x-auto px-2 py-1 z-20"
        style={{ scrollbarWidth: "none" }}
      >
        {images.map((img, idx) => (
          <button
            key={img.id}
            onClick={() => scrollToIndex(idx)}
            className={`relative shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
              idx === activeIndex
                ? "border-[#D4AF85] scale-105 shadow-[0_0_12px_rgba(212,175,133,0.6)]"
                : "border-white/15 opacity-55 hover:opacity-90"
            }`}
          >
            <img src={img.src} alt={img.title} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
