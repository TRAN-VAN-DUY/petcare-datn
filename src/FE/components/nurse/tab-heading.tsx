/** Thẻ tiêu đề đầu mỗi tab của cổng y tá */
export function NurseTabHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
      <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h2>
    </div>
  );
}
