import { ArrowRight, BriefcaseMedical, CalendarDays, House, PawPrint } from "lucide-react";
import { CountUp } from "@/FE/components/doctor/count-up";
import { type TabKey } from "@/FE/components/doctor/doctor-portal-model";

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "schedule", label: "Lịch làm việc", icon: CalendarDays },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "pets", label: "Hồ sơ thú cưng", icon: PawPrint },
];

// Cột bên trái: menu các tab, thẻ "Hôm nay" và đường chạy của mèo trang trí.
export function DoctorSidebar({
  activeTab,
  onSelectTab,
  todayCount,
  waitingCount,
}: {
  activeTab: TabKey;
  onSelectTab: (key: TabKey) => void;
  todayCount: number;
  waitingCount: number;
}) {
  return (
    <div className="flex w-full shrink-0 flex-col lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
      <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overflow-x-hidden">
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              className={[
                "flex min-h-11 shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-2xl border px-3 py-3 text-left text-sm font-medium cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:w-full lg:shrink",
                activeTab === key
                  ? "border-teal-200 bg-teal-50 text-teal-900 shadow-[0_8px_18px_rgba(13,148,136,0.10)]"
                  : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950",
              ].join(" ")}
            >
              <span className="flex items-center gap-3">
                <span className={activeTab === key ? "text-teal-700" : "text-slate-600"}>
                  <Icon className="size-4" />
                </span>
                {label}
              </span>
              <ArrowRight className="hidden size-4 opacity-70 lg:block" />
            </button>
          ))}
        </nav>

        <div className="dr-side-card relative mt-5 hidden overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-emerald-50 p-4 lg:block">
          <span aria-hidden="true" className="dr-shimmer pointer-events-none absolute inset-0" />
          <div className="relative flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-800">
              Hôm nay
            </p>
            <span className="relative flex size-2.5" aria-hidden="true">
              <span className="dr-ping absolute inline-flex size-full rounded-full bg-emerald-400" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
          </div>
          <div className="relative mt-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-3xl font-bold text-slate-950">
                <CountUp value={todayCount} />
              </p>
              <p className="text-xs text-slate-700">lịch khám trong ngày</p>
            </div>
            <PawPrint aria-hidden="true" className="dr-float size-10 text-teal-600/70" />
          </div>
          <p className="relative mt-3 text-xs text-slate-700">
            Đang chờ khám: <span className="font-semibold text-slate-950">{waitingCount}</span>
          </p>
        </div>
      </aside>
      {/* Đường chạy của mèo: bám theo thẻ menu, nằm dưới menu, sau nội dung. */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative mt-4 h-20 overflow-hidden lg:absolute lg:inset-x-0 lg:top-full lg:mt-0 lg:h-28 lg:-z-10"
      >
        <div className="absolute inset-x-0 bottom-7 h-px bg-slate-300/70" />
        <div className="dr-roam absolute bottom-8 left-0 text-slate-400/80">
          <svg
            viewBox="0 0 96 72"
            width={96}
            height={72}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dr-hop"
          >
            {/* đuôi */}
            <path d="M70 50 C88 50 90 34 82 28" />
            {/* thân */}
            <path d="M22 52 C18 38 28 28 46 28 C62 28 72 38 70 52" />
            {/* đầu và tai */}
            <path d="M26 34 L22 14 L36 24 C40 23 46 23 50 24 L62 14 L60 34" />
            <path d="M26 34 C26 26 34 22 44 22 C54 22 60 26 60 34 C60 42 52 46 44 46 C34 46 26 42 26 34 Z" />
            {/* mắt và mũi */}
            <path d="M36 35 L38 35 M50 35 L52 35" strokeWidth={2.4} />
            <path d="M43 40 L45 40" />
            {/* chân */}
            <path d="M30 52 L30 66 M40 52 L40 66 M56 52 L56 66 M64 52 L64 66" />
          </svg>
        </div>
      </div>
    </div>
  );
}
