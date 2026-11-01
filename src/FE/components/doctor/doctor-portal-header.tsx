import { LogOut, Stethoscope, UserRoundCheck } from "lucide-react";
import { DoctorNotificationBell } from "@/FE/components/doctor/doctor-notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";

// Thanh trên cùng của cổng bác sĩ: tên phòng khám, chuông thông báo, menu tài khoản.
export function DoctorPortalHeader({
  doctorFullName,
  doctorAvatar,
  onOpenProfile,
  onSignOut,
}: {
  doctorFullName: string;
  doctorAvatar: string;
  onOpenProfile: () => void;
  onSignOut: () => void;
}) {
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
              Doctor portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <DoctorNotificationBell />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Mở menu tài khoản bác sĩ"
                className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <img
                  src={doctorAvatar}
                  alt=""
                  width={40}
                  height={40}
                  loading="lazy"
                  className="size-10 rounded-full object-cover shadow-sm"
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">BS. {doctorFullName}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer" onSelect={onOpenProfile}>
                <UserRoundCheck className="mr-2 size-4" />
                Thông tin cá nhân
              </DropdownMenuItem>
              <DropdownMenuSeparator />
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
