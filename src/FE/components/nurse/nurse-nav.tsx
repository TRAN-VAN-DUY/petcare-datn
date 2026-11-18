import {
  ArrowRight,
  BriefcaseMedical,
  CalendarDays,
  House,
  MessagesSquare,
  PawPrint,
  Wallet,
} from "lucide-react";

/** "profile" mở từ menu tài khoản trên thanh trên, không có trong menu bên trái */
export type NurseTab =
  "home" | "appointments" | "schedule" | "payment" | "records" | "chats" | "profile";

const navItems: { key: NurseTab; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "schedule", label: "Lịch làm việc bác sĩ", icon: CalendarDays },
  { key: "payment", label: "Thanh toán tại quầy", icon: Wallet },
  { key: "records", label: "Hồ sơ bệnh án", icon: PawPrint },
  { key: "chats", label: "Tư vấn khách", icon: MessagesSquare },
];

/** Menu bên trái của cổng y tá (cuộn ngang trên mobile) */
export function NurseNav({
  active,
  onChange,
}: {
  active: NurseTab;
  onChange: (tab: NurseTab) => void;
}) {
  return (
    <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-card p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {navItems.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-current={active === key ? "page" : undefined}
            className={[
              "flex min-h-11 shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-2xl border px-3 py-3 text-left text-sm font-medium cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:w-full lg:shrink",
              active === key
                ? "border-teal-200 bg-accent text-teal-900 shadow-[0_8px_18px_rgba(13,148,136,0.10)]"
                : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-secondary hover:text-slate-950",
            ].join(" ")}
          >
            <span className="flex items-center gap-3">
              <span className={active === key ? "text-teal-700" : "text-slate-600"}>
                <Icon className="size-4" />
              </span>
              {label}
            </span>
            <ArrowRight className="hidden size-4 opacity-70 lg:block" />
          </button>
        ))}
      </nav>
    </aside>
  );
}
