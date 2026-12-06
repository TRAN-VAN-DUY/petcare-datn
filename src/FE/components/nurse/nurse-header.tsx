import { LogOut, Stethoscope, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { NurseNotificationBell } from "@/FE/components/nurse/nurse-notification-bell";
import type { AuthUser } from "@/FE/types";

/** Thanh trên cùng của cổng y tá: logo, chuông thông báo, menu tài khoản */
export function NurseHeader({
  user,
  onOpenProfile,
  onSignOut,
  onOpenAppointment,
}: {
  user: AuthUser;
  onOpenProfile: () => void;
  onSignOut: () => void;
  onOpenAppointment?: ((appointmentId: number) => void) | undefined;
}) {
  const nurseName = user.fullName?.trim() ?? "";
  const nurseDisplayName = nurseName ? `Y tá ${nurseName}` : "Y tá";
  const nurseInitials =
    nurseName
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "YT";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-card/90 backdrop-blur">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Stethoscope className="size-4" />
          </div>
          <div>
            <p className="font-display text-base font-semibold leading-none tracking-tight text-slate-950">
              PetCare Clinic
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-600">
              Nurse portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NurseNotificationBell onOpenAppointment={onOpenAppointment} />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Mở menu tài khoản y tá"
                className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="size-10 rounded-full object-cover shadow-sm"
                  />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white shadow-sm">
                    {nurseInitials}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">{nurseDisplayName}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer" onSelect={onOpenProfile}>
                <UserRound className="mr-2 size-4" />
                Thông tin cá nhân
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onSelect={onSignOut}>
                <LogOut className="mr-2 size-4" />
                Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
