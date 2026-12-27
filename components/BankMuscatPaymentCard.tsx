"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Landmark,
  Maximize2,
  QrCode,
  Smartphone,
} from "lucide-react";

export const BANK_MUSCAT_DETAILS = {
  bankNameAr: "بنك مسقط",
  bankNameEn: "Bank Muscat",
  accountName: "JAMAA AL HAQ",
  accountNumber: "2783980000013299",
  qrImageSrc: "/bank-muscat-qr.png",
  qrDownloadFilename: "bank-muscat-qr.png",
} as const;

type CopiedField = "accountNumber" | "accountName" | null;

interface BankMuscatPaymentCardProps {
  /** Optional formatted amount to display (e.g. "60 ر.ع") */
  amountLabel?: string;
  /** Optional click handler to open the QR image in a lightbox */
  onZoomQr?: (imageSrc: string) => void;
  /** Optional contextual instructions/steps shown beneath manual bank details */
  extraContent?: React.ReactNode;
  /** Layout styling variant */
  variant?: "modal" | "section";
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function BankMuscatPaymentCard({
  amountLabel,
  onZoomQr,
  extraContent,
  variant = "section",
}: BankMuscatPaymentCardProps) {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (downloadTimerRef.current) clearTimeout(downloadTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2000);
  };

  const handleCopy = async (field: Exclude<CopiedField, null>, value: string) => {
    const copied = await copyTextToClipboard(value);
    if (!copied) {
      showToast("تعذر النسخ تلقائياً، يرجى النسخ يدوياً.");
      return;
    }

    setCopiedField(field);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedField(null);
    }, 2000);

    showToast(
      field === "accountNumber"
        ? "تم نسخ رقم الحساب بنجاح!"
        : "تم نسخ اسم الحساب بنجاح!"
    );
  };

  const handleDownloadQr = async () => {
    try {
      const response = await fetch(BANK_MUSCAT_DETAILS.qrImageSrc);
      if (!response.ok) throw new Error("Failed to fetch QR image");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = BANK_MUSCAT_DETAILS.qrDownloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const link = document.createElement("a");
      link.href = BANK_MUSCAT_DETAILS.qrImageSrc;
      link.download = BANK_MUSCAT_DETAILS.qrDownloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setDownloaded(true);
    if (downloadTimerRef.current) clearTimeout(downloadTimerRef.current);
    downloadTimerRef.current = setTimeout(() => {
      setDownloaded(false);
    }, 2000);

    showToast("تم بدء تحميل رمز QR (bank-muscat-qr.png)");
  };

  const cardSurface =
    variant === "modal"
      ? "bg-[#081222]/90 border-[#1E3A63]/90"
      : "bg-gradient-to-br from-[#0A1628]/90 via-[#081222]/90 to-[#060D1A]/95 border-[#D4AF85]/35";

  return (
    <div className="relative space-y-3 text-right" dir="rtl">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Option 1 & 2: QR Code Display + Direct Download (Desktop & Mobile) */}
        <div
          className={`md:col-span-5 rounded-2xl border p-4 flex flex-col items-center justify-between gap-3.5 text-center ${cardSurface}`}
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF85]/15 border border-[#D4AF85]/40 text-[#FFE8B8] text-[11px] font-bold">
            <QrCode className="w-3.5 h-3.5 text-[#D4AF85]" />
            <span>مسح ودفع • Scan &amp; Pay</span>
          </div>

          {/* Pure white container with generous padding so QR remains scannable in light & dark modes */}
          <div
            onClick={
              onZoomQr
                ? () => onZoomQr(BANK_MUSCAT_DETAILS.qrImageSrc)
                : undefined
            }
            role={onZoomQr ? "button" : undefined}
            tabIndex={onZoomQr ? 0 : undefined}
            onKeyDown={
              onZoomQr
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onZoomQr(BANK_MUSCAT_DETAILS.qrImageSrc);
                    }
                  }
                : undefined
            }
            title={onZoomQr ? "انقر لتكبير رمز QR" : undefined}
            className={`relative group w-full max-w-[230px] mx-auto rounded-2xl bg-white p-3 border-2 border-[#D4AF85]/80 shadow-[0_12px_30px_rgba(0,0,0,0.45)] overflow-hidden ${
              onZoomQr ? "cursor-pointer hover:scale-[1.02] transition-transform" : ""
            }`}
          >
            <img
              src={BANK_MUSCAT_DETAILS.qrImageSrc}
              alt="رمز QR لبنك مسقط - مسح ودفع - جامع الحق"
              className="w-full max-h-[250px] object-contain mx-auto rounded-lg bg-white"
            />
            {onZoomQr && (
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                <Maximize2 className="w-4 h-4 text-[#FFE8B8]" />
                <span>تكبير الرمز</span>
              </div>
            )}
          </div>

          <p className="text-xs text-[#DCE6F2] leading-relaxed">
            امسح الرمز عبر تطبيق{" "}
            <strong className="text-[#FFE8B8]">بنك مسقط</strong> للهاتف النقال
            <span className="text-[#8EA3BF]"> (Scan &amp; Pay)</span>.
          </p>

          {/* Direct QR Download Button for Mobile Users */}
          <div className="w-full space-y-2">
            <button
              type="button"
              onClick={handleDownloadQr}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold transition-all cursor-pointer active:scale-[0.98] border ${
                downloaded
                  ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                  : "bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] text-[#050B14] border-[#FFE8B8]/90 hover:brightness-105 shadow-[0_6px_18px_rgba(212,175,133,0.22)]"
              }`}
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>تم تحميل رمز QR!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  <span>حفظ / تحميل رمز QR</span>
                </>
              )}
            </button>

            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 text-[11px] text-[#9FB2CB] leading-relaxed flex items-start gap-2 text-right">
              <Smartphone className="w-3.5 h-3.5 text-[#D4AF85] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FAF7F0]">تستخدم الجوال؟</strong> احفظ
                صورة الرمز ثم ارفعها من معرض الصور داخل ميزة{" "}
                <strong className="text-[#FFE8B8]">مسح ودفع (Scan &amp; Pay)</strong>{" "}
                في تطبيق بنك مسقط.
              </span>
            </div>
          </div>
        </div>

        {/* Option 3: Manual Bank Transfer Details with One-Click Copy */}
        <div
          className={`md:col-span-7 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 ${cardSurface}`}
        >
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <div className="w-9 h-9 rounded-xl bg-[#D4AF85]/15 border border-[#D4AF85]/40 flex items-center justify-center text-[#D4AF85] shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#FAF7F0]">
                  التحويل البنكي اليدوي
                </h4>
                <p className="text-[11px] text-[#8EA3BF]">
                  انسخ بيانات الحساب للتحويل المباشر عبر تطبيقك البنكي
                </p>
              </div>
            </div>

            {amountLabel && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#DCE6F2] font-medium">
                  المبلغ المطلوب تحويله
                </span>
                <span className="text-sm sm:text-base font-black text-emerald-400 font-mono">
                  {amountLabel}
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              {/* Bank Name */}
              <div className="rounded-xl bg-[#050C18]/75 border border-[#1E3A63]/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-[#8EA3BF]">
                    البنك
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    <span className="text-xs sm:text-sm font-bold text-[#FAF7F0]">
                      {BANK_MUSCAT_DETAILS.bankNameAr}
                    </span>
                    <span
                      dir="ltr"
                      className="text-[11px] font-medium text-[#D4AF85]/90"
                    >
                      ({BANK_MUSCAT_DETAILS.bankNameEn})
                    </span>
                  </div>
                </div>
              </div>

              {/* Account Name + Copy */}
              <div className="rounded-xl bg-[#050C18]/75 border border-[#1E3A63]/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-[#8EA3BF]">
                    اسم الحساب
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block text-xs sm:text-sm font-bold text-[#FAF7F0] tracking-wide mt-0.5 select-all"
                  >
                    {BANK_MUSCAT_DETAILS.accountName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("accountName", BANK_MUSCAT_DETAILS.accountName)
                  }
                  aria-label="نسخ اسم الحساب"
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer active:scale-95 border ${
                    copiedField === "accountName"
                      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                      : "bg-white/[0.06] hover:bg-[#D4AF85]/20 border-white/15 hover:border-[#D4AF85]/60 text-[#FAF7F0] hover:text-[#FFE8B8]"
                  }`}
                >
                  {copiedField === "accountName" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم النسخ!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>

              {/* Account Number + Prominent Copy */}
              <div className="rounded-xl bg-[#050C18]/90 border border-[#D4AF85]/45 px-3.5 py-3 flex items-center justify-between gap-3 shadow-inner">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-[#D4AF85]">
                    رقم الحساب
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block text-sm sm:text-base font-black font-mono text-[#FFE8B8] tracking-wider mt-0.5 select-all break-all"
                  >
                    {BANK_MUSCAT_DETAILS.accountNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      "accountNumber",
                      BANK_MUSCAT_DETAILS.accountNumber
                    )
                  }
                  aria-label="نسخ رقم الحساب"
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                    copiedField === "accountNumber"
                      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                      : "bg-[#D4AF85]/20 hover:bg-[#D4AF85]/30 border-[#D4AF85]/60 text-[#FFE8B8]"
                  }`}
                >
                  {copiedField === "accountNumber" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم النسخ!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {extraContent && (
            <div className="pt-3 border-t border-white/10">{extraContent}</div>
          )}
        </div>
      </div>

      {/* Confirmation Toast (auto-dismisses after 2 seconds) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 text-xs font-bold text-emerald-200 shadow-lg"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
