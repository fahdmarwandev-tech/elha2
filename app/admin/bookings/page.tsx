"use client";

import React, { useState, useEffect, useMemo } from "react";
import AdminHeader from "@/components/AdminHeader";
import {
  Calendar as CalendarIcon,
  Search,
  Filter,
  PlusCircle,
  Eye,
  CheckCircle2,
  Clock,
  User,
  Phone,
  Mail,
  FileText,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Download,
  Trash2,
  X,
  AlertCircle,
  MessageCircle,
  Maximize2,
  Check,
  Building2,
  ArrowUpDown,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  HeartHandshake,
  Ribbon,
  Settings,
  Ban,
  DollarSign,
  Layers,
  Printer,
  Image as ImageIcon,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getAllBookingsAdmin,
  getHallAvailability,
  updateBookingStatus,
  adminUpdateBooking,
  deleteBooking,
  getHalls,
  updateHall,
  getBlackouts,
  createBlackout,
  deleteBlackout,
  isAdminUser,
  BookingResponse,
  HallResponse,
  BlackoutResponse,
  HourlyAvailabilityResponse,
  DayAvailabilityResponse,
} from "@/lib/api";

function formatHourShortAr(hour: number): string {
  if (hour === 0 || hour === 24) return "12:00 ص";
  if (hour === 12) return "12:00 ظ";
  const h12 = hour > 12 ? hour - 12 : hour;
  const suffix = hour >= 12 ? "م" : "ص";
  return `${String(h12).padStart(2, "0")}:00 ${suffix}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function isAzaType(bt?: string): boolean {
  if (!bt) return false;
  const norm = bt.trim().toLowerCase();
  return norm === "3aza" || norm === "aza" || norm.includes("عزاء");
}

function getBookingReservedDates(b: BookingResponse): string[] {
  if (b.reservedDates && b.reservedDates.length > 0) {
    return b.reservedDates;
  }
  if (!b.eventDate) return [];
  const isAza = isAzaType(b.bookingType);
  const endIso =
    b.endDate && b.endDate > b.eventDate
      ? b.endDate
      : isAza
      ? addDaysIso(b.eventDate, 2)
      : b.eventDate;
  const list: string[] = [];
  for (let d = b.eventDate; d <= endIso; d = addDaysIso(d, 1)) {
    list.push(d);
    if (list.length >= 10) break;
  }
  return list;
}

export default function AdminBookingsPage() {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (!isAdminUser()) {
      router.replace("/login");
    } else {
      setIsAuthorized(true);
    }
  }, [router]);

  // Navigation sub-tabs: Bookings vs Hall Settings vs Blackouts
  const [adminSection, setAdminSection] = useState<"BOOKINGS" | "HALL_SETTINGS" | "BLACKOUTS">("BOOKINGS");

  // Live Bookings state
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Month navigation (defaults to today)
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1); // 1-12
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate() || 8);
  const [monthAvailability, setMonthAvailability] = useState<HourlyAvailabilityResponse | null>(null);

  // Filters (default: upcoming reservations that have not happened yet)
  const [activeTab, setActiveTab] = useState<"UPCOMING" | "ALL" | "PAST">("UPCOMING");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "katbketab" | "3aza">("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "PENDING_APPROVAL" | "CONFIRMED" | "REJECTED" | "COMPLETED" | "CANCELLED">("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Selected Booking details modal, Edit modal & Reject reason modal
  const [selectedBookingModal, setSelectedBookingModal] = useState<BookingResponse | null>(null);
  const [selectedLightboxImage, setSelectedLightboxImage] = useState<string | null>(null);
  const [rejectTargetBooking, setRejectTargetBooking] = useState<BookingResponse | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [editTargetBooking, setEditTargetBooking] = useState<BookingResponse | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: "",
    nationalId: "",
    phone: "",
    secondaryPhone: "",
    email: "",
    bookingType: "katbketab",
    eventDate: "",
    endDate: "",
    startHour: 18,
    endHour: 22,
    totalAmount: 100,
    status: "PENDING_APPROVAL",
    rejectionReason: "",
    notes: "",
  });

  // Hall Settings state
  const [hall, setHall] = useState<HallResponse | null>(null);
  const [loadingHall, setLoadingHall] = useState(false);
  const [savingHall, setSavingHall] = useState(false);
  const [hallForm, setHallForm] = useState({
    name: "قاعة المجلس العام",
    capacity: 700,
    hourlyRate: 20,
    bufferHours: 1,
    openHour: 0,
    closeHour: 24,
    description: "قاعة المجلس العام مجهزة بالكامل للمناسبات ومجالس العزاء",
  });

  // Blackouts state
  const [blackouts, setBlackouts] = useState<BlackoutResponse[]>([]);
  const [loadingBlackouts, setLoadingBlackouts] = useState(false);
  const [newBlackoutForm, setNewBlackoutForm] = useState({
    blackoutDate: new Date().toISOString().split("T")[0],
    startHour: 8,
    endHour: 24,
    reason: "أعمال صيانة دورية ونظافة",
  });
  const [creatingBlackout, setCreatingBlackout] = useState(false);

  // Fetch all live bookings (table filters are applied client-side so calendar & KPIs stay accurate)
  const loadBookings = async () => {
    try {
      setLoadingBookings(true);
      const data = await getAllBookingsAdmin();
      setBookings(data || []);
    } catch (err: unknown) {
      console.warn("Could not load admin bookings:", err);
    } finally {
      setLoadingBookings(false);
    }
  };

  // Fetch hall data
  const loadHall = async () => {
    try {
      setLoadingHall(true);
      const halls = await getHalls();
      if (halls && halls.length > 0) {
        const primary = halls[0];
        setHall(primary);
        setHallForm({
          name: primary.name || "قاعة المجلس العام",
          capacity: primary.capacity || 700,
          hourlyRate: primary.hourlyRate || 20,
          bufferHours: primary.bufferHours !== undefined ? primary.bufferHours : 1,
          openHour: primary.openHour !== undefined ? primary.openHour : 0,
          closeHour: primary.closeHour !== undefined ? primary.closeHour : 24,
          description: primary.description || "",
        });
      }
    } catch (err) {
      console.warn("Could not load hall:", err);
    } finally {
      setLoadingHall(false);
    }
  };

  // Fetch blackouts
  const loadBlackouts = async () => {
    try {
      setLoadingBlackouts(true);
      const data = await getBlackouts();
      setBlackouts(data || []);
    } catch (err) {
      console.warn("Could not load blackouts:", err);
    } finally {
      setLoadingBlackouts(false);
    }
  };

  // Fetch monthly availability from backend API (/api/v1/bookings/availability)
  const loadAvailability = async (hallId = hall?.id || 1, year = currentYear, month = currentMonth) => {
    try {
      const avail = await getHallAvailability(hallId, year, month);
      setMonthAvailability(avail);
    } catch (err) {
      console.warn("Could not load admin hall availability:", err);
    }
  };

  useEffect(() => {
    loadBookings();
    loadHall();
    loadBlackouts();
  }, []);

  useEffect(() => {
    loadAvailability(hall?.id || 1, currentYear, currentMonth);
  }, [hall?.id, currentYear, currentMonth, bookings.length]);

  // Handle status update
  const handleStatusChange = async (id: number, newStatus: string, rejectionReason?: string) => {
    try {
      setUpdatingStatusId(id);
      const updated = await updateBookingStatus(id, newStatus, rejectionReason);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      if (selectedBookingModal?.id === id) {
        setSelectedBookingModal(updated);
      }
      loadAvailability(hall?.id || 1, currentYear, currentMonth);
      const statusLabels: Record<string, string> = {
        CONFIRMED: "تم تأكيد واعتماد الحجز وإرسال بريد التأكيد للعميل",
        REJECTED: "تم رفض الطلب وإتاحة الموعد مجدداً وإرسال بريد إشعار للعميل",
        COMPLETED: "تم تعيين الحجز كمكتمل",
        CANCELLED: "تم إلغاء الحجز وإتاحة الموعد مجدداً",
      };
      setStatusMessage({
        type: "success",
        text: statusLabels[newStatus] || `تم تحديث حالة الحجز إلى: ${newStatus}`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل تحديث حالة الحجز";
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetBooking) return;
    const targetId = rejectTargetBooking.id;
    const reason = rejectionReasonInput.trim() || undefined;
    setRejectTargetBooking(null);
    setRejectionReasonInput("");
    await handleStatusChange(targetId, "REJECTED", reason);
  };

  const openEditModal = (b: BookingResponse) => {
    setEditTargetBooking(b);
    setEditForm({
      fullName: b.fullName || "",
      nationalId: b.nationalId || "",
      phone: b.phone || "",
      secondaryPhone: b.secondaryPhone || "",
      email: b.email || "",
      bookingType: isAzaType(b.bookingType) ? "3aza" : "katbketab",
      eventDate: b.eventDate || "",
      endDate: b.endDate || b.eventDate || "",
      startHour: b.startHour ?? (isAzaType(b.bookingType) ? 8 : 18),
      endHour: b.endHour ?? (isAzaType(b.bookingType) ? 18 : 22),
      totalAmount: b.totalAmount ?? 100,
      status: b.status || "PENDING_APPROVAL",
      rejectionReason: "",
      notes: b.notes || "",
    });
  };

  const handleSaveEditBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTargetBooking) return;
    if (editForm.endDate && editForm.eventDate && editForm.endDate < editForm.eventDate) {
      setStatusMessage({ type: "error", text: "تاريخ النهاية يجب أن يكون بعد أو مساوياً لتاريخ البداية." });
      return;
    }
    if (Number(editForm.endHour) <= Number(editForm.startHour)) {
      setStatusMessage({ type: "error", text: "ساعة الانتهاء يجب أن تكون بعد ساعة البدء." });
      return;
    }
    try {
      setSavingEdit(true);
      const updated = await adminUpdateBooking(editTargetBooking.id, {
        fullName: editForm.fullName.trim(),
        nationalId: editForm.nationalId.trim(),
        phone: editForm.phone.trim(),
        secondaryPhone: editForm.secondaryPhone.trim(),
        email: editForm.email.trim(),
        bookingType: editForm.bookingType,
        eventDate: editForm.eventDate,
        endDate: editForm.endDate || editForm.eventDate,
        startHour: Number(editForm.startHour),
        endHour: Number(editForm.endHour),
        totalAmount: Number(editForm.totalAmount),
        status: editForm.status,
        rejectionReason: editForm.status === "REJECTED" && editForm.rejectionReason.trim()
          ? editForm.rejectionReason.trim()
          : undefined,
        notes: editForm.notes,
      });
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (selectedBookingModal?.id === updated.id) {
        setSelectedBookingModal(updated);
      }
      setEditTargetBooking(null);
      loadAvailability(hall?.id || 1, currentYear, currentMonth);
      setStatusMessage({ type: "success", text: `تم تحديث بيانات الحجز (${updated.code}) بنجاح.` });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل تحديث بيانات الحجز";
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setSavingEdit(false);
    }
  };

  // Handle delete booking
  const handleDeleteBooking = async (id: number) => {
    if (!confirm("هل أنت متأكد من رغبتك في حذف هذا الحجز نهائياً من قاعدة البيانات؟")) return;
    try {
      await deleteBooking(id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
      if (selectedBookingModal?.id === id) {
        setSelectedBookingModal(null);
      }
      loadAvailability(hall?.id || 1, currentYear, currentMonth);
      setStatusMessage({ type: "success", text: "تم حذف الحجز بنجاح." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل حذف الحجز";
      setStatusMessage({ type: "error", text: msg });
    }
  };

  // Handle save hall settings
  const handleSaveHall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hall) return;
    try {
      setSavingHall(true);
      const updated = await updateHall(hall.id, {
        name: hallForm.name,
        capacity: Number(hallForm.capacity),
        hourlyRate: Number(hallForm.hourlyRate),
        bufferHours: Number(hallForm.bufferHours),
        openHour: Number(hallForm.openHour),
        closeHour: Number(hallForm.closeHour),
        description: hallForm.description,
      });
      setHall(updated);
      setStatusMessage({ type: "success", text: "تم حفظ إعدادات القاعة وفترة التجهيز بنجاح!" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل حفظ إعدادات القاعة";
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setSavingHall(false);
    }
  };

  // Handle create blackout
  const handleCreateBlackout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hall) return;
    try {
      setCreatingBlackout(true);
      const created = await createBlackout({
        hallId: hall.id,
        blackoutDate: newBlackoutForm.blackoutDate,
        startHour: Number(newBlackoutForm.startHour),
        endHour: Number(newBlackoutForm.endHour),
        reason: newBlackoutForm.reason,
      });
      setBlackouts((prev) => [...prev, created]);
      setStatusMessage({ type: "success", text: "تم تسجيل فترة الإغلاق/الصيانة بنجاح!" });
      setNewBlackoutForm({
        blackoutDate: new Date().toISOString().split("T")[0],
        startHour: 8,
        endHour: 24,
        reason: "أعمال صيانة دورية ونظافة",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل إنشاء فترة الإغلاق";
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setCreatingBlackout(false);
    }
  };

  // Handle delete blackout
  const handleDeleteBlackout = async (id: number) => {
    if (!confirm("هل أنت متأكد من إلغاء فترة الإغلاق هذه؟")) return;
    try {
      await deleteBlackout(id);
      setBlackouts((prev) => prev.filter((b) => b.id !== id));
      setStatusMessage({ type: "success", text: "تم حذف فترة الإغلاق بنجاح." });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل حذف فترة الإغلاق";
      setStatusMessage({ type: "error", text: msg });
    }
  };

  // Calendar calculations
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth, 0).getDate();
  }, [currentYear, currentMonth]);

  const startDayOffset = useMemo(() => {
    return new Date(currentYear, currentMonth - 1, 1).getDay();
  }, [currentYear, currentMonth]);

  const monthNames = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];

  const currentMonthName = `${monthNames[currentMonth - 1]} ${currentYear}`;

  // Availability by dayNumber from /api/v1/bookings/availability
  const availabilityByDay = useMemo(() => {
    const map = new Map<number, DayAvailabilityResponse>();
    monthAvailability?.days?.forEach((d) => {
      map.set(d.dayNumber, d);
    });
    return map;
  }, [monthAvailability]);

  // Filtered Bookings for the current month by day (including all 3 consecutive days for 3aza + API availability summaries)
  const bookingsByDay = useMemo(() => {
    const map = new Map<number, BookingResponse[]>();
    const monthPrefix = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;

    bookings.forEach((b) => {
      if (!b.eventDate || b.status === "CANCELLED" || b.status === "REJECTED" || b.status === "EXPIRED") return;
      const dates = getBookingReservedDates(b);
      dates.forEach((iso) => {
        if (iso.startsWith(monthPrefix)) {
          const dd = parseInt(iso.split("-")[2], 10);
          if (!isNaN(dd)) {
            if (!map.has(dd)) map.set(dd, []);
            const arr = map.get(dd)!;
            if (!arr.some((item) => item.id === b.id && item.code === b.code)) {
              arr.push(b);
            }
          }
        }
      });
    });

    // Also merge any reservations reported by the availability API (/api/v1/bookings/availability)
    monthAvailability?.days?.forEach((dayAvail) => {
      const dd = dayAvail.dayNumber;
      (dayAvail.reservations || []).forEach((r) => {
        if (!map.has(dd)) map.set(dd, []);
        const arr = map.get(dd)!;
        const alreadyInDay = arr.some(
          (item) =>
            (r.code && item.code === r.code) ||
            (r.bookingId && item.id === r.bookingId) ||
            (item.eventDate === r.eventDate && item.startHour === r.startHour && item.endHour === r.endHour)
        );
        if (!alreadyInDay) {
          const isAza = isAzaType(r.bookingType);
          const duration = Math.max(1, r.endHour - r.startHour);
          const daysCnt = isAza ? 3 : r.daysCount || 1;
          arr.push({
            id: r.bookingId || Math.floor(Math.random() * 100000),
            code: r.code || "DAR-AVAIL",
            hallId: monthAvailability.hallId || 1,
            hallName: monthAvailability.hallName || "قاعة المجلس العام",
            fullName: r.fullName || "حجز مسجل",
            nationalId: "-",
            phone: "-",
            email: "-",
            bookingType: isAza ? "3aza" : "katbketab",
            eventLabel: r.eventLabel || (isAza ? "عزاء (3 أيام)" : "عقد زواج"),
            eventDate: r.eventDate,
            endDate: r.endDate,
            reservedDates: r.reservedDates,
            daysCount: daysCnt,
            startHour: r.startHour,
            endHour: r.endHour,
            durationHours: duration,
            formattedTimeRange: r.formattedTimeRange,
            appliedBufferHours: monthAvailability.bufferHours || 1,
            hourlyRate: hall?.hourlyRate || 20,
            totalAmount: 100,
            currency: hall?.currency || "ر.ع",
            status: r.status || "CONFIRMED",
            createdAt: new Date().toISOString(),
          });
        }
      });
    });

    return map;
  }, [bookings, monthAvailability, currentYear, currentMonth, hall?.hourlyRate, hall?.currency]);

  const selectedDayBookings = useMemo(() => {
    return bookingsByDay.get(selectedDay) || [];
  }, [bookingsByDay, selectedDay]);

  const selectedDayAvailability = useMemo(() => {
    return availabilityByDay.get(selectedDay) || null;
  }, [availabilityByDay, selectedDay]);

  // All ISO dates belonging to any multi-day (3aza) reservation on the currently selected day
  const highlightedMultiDayIsos = useMemo(() => {
    const set = new Set<string>();
    selectedDayBookings.forEach((b) => {
      getBookingReservedDates(b).forEach((iso) => set.add(iso));
    });
    return set;
  }, [selectedDayBookings]);

  // Table Filtered Bookings (sorted by newest request first)
  const { todayStr, currentHourNow } = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return { todayStr: `${y}-${m}-${d}`, currentHourNow: now.getHours() };
  }, []);

  const isBookingUpcoming = (b: BookingResponse): boolean => {
    if (b.status === "COMPLETED") return false;
    const effectiveEndDate =
      b.endDate && b.endDate >= b.eventDate ? b.endDate : b.eventDate;
    if (!effectiveEndDate) return true;
    if (effectiveEndDate > todayStr) return true;
    if (effectiveEndDate < todayStr) return false;
    // Same day: upcoming if the reservation hasn't ended yet
    return (b.endHour ?? 24) > currentHourNow;
  };

  const filteredBookings = useMemo(() => {
    const matched = bookings.filter((b) => {
      const upcoming = isBookingUpcoming(b);
      // Tab filter
      if (activeTab === "UPCOMING" && !upcoming) return false;
      if (activeTab === "PAST" && upcoming) return false;

      // Type filter
      if (filterType !== "ALL" && b.bookingType !== filterType) return false;

      // Status filter
      if (filterStatus !== "ALL" && b.status !== filterStatus) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (b.fullName || "").toLowerCase().includes(q);
        const matchesCode = (b.code || "").toLowerCase().includes(q);
        const matchesPhone = (b.phone || "").includes(q);
        const matchesId = (b.nationalId || "").includes(q);
        const matchesNotes = (b.notes || "").toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesPhone && !matchesId && !matchesNotes) return false;
      }

      return true;
    });

    // Sort by newest request first (createdAt DESC, then id DESC)
    return matched.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [bookings, activeTab, filterType, filterStatus, searchQuery, todayStr, currentHourNow]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedBookings = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * pageSize;
    return filteredBookings.slice(startIdx, startIdx + pageSize);
  }, [filteredBookings, safeCurrentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, filterType, filterStatus, searchQuery, pageSize]);

  // Statistics KPIs
  const stats = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.status === "CONFIRMED").length;
    const pending = bookings.filter((b) => b.status === "PENDING_APPROVAL").length;
    const rejected = bookings.filter((b) => b.status === "REJECTED").length;
    const completed = bookings.filter((b) => b.status === "COMPLETED").length;
    const katbCount = bookings.filter((b) => b.bookingType === "katbketab").length;
    const azaCount = bookings.filter((b) => b.bookingType === "3aza").length;
    return { total, confirmed, pending, rejected, completed, katbCount, azaCount };
  }, [bookings]);

  // Status badge helper
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING_APPROVAL":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/25 text-amber-200 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>قيد المراجعة (معلق)</span>
          </span>
        );
      case "CONFIRMED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>مؤكد</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
            <Ban className="w-3.5 h-3.5" />
            <span>مرفوض</span>
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-500/15 text-slate-300 border border-slate-500/30">
            <Clock className="w-3.5 h-3.5" />
            <span>منتهي ومكتمل</span>
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
            <X className="w-3.5 h-3.5" />
            <span>ملغى</span>
          </span>
        );
      case "EXPIRED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-600/20 text-slate-300 border border-slate-500/35">
            <Clock className="w-3.5 h-3.5" />
            <span>منتهي الصلاحية</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-white/70 border border-white/20">
            <span>{status}</span>
          </span>
        );
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#040812] flex items-center justify-center text-[#FAF7F0]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#D4AF85] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-[#8EA3BF]">جاري التحقق من صلاحيات الإدارة...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#040812] text-[#FAF7F0] flex flex-col font-sans text-right selection:bg-[#D4AF85] selection:text-[#0B1220] overflow-x-hidden">
      {/* Background mesh */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-1/4 w-[650px] h-[650px] bg-[#122849]/25 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 left-1/4 w-[550px] h-[550px] bg-[#C59B63]/10 rounded-full blur-[160px]" />
      </div>

      <AdminHeader />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 w-full flex-1 space-y-8">
        {/* Breadcrumb Back to Admin Hub */}
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#8EA3BF] hover:text-[#FFE8B8] bg-[#0A1628]/80 border border-[#1E3A63] hover:border-[#D4AF85]/60 px-3.5 py-1.5 rounded-full transition"
          >
            <span>← العودة إلى لوحة تحكم الإدارة</span>
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#D4AF85]/20 text-[#FFE8B8] border border-[#D4AF85]/40 flex items-center gap-1.5 shadow-inner">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FFE8B8]" />
                <span>لوحة تحكم إدارة جامع الحق والمجلس العام</span>
              </span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-sans bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] inline-block pe-3 ps-1 py-1 leading-normal">
                إدارة الحجوزات، إعدادات القاعة، وفترات الإغلاق
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#DCE6F2] mt-1.5">
              إدارة الحجوزات المباشرة وتعديل فترات الاستراحة والتجهيز (Buffer Time) وضبط الإغلاقات الدورية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => { loadBookings(); loadHall(); loadBlackouts(); }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-[#FFF2D2] text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#FFE8B8]" />
              <span>تحديث البيانات</span>
            </button>
            <Link
              href="/admin/videos"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-[#FFF2D2] text-xs font-bold transition"
            >
              <span>إدارة الفيديوهات</span>
            </Link>
          </div>
        </div>

        {/* Status Alerts */}
        {statusMessage && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between text-xs sm:text-sm font-semibold transition ${
              statusMessage.type === "success"
                ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-200"
                : "bg-red-950/40 border-red-500/50 text-red-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {statusMessage.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button onClick={() => setStatusMessage(null)} className="text-white/60 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Sub-Tabs Navigation */}
        <div className="flex items-center gap-3 border-b border-white/15 pb-4 overflow-x-auto">
          <button
            onClick={() => setAdminSection("BOOKINGS")}
            className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer ${
              adminSection === "BOOKINGS"
                ? "bg-gradient-to-r from-[#D4AF85]/40 via-white/20 to-[#1E447B]/60 border border-[#FFF0C8] text-[#FFF9E6] shadow-lg"
                : "bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/70"
            }`}
          >
            <CalendarCheck className="w-4 h-4 text-[#FFE8B8]" />
            <span>جدول الحجوزات والتقويم</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/10 font-mono">
              {bookings.length}
            </span>
          </button>

          <button
            onClick={() => setAdminSection("HALL_SETTINGS")}
            className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer ${
              adminSection === "HALL_SETTINGS"
                ? "bg-gradient-to-r from-[#D4AF85]/40 via-white/20 to-[#1E447B]/60 border border-[#FFF0C8] text-[#FFF9E6] shadow-lg"
                : "bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/70"
            }`}
          >
            <Settings className="w-4 h-4 text-[#FFE8B8]" />
            <span>إعدادات القاعة وتوقيت التجهيز (Buffer Time)</span>
          </button>

          <button
            onClick={() => setAdminSection("BLACKOUTS")}
            className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer ${
              adminSection === "BLACKOUTS"
                ? "bg-gradient-to-r from-[#D4AF85]/40 via-white/20 to-[#1E447B]/60 border border-[#FFF0C8] text-[#FFF9E6] shadow-lg"
                : "bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/70"
            }`}
          >
            <Ban className="w-4 h-4 text-red-400" />
            <span>فترات الإغلاق والصيانة (Blackout Slots)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/10 font-mono">
              {blackouts.length}
            </span>
          </button>
        </div>

        {/* SECTION 1: BOOKINGS MANAGEMENT */}
        {adminSection === "BOOKINGS" && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-slate-950/40 backdrop-blur-xl border border-white/15">
                <span className="text-[11px] font-semibold text-[#8EA3BF] block mb-1">إجمالي الحجوزات</span>
                <span className="text-2xl font-black text-[#FFF2D2] font-mono">{stats.total}</span>
              </div>
              <button
                type="button"
                onClick={() => setFilterStatus(filterStatus === "PENDING_APPROVAL" ? "ALL" : "PENDING_APPROVAL")}
                className={`p-4 rounded-2xl text-right backdrop-blur-xl border transition cursor-pointer ${
                  stats.pending > 0
                    ? "bg-amber-500/20 border-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                    : "bg-amber-950/20 border-amber-500/25"
                }`}
              >
                <span className="text-[11px] font-bold text-amber-200 block mb-1">بانتظار الاعتماد (معلق)</span>
                <span className="text-2xl font-black text-amber-300 font-mono">{stats.pending}</span>
              </button>
              <div className="p-4 rounded-2xl bg-emerald-950/30 backdrop-blur-xl border border-emerald-500/30">
                <span className="text-[11px] font-semibold text-emerald-300/90 block mb-1">مؤكدة</span>
                <span className="text-2xl font-black text-emerald-300 font-mono">{stats.confirmed}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/40 backdrop-blur-xl border border-white/15">
                <span className="text-[11px] font-semibold text-[#8EA3BF] block mb-1">المكتملة</span>
                <span className="text-2xl font-black text-[#DCE6F2] font-mono">{stats.completed}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#C59B63]/15 backdrop-blur-xl border border-[#D4AF85]/30">
                <span className="text-[11px] font-semibold text-[#FFE8B8] block mb-1">عقد زواج</span>
                <span className="text-2xl font-black text-[#FFE8B8] font-mono">{stats.katbCount}</span>
              </div>
              <div className="p-4 rounded-2xl bg-sky-950/25 backdrop-blur-xl border border-sky-500/25">
                <span className="text-[11px] font-semibold text-sky-300/80 block mb-1">عزاء</span>
                <span className="text-2xl font-black text-sky-300 font-mono">{stats.azaCount}</span>
              </div>
            </div>

            {/* Calendar + Selected Day details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Calendar */}
              <div className="lg:col-span-7 bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-white/15">
                  <h2 className="text-lg sm:text-xl font-black font-sans flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-[#FFE8B8]" />
                    <span className="bg-[linear-gradient(to_left,#D4AF85_0%,#FFF2D2_50%,#B88E58_100%)] bg-clip-text text-transparent">
                      تقويم الحجوزات الفعلي
                    </span>
                  </h2>

                  <div className="flex items-center gap-2 bg-white/[0.08] border border-white/20 rounded-xl px-2 py-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentMonth === 1) {
                          setCurrentMonth(12);
                          setCurrentYear((y) => y - 1);
                        } else {
                          setCurrentMonth((m) => m - 1);
                        }
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/20 text-[#FFE8B8] transition cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-[#FFF2D2] px-2 min-w-[110px] text-center">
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
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Day headers */}
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#FFE8B8] mb-3 py-2 bg-white/[0.06] rounded-xl">
                  <span>الأحد</span>
                  <span>الإثنين</span>
                  <span>الثلاثاء</span>
                  <span>الأربعاء</span>
                  <span>الخميس</span>
                  <span>الجمعة</span>
                  <span>السبت</span>
                </div>

                {/* Days grid */}
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: startDayOffset }).map((_, i) => (
                    <div key={`offset-${i}`} className="h-11 sm:h-12" />
                  ))}

                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const dayBookings = bookingsByDay.get(day) || [];
                    const hasPending = dayBookings.some((b) => b.status === "PENDING_APPROVAL");
                    const hasConfirmed = dayBookings.some((b) => b.status === "CONFIRMED" || b.status === "COMPLETED");
                    const isBooked = dayBookings.length > 0;
                    const isSelected = selectedDay === day;

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={`relative group overflow-hidden h-11 sm:h-12 rounded-xl text-xs sm:text-sm font-bold transition flex flex-col items-center justify-center cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-br from-[#D4AF85]/60 via-white/30 to-[#122849]/75 border-2 border-[#FFF0C8] text-[#FFF9E6] shadow-lg scale-105 z-10"
                            : hasPending
                            ? "bg-amber-400/[0.22] text-amber-100 border border-amber-400/70 hover:bg-amber-400/[0.32]"
                            : hasConfirmed || isBooked
                            ? "bg-emerald-500/[0.16] text-emerald-100 border border-emerald-400/45 hover:bg-emerald-500/[0.26]"
                            : "bg-white/[0.08] hover:bg-white/[0.2] text-white border border-white/20"
                        }`}
                      >
                        <span className="relative z-10 leading-none">{day}</span>
                        {!isSelected && hasPending && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse absolute bottom-1.5 shadow-[0_0_8px_rgba(251,191,36,0.95)]" />
                        )}
                        {!isSelected && !hasPending && (hasConfirmed || isBooked) && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute bottom-1.5 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Calendar Legend */}
                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-5 pt-4 border-t border-white/15 text-xs text-[#DCE6F2]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-gradient-to-r from-[#D4AF85] to-[#1E447B] border border-white" />
                    <span className="text-[#FFF2D2] font-semibold">المحدد ({selectedDay} {currentMonthName})</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-white/20 border border-white/40" />
                    <span>متاح</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-amber-400/40 border border-amber-300" />
                    <span className="text-amber-200 font-semibold">معلق (بانتظار الاعتماد)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-400/35 border border-emerald-400" />
                    <span className="text-emerald-200">مؤكد / محجوز</span>
                  </span>
                </div>
              </div>

              {/* Selected Day View */}
              <div className="lg:col-span-5 bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#FFF2D2]">
                      حجوزات اليوم المحدد ({selectedDay} {currentMonthName})
                    </h3>
                    <p className="text-xs text-[#8EA3BF]">
                      {selectedDayBookings.length} حجز مسجل في هذا التاريخ
                    </p>
                  </div>
                </div>

                {selectedDayBookings.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#8EA3BF] bg-white/[0.03] rounded-2xl border border-white/10">
                    لا توجد أي حجوزات مسجلة في هذا اليوم. القاعة متاحة بالكامل.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedDayBookings.map((b) => {
                      const isAza = isAzaType(b.bookingType);
                      const reservedDates = getBookingReservedDates(b);
                      const selectedIso = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;
                      const dayNumInRange = Math.max(1, reservedDates.indexOf(selectedIso) + 1);

                      return (
                        <div
                          key={`${b.id}-${b.code}`}
                          className="p-4 rounded-2xl bg-white/[0.06] border border-white/20 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-mono font-bold text-[#FFE8B8]">
                                  {b.code}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                    isAza
                                      ? "bg-sky-500/20 text-sky-200 border-sky-400/40"
                                      : "bg-[#D4AF85]/20 text-[#FFE8B8] border-[#D4AF85]/40"
                                  }`}
                                >
                                  {isAza ? "مجلس عزاء (3 أيام متتالية)" : "عقد زواج (يوم واحد)"}
                                </span>
                              </div>

                              <h4 className="text-sm font-bold text-white">{b.fullName}</h4>

                              {/* Time reserved */}
                              <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 text-xs space-y-1">
                                <div className="flex items-center justify-between text-[#FFF2D2] font-bold">
                                  <span>{isAza ? "التوقيت المحجوز يومياً:" : "التوقيت المحجوز:"}</span>
                                  <span className="text-[#FFE8B8]">
                                    {isAza && (b.startHour === 8 || b.startHour === 12) && b.endHour === 18
                                      ? "من الصباح حتى المغرب"
                                      : `من ${formatHourShortAr(b.startHour)} إلى ${formatHourShortAr(b.endHour)}`}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#8EA3BF] font-mono">
                                  الساعات: {b.startHour}:00 - {b.endHour}:00 ({b.durationHours} ساعات{isAza ? " يومياً" : ""}) • التجهيز: {b.appliedBufferHours || 1} ساعة
                                </div>
                              </div>

                              {/* 3 Days Reserved breakdown for 3aza (or 1 day for katbketab) */}
                              <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/30 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] font-bold text-sky-200">
                                  <span>
                                    {isAza
                                      ? `الأيام المحجوزة للعزاء (اليوم المحدد: ${dayNumInRange} من ${reservedDates.length}):`
                                      : "اليوم المحجوز لعقد الزواج:"}
                                  </span>
                                  <span className="font-mono">{reservedDates.length} أيام</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {reservedDates.map((dIso, idx) => {
                                    const isCurrentSelected = dIso === selectedIso;
                                    return (
                                      <span
                                        key={dIso}
                                        className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                                          isCurrentSelected
                                            ? "bg-[#D4AF85] text-[#0A1628] border-[#FFF0C8]"
                                            : "bg-white/10 text-white border-white/20"
                                        }`}
                                      >
                                        اليوم {idx + 1}: {dIso}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                            {renderStatusBadge(b.status)}
                          </div>

                          {/* Quick Status Buttons */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                            {b.status !== "CONFIRMED" && (
                              <button
                                disabled={updatingStatusId === b.id}
                                onClick={() => handleStatusChange(b.id, "CONFIRMED")}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-bold border border-emerald-500/30 transition cursor-pointer disabled:opacity-50"
                              >
                                قبول وتأكيد
                              </button>
                            )}
                            {b.status === "PENDING_APPROVAL" && (
                              <button
                                disabled={updatingStatusId === b.id}
                                onClick={() => {
                                  setRejectTargetBooking(b);
                                  setRejectionReasonInput("");
                                }}
                                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px] font-bold border border-rose-500/40 transition cursor-pointer disabled:opacity-50"
                              >
                                رفض الطلب
                              </button>
                            )}
                            {b.status === "CONFIRMED" && (
                              <button
                                disabled={updatingStatusId === b.id}
                                onClick={() => handleStatusChange(b.id, "COMPLETED")}
                                className="px-2.5 py-1 rounded-lg bg-slate-500/20 hover:bg-slate-500/30 text-slate-300 text-[11px] font-bold border border-slate-500/30 transition cursor-pointer disabled:opacity-50"
                              >
                                إكمال
                              </button>
                            )}
                            {b.status !== "CANCELLED" && b.status !== "REJECTED" && b.status !== "PENDING_APPROVAL" && (
                              <button
                                disabled={updatingStatusId === b.id}
                                onClick={() => handleStatusChange(b.id, "CANCELLED")}
                                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px] font-bold border border-rose-500/30 transition cursor-pointer disabled:opacity-50"
                              >
                                إلغاء
                              </button>
                            )}
                            <button
                              onClick={() => openEditModal(b)}
                              className="px-2.5 py-1 rounded-lg bg-[#D4AF85]/20 hover:bg-[#D4AF85]/35 text-[#FFE8B8] text-[11px] font-bold border border-[#D4AF85]/40 transition cursor-pointer inline-flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>تعديل</span>
                            </button>
                            <button
                              onClick={() => setSelectedBookingModal(b)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold border border-white/20 transition cursor-pointer mr-auto"
                            >
                              التفاصيل والإيصال
                            </button>
                            <button
                              onClick={() => handleDeleteBooking(b.id)}
                              className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition cursor-pointer"
                              title="حذف الحجز"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Hourly availability bar from API (/api/v1/bookings/availability) for selected day */}
                {selectedDayAvailability && selectedDayAvailability.hours && (
                  <div className="pt-3 border-t border-white/15 space-y-2">
                    <span className="text-xs font-bold text-[#FFE8B8] block">
                      حالة ساعات القاعة في هذا اليوم ({selectedDay} {currentMonthName}):
                    </span>
                    <div className="grid grid-cols-6 gap-1">
                      {selectedDayAvailability.hours.map((slot) => {
                        const isPending = slot.status === "PENDING";
                        const isBooked = slot.status === "BOOKED";
                        const isBuffer = slot.status === "BUFFER";
                        const isBlackout = slot.status === "BLACKOUT";
                        return (
                          <div
                            key={slot.hour}
                            className={`px-1 py-1 rounded text-center text-[10px] font-mono border ${
                              isPending
                                ? "bg-amber-500/30 text-amber-100 border-amber-400/70 font-bold"
                                : isBooked
                                ? slot.bookingType === "3aza"
                                  ? "bg-sky-500/30 text-sky-200 border-sky-400/50 font-bold"
                                  : "bg-emerald-500/30 text-emerald-100 border-emerald-400/50 font-bold"
                                : isBuffer
                                ? "bg-slate-500/25 text-slate-300 border-slate-400/30"
                                : isBlackout
                                ? "bg-rose-950/40 text-rose-300/60 border-rose-500/30"
                                : "bg-white/[0.04] text-white/50 border-white/10"
                            }`}
                          >
                            <div>{slot.hour}:00</div>
                            <div className="text-[8px] truncate">
                              {isPending
                                ? "معلق"
                                : isBooked
                                ? slot.eventLabel || "مؤكد"
                                : isBuffer
                                ? "تجهيز"
                                : isBlackout
                                ? "مغلق"
                                : "متاح"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bookings Table with Search and Status Filter */}
            <div className="bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-5">
              <div className="flex flex-col gap-4 border-b border-white/15 pb-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold font-sans text-white">
                      {activeTab === "UPCOMING"
                        ? "الحجوزات القادمة"
                        : activeTab === "PAST"
                        ? "الحجوزات السابقة"
                        : "قائمة جميع الحجوزات"}{" "}
                      ({filteredBookings.length})
                    </h3>
                    <p className="text-xs text-[#8EA3BF] mt-0.5">
                      مرتّبة من الأحدث طلباً إلى الأقدم • بحث وتصفية واعتماد أو رفض الحجوزات
                    </p>
                  </div>

                  {/* Timeframe Tabs: Upcoming (Default) / All / Past */}
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/15 self-start md:self-auto">
                    <button
                      type="button"
                      onClick={() => setActiveTab("UPCOMING")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === "UPCOMING"
                          ? "bg-gradient-to-r from-[#D4AF85]/45 to-[#1E447B]/70 text-[#FFF9E6] border border-[#FFF0C8]/60 shadow"
                          : "text-[#8EA3BF] hover:text-white"
                      }`}
                    >
                      القادمة
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("ALL")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === "ALL"
                          ? "bg-gradient-to-r from-[#D4AF85]/45 to-[#1E447B]/70 text-[#FFF9E6] border border-[#FFF0C8]/60 shadow"
                          : "text-[#8EA3BF] hover:text-white"
                      }`}
                    >
                      الكل
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("PAST")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === "PAST"
                          ? "bg-gradient-to-r from-[#D4AF85]/45 to-[#1E447B]/70 text-[#FFF9E6] border border-[#FFF0C8]/60 shadow"
                          : "text-[#8EA3BF] hover:text-white"
                      }`}
                    >
                      السابقة
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Status Dropdown */}
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.08] border border-white/25 text-xs text-white focus:outline-none focus:border-[#D4AF85] transition"
                  >
                    <option value="ALL" className="bg-[#050A14]">جميع الحالات</option>
                    <option value="PENDING_APPROVAL" className="bg-[#050A14]">قيد المراجعة / معلق (PENDING)</option>
                    <option value="CONFIRMED" className="bg-[#050A14]">مؤكد (CONFIRMED)</option>
                    <option value="REJECTED" className="bg-[#050A14]">مرفوض (REJECTED)</option>
                    <option value="COMPLETED" className="bg-[#050A14]">منتهي (COMPLETED)</option>
                    <option value="CANCELLED" className="bg-[#050A14]">ملغى (CANCELLED)</option>
                  </select>

                  {/* Occasion Dropdown */}
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.08] border border-white/25 text-xs text-white focus:outline-none focus:border-[#D4AF85] transition"
                  >
                    <option value="ALL" className="bg-[#050A14]">جميع المناسبات</option>
                    <option value="katbketab" className="bg-[#050A14]">عقد زواج</option>
                    <option value="3aza" className="bg-[#050A14]">مجلس عزاء</option>
                  </select>

                  {/* Page Size Selector */}
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-white/[0.08] border border-white/25 text-xs text-white focus:outline-none focus:border-[#D4AF85] transition"
                    title="عدد الصفوف في الصفحة"
                  >
                    <option value={10} className="bg-[#050A14]">10 لكل صفحة</option>
                    <option value={20} className="bg-[#050A14]">20 لكل صفحة</option>
                    <option value={50} className="bg-[#050A14]">50 لكل صفحة</option>
                  </select>

                  {/* Search Input */}
                  <div className="relative mr-auto">
                    <Search className="w-4 h-4 text-[#D4AF85] absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="بحث بالاسم أو الكود أو الهاتف..."
                      className="pr-9 pl-3 py-2 rounded-xl bg-white/[0.08] border border-white/25 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF85] transition w-56 sm:w-64"
                    />
                  </div>
                </div>
              </div>

              {/* Table */}
              {loadingBookings ? (
                <div className="py-16 text-center text-xs text-[#8EA3BF]">
                  جاري تحميل الحجوزات من الخادم...
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="py-16 text-center text-xs text-[#8EA3BF] bg-white/[0.02] rounded-2xl border border-white/10">
                  لا توجد نتائج تطابق معايير البحث والتصفية.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-white/15 text-[#8EA3BF] font-bold">
                        <th className="py-3 px-3">كود الحجز</th>
                        <th className="py-3 px-3">صاحب الحجز</th>
                        <th className="py-3 px-3">الرقم المدني والهاتف</th>
                        <th className="py-3 px-3">المناسبة</th>
                        <th className="py-3 px-3">تاريخ الفعالية</th>
                        <th className="py-3 px-3">الساعات والمبلغ</th>
                        <th className="py-3 px-3 text-center">إيصال الدفع</th>
                        <th className="py-3 px-3">الحالة</th>
                        <th className="py-3 px-3 text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {paginatedBookings.map((b) => {
                        const isAza = isAzaType(b.bookingType);
                        const reservedDates = getBookingReservedDates(b);
                        return (
                          <tr key={`${b.id}-${b.code}`} className="hover:bg-white/[0.04] transition">
                            <td className="py-3.5 px-3 font-mono font-bold text-[#FFE8B8]">
                              {b.code}
                            </td>
                            <td className="py-3.5 px-3 font-bold text-white">
                              {b.fullName}
                            </td>
                            <td className="py-3.5 px-3 text-[#DCE6F2]">
                              <span className="block font-mono text-[11px]">{b.nationalId}</span>
                              <span className="block font-mono text-[11px] text-[#8EA3BF] dir-ltr text-right">{b.phone}</span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border inline-block ${
                                  isAza
                                    ? "bg-sky-500/20 text-sky-200 border-sky-400/40"
                                    : "bg-[#D4AF85]/20 text-[#FFE8B8] border-[#D4AF85]/40"
                                }`}
                              >
                                {isAza ? "مجلس عزاء (3 أيام)" : "عقد زواج (يوم واحد)"}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 font-mono font-bold text-white">
                              {reservedDates.length > 1 ? (
                                <div className="space-y-0.5">
                                  <span className="block text-[11px] text-sky-200">
                                    من {reservedDates[0]} إلى {reservedDates[reservedDates.length - 1]} ({reservedDates.length} أيام)
                                  </span>
                                  <span className="block text-[10px] text-white/75">
                                    {reservedDates.map((d, idx) => `يوم ${idx + 1}: ${d}`).join(" • ")}
                                  </span>
                                </div>
                              ) : (
                                <span>{b.eventDate}</span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-[#DCE6F2]">
                              <span className="block font-bold text-white">
                                {isAza && (b.startHour === 8 || b.startHour === 12) && b.endHour === 18
                                  ? "من الصباح حتى المغرب"
                                  : `من ${formatHourShortAr(b.startHour)} إلى ${formatHourShortAr(b.endHour)}`}
                              </span>
                              <span className="block text-[10px] font-mono text-[#8EA3BF]">
                                ({b.startHour}:00 - {b.endHour}:00 • {b.durationHours} {isAza ? "س/يوم" : "ساعات"})
                              </span>
                              <span className="block font-bold text-[#FFE8B8] mt-0.5">{b.totalAmount} {b.currency || "ر.ع"}</span>
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              {b.paymentReceiptImageUrl ? (
                                <button
                                  onClick={() => setSelectedLightboxImage(b.paymentReceiptImageUrl!)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px] font-bold transition cursor-pointer"
                                  title="معاينة إيصال السداد المرفق"
                                >
                                  <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                                  <span>معاينة الإيصال</span>
                                </button>
                              ) : (
                                <span className="text-[#8EA3BF] text-[11px]">—</span>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              {renderStatusBadge(b.status)}
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {b.status === "PENDING_APPROVAL" && (
                                  <>
                                    <button
                                      disabled={updatingStatusId === b.id}
                                      onClick={() => handleStatusChange(b.id, "CONFIRMED")}
                                      className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/35 transition cursor-pointer disabled:opacity-50"
                                      title="قبول وتأكيد الحجز"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      disabled={updatingStatusId === b.id}
                                      onClick={() => {
                                        setRejectTargetBooking(b);
                                        setRejectionReasonInput("");
                                      }}
                                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/35 transition cursor-pointer disabled:opacity-50"
                                      title="رفض الطلب"
                                    >
                                      <Ban className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => openEditModal(b)}
                                  className="p-1.5 rounded-lg bg-[#D4AF85]/20 hover:bg-[#D4AF85]/35 text-[#FFE8B8] border border-[#D4AF85]/40 transition cursor-pointer"
                                  title="تعديل بيانات الحجز"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setSelectedBookingModal(b)}
                                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                  title="عرض السند والتفاصيل"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteBooking(b.id)}
                                  className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 transition cursor-pointer"
                                  title="حذف الحجز"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Pagination Footer */}
                  <div className="mt-4 pt-4 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8EA3BF]">
                    <div>
                      عرض{" "}
                      <span className="font-mono font-bold text-white">
                        {(safeCurrentPage - 1) * pageSize + 1}
                      </span>{" "}
                      إلى{" "}
                      <span className="font-mono font-bold text-white">
                        {Math.min(safeCurrentPage * pageSize, filteredBookings.length)}
                      </span>{" "}
                      من أصل{" "}
                      <span className="font-mono font-bold text-[#FFE8B8]">
                        {filteredBookings.length}
                      </span>{" "}
                      حجز
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safeCurrentPage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-white font-bold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                          <span>السابق</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                            .filter(
                              (page) =>
                                page === 1 ||
                                page === totalPages ||
                                Math.abs(page - safeCurrentPage) <= 1
                            )
                            .reduce<(number | "ellipsis")[]>((acc, page, i, arr) => {
                              if (i > 0 && page - arr[i - 1] > 1) acc.push("ellipsis");
                              acc.push(page);
                              return acc;
                            }, [])
                            .map((item, idx) =>
                              item === "ellipsis" ? (
                                <span key={`ellipsis-${idx}`} className="px-1.5 text-white/40">
                                  ...
                                </span>
                              ) : (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => setCurrentPage(item)}
                                  className={`min-w-[30px] h-[30px] px-2 rounded-lg font-mono font-bold transition cursor-pointer ${
                                    item === safeCurrentPage
                                      ? "bg-[#D4AF85] text-[#0A1628] border border-[#FFF0C8]"
                                      : "bg-white/[0.06] hover:bg-white/[0.16] text-white/80 border border-white/15"
                                  }`}
                                >
                                  {item}
                                </button>
                              )
                            )}
                        </div>

                        <button
                          type="button"
                          disabled={safeCurrentPage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-white font-bold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <span>التالي</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 2: HALL SETTINGS & BUFFER CONFIGURATION */}
        {adminSection === "HALL_SETTINGS" && (
          <div className="max-w-3xl mx-auto bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-6">
            <div className="border-b border-white/15 pb-4">
              <h2 className="text-xl sm:text-2xl font-black text-[#FFF2D2] flex items-center gap-2">
                <Settings className="w-6 h-6 text-[#D4AF85]" />
                <span>إعدادات القاعة وتوقيت التجهيز والاستراحة (Buffer Hours)</span>
              </h2>
              <p className="text-xs text-[#8EA3BF] mt-1">
                تحديد مواعيد العمل اليومية للمجلس، سعة الحضور، سعر الساعة، وفاصل التجهيز التلقائي لضمان عدم تداخل المناسبات.
              </p>
            </div>

            <form onSubmit={handleSaveHall} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    اسم القاعة *
                  </label>
                  <input
                    type="text"
                    required
                    value={hallForm.name}
                    onChange={(e) => setHallForm({ ...hallForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    السعة الاستيعابية (فرد) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={hallForm.capacity}
                    onChange={(e) => setHallForm({ ...hallForm, capacity: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    سعر حجز الساعة (ر.ع) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.5"
                    value={hallForm.hourlyRate}
                    onChange={(e) => setHallForm({ ...hallForm, hourlyRate: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                </div>

                {/* Buffer Hours (Turnaround buffer time) */}
                <div>
                  <label className="block text-xs font-bold text-[#FFE8B8] mb-1.5 flex items-center justify-between">
                    <span>فاصل التجهيز والاستراحة (Buffer Hours) *</span>
                    <span className="text-[10px] text-[#D4AF85]">تلقائي قبل وبعد الحجز</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={5}
                    value={hallForm.bufferHours}
                    onChange={(e) => setHallForm({ ...hallForm, bufferHours: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#D4AF85]/10 border border-[#D4AF85]/40 text-[#FFF2D2] font-bold text-xs focus:outline-none focus:border-[#FFE8B8] transition"
                  />
                  <p className="text-[10px] text-[#8EA3BF] mt-1">
                    مثال: إذا كانت القيمة 1 ساعة، فإن حجز من 6 إلى 9 مساءً يمنع أي حجز آخر بين 5-6 م (تجهيز قبلي) وبين 9-10 م (تنظيف واستراحة بعدية).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    ساعة بدء فتح المجلس يومياً (نظام 24 ساعة) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={23}
                    value={hallForm.openHour}
                    onChange={(e) => setHallForm({ ...hallForm, openHour: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                  <span className="text-[10px] text-[#8EA3BF]">مثال: 13 تعني الواحدة ظهراً</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    ساعة إغلاق المجلس يومياً (نظام 24 ساعة) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={24}
                    value={hallForm.closeHour}
                    onChange={(e) => setHallForm({ ...hallForm, closeHour: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                  <span className="text-[10px] text-[#8EA3BF]">مثال: 24 تعني منتصف الليل</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                  الوصف والملاحظات
                </label>
                <textarea
                  rows={3}
                  value={hallForm.description}
                  onChange={(e) => setHallForm({ ...hallForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingHall}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#D4AF85] via-[#FFE8B8] to-[#C59B63] text-[#0A1628] font-black text-sm shadow-lg hover:scale-[1.01] active:scale-95 transition cursor-pointer disabled:opacity-50"
              >
                {savingHall ? "جاري حفظ التعديلات..." : "حفظ إعدادات القاعة وتحديث النظام"}
              </button>
            </form>
          </div>
        )}

        {/* SECTION 3: BLACKOUT SLOTS MANAGEMENT */}
        {adminSection === "BLACKOUTS" && (
          <div className="space-y-8">
            {/* Create Blackout Box */}
            <div className="max-w-3xl mx-auto bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-5">
              <div className="border-b border-white/15 pb-4">
                <h2 className="text-xl sm:text-2xl font-black text-[#FFF2D2] flex items-center gap-2">
                  <Ban className="w-6 h-6 text-red-400" />
                  <span>تسجيل فترة إغلاق أو صيانة جديدة (Blackout Slot)</span>
                </h2>
                <p className="text-xs text-[#8EA3BF] mt-1">
                  حجب يوم أو ساعات معينة من الحجز العام بسبب الصيانة، النظافة، أو المناسبات الرسمية.
                </p>
              </div>

              <form onSubmit={handleCreateBlackout} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                      تاريخ الإغلاق *
                    </label>
                    <input
                      type="date"
                      required
                      value={newBlackoutForm.blackoutDate}
                      onChange={(e) => setNewBlackoutForm({ ...newBlackoutForm, blackoutDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                      ساعة البدء (اختياري)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={newBlackoutForm.startHour}
                      onChange={(e) => setNewBlackoutForm({ ...newBlackoutForm, startHour: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                      ساعة الانتهاء (اختياري)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={newBlackoutForm.endHour}
                      onChange={(e) => setNewBlackoutForm({ ...newBlackoutForm, endHour: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#DCE6F2] mb-1.5">
                    سبب الإغلاق أو الصيانة *
                  </label>
                  <input
                    type="text"
                    required
                    value={newBlackoutForm.reason}
                    onChange={(e) => setNewBlackoutForm({ ...newBlackoutForm, reason: e.target.value })}
                    placeholder="مثال: غسيل السجاد، صيانة نظام التكييف المركزي، إجازة رسمية..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white text-xs focus:outline-none focus:border-[#D4AF85] transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingBlackout}
                  className="w-full py-3.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {creatingBlackout ? "جاري التسجيل..." : "تأكيد إغلاق الفترة وحجبها من الحجز"}
                </button>
              </form>
            </div>

            {/* Existing Blackouts List */}
            <div className="bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-[28px] p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-4">
              <h3 className="text-lg font-bold text-[#FFF2D2]">
                فترات الإغلاق المسجلة حالياً ({blackouts.length})
              </h3>

              {loadingBlackouts ? (
                <div className="py-8 text-center text-xs text-[#8EA3BF]">
                  جاري تحميل فترات الإغلاق...
                </div>
              ) : blackouts.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#8EA3BF] bg-white/[0.02] rounded-2xl border border-white/10">
                  لا توجد فترات إغلاق مسجلة حالياً. جميع التواريخ مفتوحة حسب التوقيت المعتمد.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {blackouts.map((bo) => (
                    <div
                      key={bo.id}
                      className="p-4 rounded-2xl bg-white/[0.06] border border-white/20 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-red-300 text-sm">
                            {bo.blackoutDate}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-500/30">
                            من {bo.startHour || 0}:00 إلى {bo.endHour || 24}:00
                          </span>
                        </div>
                        <p className="text-xs text-[#DCE6F2]">{bo.reason || "إغلاق مبرمج"}</p>
                      </div>

                      <button
                        onClick={() => handleDeleteBlackout(bo.id)}
                        className="p-2 rounded-xl bg-red-950/50 hover:bg-red-900/70 text-red-300 border border-red-500/30 transition cursor-pointer shrink-0"
                        title="إلغاء الإغلاق"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal: View Voucher / Full Details */}
        {selectedBookingModal && (
          <div
            onClick={() => setSelectedBookingModal(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-white/25 rounded-3xl p-6 sm:p-8 shadow-2xl text-right space-y-5"
            >
              <button
                onClick={() => setSelectedBookingModal(null)}
                className="absolute top-4 left-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center border-b border-white/15 pb-4">
                <span className="text-xs font-bold px-3 py-1 bg-[#D4AF85]/20 text-[#FFE8B8] rounded-full border border-[#D4AF85]/40 inline-block mb-2">
                  سند حجز رسمي — جامع الحق والمجلس العام
                </span>
                <h3 className="text-2xl font-black text-[#FFF2D2] font-mono">
                  {selectedBookingModal.code}
                </h3>
                <div className="mt-2">{renderStatusBadge(selectedBookingModal.status)}</div>
              </div>

              <div className="bg-white/[0.05] border border-white/15 rounded-2xl p-4 text-xs space-y-2.5">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">اسم صاحب الحجز:</span>
                  <span className="font-bold text-white">{selectedBookingModal.fullName}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">الرقم المدني:</span>
                  <span className="font-bold text-white font-mono">{selectedBookingModal.nationalId}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">رقم الهاتف:</span>
                  <span className="font-bold text-white font-mono dir-ltr">{selectedBookingModal.phone}</span>
                </div>
                {selectedBookingModal.secondaryPhone && (
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-[#8EA3BF]">هاتف إضافي:</span>
                    <span className="font-bold text-white font-mono dir-ltr">{selectedBookingModal.secondaryPhone}</span>
                  </div>
                )}
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">البريد الإلكتروني:</span>
                  <span className="font-bold text-white font-mono dir-ltr">{selectedBookingModal.email}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">نوع المناسبة:</span>
                  <span className="font-bold text-[#FFF2D2]">
                    {isAzaType(selectedBookingModal.bookingType) ? "مجلس عزاء (3 أيام متتالية)" : "عقد زواج (يوم واحد)"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">الأيام المحجوزة:</span>
                  <span className="font-bold text-white font-mono text-left">
                    {getBookingReservedDates(selectedBookingModal).length > 1
                      ? getBookingReservedDates(selectedBookingModal)
                          .map((d, idx) => `يوم ${idx + 1}: ${d}`)
                          .join(" • ")
                      : selectedBookingModal.eventDate}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">
                    {isAzaType(selectedBookingModal.bookingType) ? "التوقيت اليومي المحجوز:" : "التوقيت المحجوز:"}
                  </span>
                  <span className="font-bold text-white">
                    {isAzaType(selectedBookingModal.bookingType) &&
                    (selectedBookingModal.startHour === 8 || selectedBookingModal.startHour === 12) &&
                    selectedBookingModal.endHour === 18
                      ? "من الصباح حتى المغرب"
                      : `من ${formatHourShortAr(selectedBookingModal.startHour)} حتى ${formatHourShortAr(selectedBookingModal.endHour)} (${selectedBookingModal.durationHours} ساعات)`}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">فترة التجهيز المطبقة (Buffer):</span>
                  <span className="font-bold text-[#FFE8B8]">
                    {selectedBookingModal.appliedBufferHours || 1} ساعة قبل وبعد الحجز
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#8EA3BF]">إجمالي المبلغ:</span>
                  <span className="font-bold text-[#FFE8B8] font-mono text-sm">
                    {selectedBookingModal.totalAmount} {selectedBookingModal.currency || "ر.ع"}
                  </span>
                </div>
                {selectedBookingModal.notes && (
                  <div className="pt-1">
                    <span className="text-[#8EA3BF] block mb-1">الملاحظات:</span>
                    <p className="text-white bg-black/30 p-2.5 rounded-xl border border-white/10">
                      {selectedBookingModal.notes}
                    </p>
                  </div>
                )}

                {/* Attached Payment Receipt Image */}
                {selectedBookingModal.paymentReceiptImageUrl ? (
                  <div className="mt-3 pt-3 border-t border-white/15 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-amber-400" />
                        <span>إيصال / إشعار السداد المرفق:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedLightboxImage(selectedBookingModal.paymentReceiptImageUrl!)}
                        className="text-[11px] text-[#FFE8B8] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>تكبير الصورة</span>
                      </button>
                    </div>
                    <div
                      onClick={() => setSelectedLightboxImage(selectedBookingModal.paymentReceiptImageUrl!)}
                      className="relative rounded-2xl overflow-hidden border border-amber-400/30 bg-black/50 max-h-72 flex items-center justify-center p-2 cursor-pointer hover:border-[#D4AF85] transition group shadow-lg"
                    >
                      <img
                        src={selectedBookingModal.paymentReceiptImageUrl}
                        alt="إيصال السداد المرفق"
                        className="max-h-64 max-w-full rounded-xl object-contain transition duration-200 group-hover:scale-[1.02]"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5 text-white text-xs font-bold pointer-events-none">
                        <Maximize2 className="w-4 h-4 text-[#FFE8B8]" />
                        <span>انقر لعرض الإيصال بالحجم الكامل</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#8EA3BF] bg-white/[0.03] p-2.5 rounded-xl border border-white/10">
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-slate-400" />
                      <span>إيصال السداد المرفق:</span>
                    </span>
                    <span className="text-amber-300/80 font-medium">لم يتم إرفاق إيصال سداد لهذا الحجز</span>
                  </div>
                )}
              </div>

              {/* Admin Actions: Confirm, Reject, Complete, Cancel, Print */}
              <div className="pt-2 border-t border-white/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Accept / Confirm Order Button */}
                    <button
                      disabled={updatingStatusId === selectedBookingModal.id || selectedBookingModal.status === "CONFIRMED"}
                      onClick={() => handleStatusChange(selectedBookingModal.id, "CONFIRMED")}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs shadow-lg transition cursor-pointer disabled:opacity-60 ${
                        selectedBookingModal.status === "CONFIRMED"
                          ? "bg-emerald-500/25 text-emerald-300 border border-emerald-500/40"
                          : "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{selectedBookingModal.status === "CONFIRMED" ? "الحجز معتمد (مؤكد)" : "قبول واعتماد الطلب (CONFIRMED)"}</span>
                    </button>

                    {/* Reject Order Button */}
                    {selectedBookingModal.status !== "CONFIRMED" && selectedBookingModal.status !== "COMPLETED" && (
                      <button
                        disabled={updatingStatusId === selectedBookingModal.id || selectedBookingModal.status === "REJECTED"}
                        onClick={() => {
                          setRejectTargetBooking(selectedBookingModal);
                          setRejectionReasonInput("");
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-60 ${
                          selectedBookingModal.status === "REJECTED"
                            ? "bg-rose-500/25 text-rose-300 border border-rose-500/40"
                            : "bg-rose-600 hover:bg-rose-500 text-white active:scale-95"
                        }`}
                      >
                        <Ban className="w-4 h-4" />
                        <span>{selectedBookingModal.status === "REJECTED" ? "الطلب مرفوض (REJECTED)" : "رفض الطلب (REJECTED)"}</span>
                      </button>
                    )}

                    {/* Cancel Confirmed Order Button */}
                    {selectedBookingModal.status === "CONFIRMED" && (
                      <button
                        disabled={updatingStatusId === selectedBookingModal.id}
                        onClick={() => handleStatusChange(selectedBookingModal.id, "CANCELLED")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs bg-rose-600/80 hover:bg-rose-600 text-white active:scale-95 transition cursor-pointer disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        <span>إلغاء الحجز</span>
                      </button>
                    )}

                    {/* Complete Button */}
                    {selectedBookingModal.status === "CONFIRMED" && (
                      <button
                        disabled={updatingStatusId === selectedBookingModal.id}
                        onClick={() => handleStatusChange(selectedBookingModal.id, "COMPLETED")}
                        className="px-3 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                      >
                        إكمال الفعالية
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(selectedBookingModal)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D4AF85]/20 hover:bg-[#D4AF85]/35 text-[#FFE8B8] border border-[#D4AF85]/40 font-bold text-xs transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>تعديل الحجز</span>
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF85] to-[#FFE8B8] text-[#0A1628] font-black text-xs transition cursor-pointer shadow-md hover:scale-[1.02]"
                    >
                      <Printer className="w-4 h-4 text-[#0A1628]" />
                      <span>طباعة السند</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Full Admin Edit Booking */}
        {editTargetBooking && (
          <div
            onClick={() => setEditTargetBooking(null)}
            className="fixed inset-0 z-[56] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-[#D4AF85]/50 rounded-3xl p-6 sm:p-8 shadow-2xl text-right space-y-5"
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-2 text-[#FFE8B8] font-black text-base sm:text-lg">
                  <Pencil className="w-5 h-5 text-[#D4AF85]" />
                  <span>تعديل بيانات الحجز ({editTargetBooking.code})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditTargetBooking(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEditBooking} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Status */}
                  <div>
                    <label className="block font-bold text-[#FFE8B8] mb-1.5">حالة الحجز</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    >
                      <option value="PENDING_APPROVAL" className="bg-[#050A14]">قيد المراجعة (PENDING_APPROVAL)</option>
                      <option value="CONFIRMED" className="bg-[#050A14]">مؤكد (CONFIRMED)</option>
                      <option value="REJECTED" className="bg-[#050A14]">مرفوض (REJECTED)</option>
                      <option value="COMPLETED" className="bg-[#050A14]">منتهي ومكتمل (COMPLETED)</option>
                      <option value="CANCELLED" className="bg-[#050A14]">ملغى (CANCELLED)</option>
                    </select>
                  </div>

                  {/* Booking Type */}
                  <div>
                    <label className="block font-bold text-[#FFE8B8] mb-1.5">نوع المناسبة</label>
                    <select
                      value={editForm.bookingType}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const nextEndDate =
                          nextType === "3aza" && editForm.eventDate
                            ? addDaysIso(editForm.eventDate, 2)
                            : editForm.eventDate;
                        setEditForm({
                          ...editForm,
                          bookingType: nextType,
                          endDate: nextEndDate,
                          startHour: nextType === "3aza" ? 8 : editForm.startHour,
                          endHour: nextType === "3aza" ? 18 : editForm.endHour,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    >
                      <option value="katbketab" className="bg-[#050A14]">عقد زواج</option>
                      <option value="3aza" className="bg-[#050A14]">مجلس عزاء</option>
                    </select>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">اسم صاحب الحجز *</label>
                    <input
                      type="text"
                      required
                      value={editForm.fullName}
                      onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* National ID */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">الرقم المدني</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={editForm.nationalId}
                      onChange={(e) => setEditForm({ ...editForm, nationalId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">رقم الهاتف *</label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Secondary Phone */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">هاتف إضافي (اختياري)</label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={editForm.secondaryPhone}
                      onChange={(e) => setEditForm({ ...editForm, secondaryPhone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">البريد الإلكتروني</label>
                    <input
                      type="email"
                      dir="ltr"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Total Amount */}
                  <div>
                    <label className="block font-bold text-[#FFE8B8] mb-1.5">المبلغ الإجمالي (ر.ع)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      required
                      value={editForm.totalAmount}
                      onChange={(e) => setEditForm({ ...editForm, totalAmount: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white font-mono focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">تاريخ البداية *</label>
                    <input
                      type="date"
                      required
                      value={editForm.eventDate}
                      onChange={(e) => {
                        const nextStart = e.target.value;
                        const nextEnd =
                          editForm.bookingType === "3aza" && nextStart
                            ? addDaysIso(nextStart, 2)
                            : !editForm.endDate || editForm.endDate < nextStart
                            ? nextStart
                            : editForm.endDate;
                        setEditForm({ ...editForm, eventDate: nextStart, endDate: nextEnd });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white font-mono focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">تاريخ النهاية *</label>
                    <input
                      type="date"
                      required
                      value={editForm.endDate}
                      onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white font-mono focus:outline-none focus:border-[#D4AF85]"
                    />
                  </div>

                  {/* Start Hour */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">ساعة البدء (0 - 23)</label>
                    <select
                      value={editForm.startHour}
                      onChange={(e) => setEditForm({ ...editForm, startHour: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white font-mono focus:outline-none focus:border-[#D4AF85]"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h} className="bg-[#050A14]">
                          {String(h).padStart(2, "0")}:00 ({formatHourShortAr(h)})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* End Hour */}
                  <div>
                    <label className="block font-bold text-[#DCE6F2] mb-1.5">ساعة الانتهاء (1 - 24)</label>
                    <select
                      value={editForm.endHour}
                      onChange={(e) => setEditForm({ ...editForm, endHour: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white font-mono focus:outline-none focus:border-[#D4AF85]"
                    >
                      {Array.from({ length: 24 }, (_, idx) => {
                        const h = idx + 1;
                        return (
                          <option key={h} value={h} className="bg-[#050A14]">
                            {String(h).padStart(2, "0")}:00 ({formatHourShortAr(h)})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Rejection reason if status set to REJECTED */}
                {editForm.status === "REJECTED" && (
                  <div>
                    <label className="block font-bold text-rose-300 mb-1.5">
                      سبب الرفض (اختياري — يُرسل للعميل إذا تغيرت الحالة إلى مرفوض)
                    </label>
                    <input
                      type="text"
                      value={editForm.rejectionReason}
                      onChange={(e) => setEditForm({ ...editForm, rejectionReason: e.target.value })}
                      placeholder="مثال: تعذر التحقق من الإيصال..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>
                )}

                {/* Notes (Groom / Deceased Name & Notes) */}
                <div>
                  <label className="block font-bold text-[#DCE6F2] mb-1.5">
                    {editForm.bookingType === "3aza" ? "اسم المتوفى وملاحظات العزاء" : "اسم الزوج وملاحظات الحفل"}
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.08] border border-white/25 text-white focus:outline-none focus:border-[#D4AF85] resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => setEditTargetBooking(null)}
                    className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF85] via-[#FFE8B8] to-[#C59B63] text-[#0A1628] font-black shadow-lg hover:scale-[1.01] transition cursor-pointer disabled:opacity-50"
                  >
                    {savingEdit ? "جاري الحفظ..." : "حفظ التعديلات"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Reject Booking with Optional Reason (sent to user via email) */}
        {rejectTargetBooking && (
          <div
            onClick={() => setRejectTargetBooking(null)}
            className="fixed inset-0 z-[55] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-rose-500/50 rounded-3xl p-6 shadow-2xl text-right space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
                  <Ban className="w-5 h-5 text-rose-400" />
                  <span>تأكيد رفض طلب الحجز ({rejectTargetBooking.code})</span>
                </div>
                <button
                  onClick={() => setRejectTargetBooking(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#DCE6F2] leading-relaxed">
                عند رفض الطلب، سيتم <strong className="text-amber-300">تحرير الموعد مجدداً للحجز</strong> وإرسال بريد إلكتروني إلى صاحب الطلب (<span className="font-mono text-[#FFE8B8]">{rejectTargetBooking.email}</span>) لإبلاغه بالرفض.
              </p>

              <div>
                <label className="block text-xs font-bold text-[#FFE8B8] mb-1.5">
                  سبب الرفض أو ملاحظة للعميل (اختياري — يظهر في البريد الإلكتروني)
                </label>
                <textarea
                  rows={3}
                  value={rejectionReasonInput}
                  onChange={(e) => setRejectionReasonInput(e.target.value)}
                  placeholder="مثال: إيصال التحويل غير واضح، أو لم يصل المبلغ المطلوب..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/20 text-white text-xs focus:outline-none focus:border-rose-400 transition resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectTargetBooking(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg transition cursor-pointer"
                >
                  تأكيد الرفض وإرسال البريد
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lightbox Modal for Full Receipt View */}
        {selectedLightboxImage && (
          <div
            onClick={() => setSelectedLightboxImage(null)}
            className="fixed inset-0 z-[60] bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200"
          >
            <button
              onClick={() => setSelectedLightboxImage(null)}
              className="absolute top-4 left-4 p-2.5 rounded-full bg-white/10 hover:bg-white/25 text-white transition cursor-pointer z-10"
              title="إغلاق"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="relative max-w-4xl max-h-[85vh] flex flex-col items-center">
              <img
                src={selectedLightboxImage}
                alt="إيصال السداد بالحجم الكامل"
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[82vh] rounded-2xl object-contain border border-white/20 shadow-2xl"
              />
              <span className="mt-3 text-xs text-[#DCE6F2] bg-black/60 px-4 py-1.5 rounded-full border border-white/10">
                إيصال سداد الرسوم المرفق من صاحب الحجز
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
