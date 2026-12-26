"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { Building2, CheckCircle2, Clock, Sparkles, ArrowRight } from "lucide-react";

type ProjectCategory = "completed" | "current" | "future";

const PROJECT_TABS: {
  id: ProjectCategory;
  label: string;
  subtitle: string;
  emptyText: string;
  icon: React.ComponentType<{ className?: string }>;
  projects: { title: string }[];
}[] = [
  {
    id: "completed",
    label: "المشاريع المنجزة",
    subtitle: "مبادرات وأعمال تم إتمامها بفضل الله ثم بتعاون أهل الخير.",
    emptyText: "سيتم عرض تفاصيل المشاريع المنجزة هنا قريباً.",
    icon: CheckCircle2,
    projects: [{ title: "سكن معلمي القرآن الكريم" }],
  },
  {
    id: "current",
    label: "المشاريع الحالية",
    subtitle: "المشاريع القائمة حالياً التي يجري العمل على تنفيذها.",
    emptyText: "سيتم عرض تفاصيل المشاريع الحالية هنا قريباً.",
    icon: Clock,
    projects: [{ title: "السكن الداخلي لطلبة مدرسة القرآن الكريم" }],
  },
  {
    id: "future",
    label: "المشاريع المستقبلية",
    subtitle: "بإذن الله وتوفيقه، وعند توفر السيولة المالية والمساهمات الكريمة، تم التخطيط لاستكمال مسيرة البناء بمشاريع تخدم أجيال الحاضر والمستقبل:",
    emptyText: "سيتم عرض تفاصيل المشاريع المستقبلية هنا قريباً.",
    icon: Sparkles,
    projects: [
      { title: "إنشاء مدرسة القرآن الكريم من دورين (الدور الأرضي للبنات والعلوي للبنين)" },
      { title: "إنشاء مكتبة عامة زاخرة بأمهات الكتب ومراجع العلم" },
      { title: "إنشاء محلات تجارية إضافية لتعزيز الوقف الخيري" },
      { title: "إنشاء وحدات سكنية لأئمة الجامع" },
      { title: "توسعة الجامع بإنشاء قاعة طعام تحت الأرض ودور أرضي وعلوي فوقها" },
    ],
  },
];

export default function ProjectsPage() {
  const [activeTab, setActiveTab] = useState<ProjectCategory>("completed");

  const currentTab = PROJECT_TABS.find((tab) => tab.id === activeTab) ?? PROJECT_TABS[0];
  const ActiveIcon = currentTab.icon;

  return (
    <div className="min-h-screen bg-[#050A14] text-[#FAF7F0] flex flex-col font-sans text-right selection:bg-[#D4AF85] selection:text-[#050B14]">
      <Navbar />

      {/* Header Banner */}
      <section className="relative py-10 lg:py-14 bg-gradient-to-b from-[#0A1628] via-[#070F1E] to-[#050A14] border-b border-[#1E3A63]/60 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0D1A2D] border border-[#1E3A63] text-[#D4AF85] text-xs font-bold mb-3 shadow-[0_0_15px_rgba(212,175,133,0.15)]">
            <Building2 className="w-4 h-4 text-[#D4AF85]" />
            <span>جامع الحق • معاً نصنع الأثر</span>
          </div>

          <div>
            <h1 className="text-3xl sm:text-5xl font-black font-aref bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] bg-clip-text text-transparent inline-block px-4 pt-2 pb-4 leading-[1.45] mb-2 drop-shadow-md">
              مشاريع الجامع
            </h1>
          </div>

          <p className="text-[#8A9BB3] text-xs sm:text-base max-w-2xl mx-auto leading-relaxed">
            استعرض مسيرة العطاء والتطوير في جامع الحق عبر المشاريع المنجزة والحالية والمستقبلية.
          </p>

          {/* 3 Category Buttons */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto">
            {PROJECT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-2.5 px-5 py-4 rounded-2xl border font-bold text-sm sm:text-base transition-all cursor-pointer active:scale-[0.98] ${
                    isActive
                      ? "bg-gradient-to-l from-[#C59B63] via-[#FFE8B8] to-[#D4AF85] text-[#050B14] border-[#FFE8B8] shadow-[0_8px_25px_rgba(212,175,133,0.3)]"
                      : "bg-[#0D1A2D] text-[#FAF7F0] border-[#1E3A63] hover:border-[#D4AF85]/70 hover:bg-[#122849]/70"
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-[#050B14]" : "text-[#D4AF85]"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Category Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="rounded-3xl bg-gradient-to-b from-[#0D1A2D] to-[#070F1E] border border-[#1E3A63] p-6 sm:p-10 text-center shadow-[0_15px_40px_rgba(0,0,0,0.45)]">
          <div className="w-14 h-14 rounded-2xl bg-[#050C18] border border-[#1E3A63] flex items-center justify-center text-[#D4AF85] mx-auto mb-4">
            <ActiveIcon className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#FAF7F0] mb-2">
            {currentTab.label}
          </h2>
          <p className="text-xs sm:text-sm text-[#8EA3BF] max-w-xl mx-auto mb-6">
            {currentTab.subtitle}
          </p>

          {currentTab.projects.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 max-w-2xl mx-auto text-right">
              {currentTab.projects.map((project) => (
                <div
                  key={project.title}
                  className="rounded-2xl bg-[#050C18]/80 border border-[#D4AF85]/40 p-5 sm:p-6 flex items-center gap-4 shadow-md"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#0D1A2D] border border-[#D4AF85]/40 flex items-center justify-center text-[#D4AF85] shrink-0">
                    <ActiveIcon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#FAF7F0]">
                    {project.title}
                  </h3>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#050C18]/70 border border-dashed border-[#1E3A63] py-10 px-4">
              <p className="text-sm text-[#8A9BB3]">{currentTab.emptyText}</p>
            </div>
          )}

          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#D4AF85] hover:text-[#FFE8B8] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى الرئيسية</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
