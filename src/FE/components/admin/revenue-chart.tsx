import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { Appointment } from "@/FE/types";
import { formatVND, todayVN } from "@/FE/lib/format";
import { useAdminAppointments } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  ErrorBlock,
  FilterSelect,
  LoadingBlock,
  Panel,
  Segmented,
  fieldClass,
} from "@/FE/components/admin/admin-ui";

/**
 * Biểu đồ đường doanh thu: theo giờ trong một ngày, theo ngày trong một khoảng, hoặc theo tháng trong một năm.
 * Doanh thu = tổng tiền các lịch hẹn ĐÃ THANH TOÁN, không tính lịch đã huỷ, tính theo ngày giờ khám
 * (cùng cách tính với thẻ "Doanh thu tháng này").
 */

type Mode = "hour" | "day" | "month";
type DayRange = "7" | "30" | "this-month" | "last-month";

/** API danh sách lịch hẹn của admin trả tối đa 200 dòng mỗi lần (backend đặt sẵn) */
const API_LIMIT = 200;

type Point = { key: string; label: string; full: string; revenue: number; count: number };

const pad = (n: number) => String(n).padStart(2, "0");

/** Cộng/trừ ngày trên chuỗi YYYY-MM-DD, tính bằng UTC để không lệch múi giờ */
function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

function lastDayOfMonth(year: number, month: number): string {
  // month: 1-12; ngày 0 của tháng sau là ngày cuối tháng này
  const d = new Date(Date.UTC(year, month, 0));
  return d.toISOString().slice(0, 10);
}

function dayRangeOf(range: DayRange, today: string): { from: string; to: string } {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  switch (range) {
    case "7":
      return { from: addDays(today, -6), to: today };
    case "30":
      return { from: addDays(today, -29), to: today };
    case "this-month":
      return { from: `${today.slice(0, 8)}01`, to: lastDayOfMonth(y, m) };
    case "last-month": {
      const py = m === 1 ? y - 1 : y;
      const pm = m === 1 ? 12 : m - 1;
      return { from: `${py}-${pad(pm)}-01`, to: lastDayOfMonth(py, pm) };
    }
  }
}

const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const fullDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Trục tung gọn: 1,2 tr · 500 N */
function compactVND(v: number): string {
  if (v >= 1_000_000)
    return `${(v / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
  if (v >= 1_000) return `${Math.round(v / 1_000).toLocaleString("vi-VN")} N`;
  return String(v);
}

/** Gom lịch đã thanh toán vào từng mốc (giờ / ngày / tháng); mốc không có doanh thu vẫn hiện bằng 0 */
function buildPoints(
  appts: Appointment[],
  mode: Mode,
  period: { from: string; to: string; year: number },
): Point[] {
  const paid = appts.filter((a) => a.payment_status === "PAID" && a.status !== "CANCELLED");

  let points: Point[];
  let keyOf: (startAt: string) => string;
  if (mode === "hour") {
    const hours = paid.map((a) => Number(a.start_at.slice(11, 13)));
    // Giờ làm việc của phòng khám nằm trong 7h-21h; có lịch ngoài khung thì nới ra
    const first = Math.min(7, ...hours);
    const last = Math.max(21, ...hours);
    points = [];
    for (let h = first; h <= last; h++)
      points.push({ key: pad(h), label: `${h}h`, full: `${h}:00 - ${h}:59`, revenue: 0, count: 0 });
    keyOf = (s) => s.slice(11, 13);
  } else if (mode === "day") {
    points = daysBetween(period.from, period.to).map((d) => ({
      key: d,
      label: shortDate(d),
      full: fullDate(d),
      revenue: 0,
      count: 0,
    }));
    keyOf = (s) => s.slice(0, 10);
  } else {
    points = Array.from({ length: 12 }, (_, i) => ({
      key: `${period.year}-${pad(i + 1)}`,
      label: `T${i + 1}`,
      full: `Tháng ${i + 1}/${period.year}`,
      revenue: 0,
      count: 0,
    }));
    keyOf = (s) => s.slice(0, 7);
  }

  const byKey = new Map(points.map((p) => [p.key, p]));
  for (const a of paid) {
    const p = byKey.get(keyOf(a.start_at));
    if (!p) continue;
    p.revenue += a.total_amount;
    p.count += 1;
  }
  return points;
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  const p = payload?.[0]?.payload as Point | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-2 text-sm shadow-lg">
      <p className="font-semibold">{p.full}</p>
      <p className="tabular-nums">{formatVND(p.revenue)}</p>
      <p className="text-xs text-muted-foreground">{p.count} lịch đã thanh toán</p>
    </div>
  );
}

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RevenueChart() {
  const today = todayVN();
  const thisYear = Number(today.slice(0, 4));
  const [mode, setMode] = useState<Mode>("day");
  const [day, setDay] = useState(today);
  const [dayRange, setDayRange] = useState<DayRange>("30");
  const [year, setYear] = useState(String(thisYear));

  const period = useMemo(() => {
    if (mode === "hour") return { from: day, to: day, year: Number(day.slice(0, 4)) };
    if (mode === "day") return { ...dayRangeOf(dayRange, today), year: thisYear };
    return { from: `${year}-01-01`, to: `${year}-12-31`, year: Number(year) };
  }, [mode, day, dayRange, year, today, thisYear]);

  const query = useAdminAppointments({ from: period.from, to: period.to });
  const appts = useMemo(() => query.data ?? [], [query.data]);
  const points = useMemo(() => buildPoints(appts, mode, period), [appts, mode, period]);

  const total = points.reduce((s, p) => s + p.revenue, 0);
  const count = points.reduce((s, p) => s + p.count, 0);
  const peak = points.reduce<Point | null>(
    (best, p) => (!best || p.revenue > best.revenue ? p : best),
    null,
  );
  const capped = appts.length >= API_LIMIT;
  const animate = !reduceMotion();

  const years = [thisYear, thisYear - 1, thisYear - 2].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));

  return (
    <Panel
      title="Doanh thu"
      action={
        <Segmented
          label="Xem doanh thu theo"
          value={mode}
          onChange={setMode}
          options={[
            { value: "hour", label: "Theo giờ" },
            { value: "day", label: "Theo ngày" },
            { value: "month", label: "Theo tháng" },
          ]}
        />
      }
    >
      {/* Bộ lọc thời gian theo cách xem đang chọn */}
      <div className="flex flex-wrap items-center gap-4">
        {mode === "hour" && (
          <label className="flex items-center gap-2">
            <span className="text-sm font-semibold text-muted-foreground">Ngày</span>
            <input
              type="date"
              value={day}
              max={addDays(today, 365)}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className={cn(fieldClass, "w-48")}
            />
          </label>
        )}
        {mode === "day" && (
          <FilterSelect
            label="Khoảng thời gian"
            className="min-w-[280px]"
            value={dayRange}
            onChange={setDayRange}
            options={[
              { value: "7", label: "7 ngày gần nhất" },
              { value: "30", label: "30 ngày gần nhất" },
              { value: "this-month", label: "Tháng này" },
              { value: "last-month", label: "Tháng trước" },
            ]}
          />
        )}
        {mode === "month" && (
          <FilterSelect
            label="Năm"
            className="min-w-[200px]"
            value={year}
            onChange={setYear}
            options={years}
          />
        )}
        <span className="text-sm text-muted-foreground tabular-nums">
          {mode === "hour"
            ? fullDate(period.from)
            : `${fullDate(period.from)} - ${fullDate(period.to)}`}
        </span>
      </div>

      {query.isLoading ? (
        <LoadingBlock label="Đang tính doanh thu…" />
      ) : query.isError ? (
        <ErrorBlock onRetry={() => void query.refetch()} />
      ) : (
        <>
          {/* Số tổng của khoảng đang xem */}
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted-foreground">Tổng doanh thu</dt>
              <dd className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums">
                {formatVND(total)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Lịch hẹn đã thanh toán</dt>
              <dd className="font-display text-[28px] font-bold leading-tight tabular-nums">
                {count}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">
                {mode === "hour" ? "Khung giờ" : mode === "day" ? "Ngày" : "Tháng"} cao nhất
              </dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {peak && peak.revenue > 0 ? `${peak.full} · ${formatVND(peak.revenue)}` : "—"}
              </dd>
            </div>
          </dl>

          {total === 0 ? (
            <div className="mt-6 grid h-64 place-items-center rounded-xl border border-dashed border-border text-center">
              <div>
                <TrendingUp className="mx-auto size-6 text-muted-foreground" aria-hidden />
                <p className="mt-2 font-semibold">Chưa có doanh thu trong khoảng này</p>
                <p className="text-sm text-muted-foreground">Chọn khoảng thời gian khác để xem.</p>
              </div>
            </div>
          ) : (
            <div
              className="mt-6 h-72"
              role="img"
              aria-label={`Biểu đồ đường doanh thu, tổng ${formatVND(total)}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-border)" }}
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
                    interval="preserveStartEnd"
                    minTickGap={16}
                  />
                  <YAxis
                    width={56}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
                    tickFormatter={compactVND}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ stroke: "var(--color-muted-foreground)", strokeDasharray: "4 4" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Doanh thu"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    dot={
                      points.length <= 31
                        ? { r: 3, fill: "var(--color-primary)", strokeWidth: 0 }
                        : false
                    }
                    activeDot={{ r: 5, stroke: "var(--color-card)", strokeWidth: 2 }}
                    isAnimationActive={animate}
                    animationDuration={600}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {capped && (
            <p className="mt-4 text-sm text-warning">
              Khoảng này có từ {API_LIMIT} lịch hẹn trở lên, máy chủ chỉ trả về {API_LIMIT} lịch gần
              nhất nên số liệu có thể thiếu. Chọn khoảng ngắn hơn để xem chính xác.
            </p>
          )}

          {/* Bảng số liệu cho người dùng trình đọc màn hình hoặc cần số chính xác */}
          {total > 0 && (
            <details className="mt-4 text-sm">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Xem số liệu dạng bảng
              </summary>
              <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-border">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-secondary">
                      <th className="px-4 py-2 font-semibold">Thời gian</th>
                      <th className="px-4 py-2 text-right font-semibold">Số lịch</th>
                      <th className="px-4 py-2 text-right font-semibold">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {points
                      .filter((p) => p.revenue > 0)
                      .map((p) => (
                        <tr key={p.key} className="border-t border-border">
                          <td className="px-4 py-2">{p.full}</td>
                          <td className="px-4 py-2 text-right tabular-nums">{p.count}</td>
                          <td className="px-4 py-2 text-right tabular-nums">
                            {formatVND(p.revenue)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}
    </Panel>
  );
}
