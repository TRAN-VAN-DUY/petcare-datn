import { Eye } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/FE/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { type MedicalRecordRow } from "@/FE/types";
import { formatDateTimeVi } from "@/FE/lib/staff-format";

const RecordField = ({
  label,
  value,
  fullWidth,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
}) => (
  <div className={fullWidth ? "sm:col-span-2" : undefined}>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
    <p className="mt-1 whitespace-pre-line text-sm text-slate-900">{value}</p>
  </div>
);

// Thẻ "Hồ sơ khám trước đây" của bé cưng, bấm con mắt để xem chi tiết từng lần khám.
export function PastRecords({ history }: { history: MedicalRecordRow[] }) {
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecordRow | null>(null);

  return (
    <>
      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader>
          <CardTitle className="text-xl text-slate-950">Hồ sơ khám trước đây</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-800">
          {history.length > 0 ? (
            history.map((record) => (
              <div
                key={record.id}
                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 pr-20"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-950">
                    {formatDateTimeVi(record.start_at)}
                  </p>
                  <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                    Hoàn tất
                  </Badge>
                  <button
                    type="button"
                    aria-label="Xem hồ sơ khám chi tiết"
                    title="Xem chi tiết"
                    onClick={() => setSelectedRecord(record)}
                    className="absolute right-4 top-1/2 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-900 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <Eye className="size-5" />
                  </button>
                </div>
                <p className="mt-2">
                  <span className="font-medium">Tình trạng:</span>{" "}
                  {record.health_status || "Chưa ghi"}
                </p>
                <p className="mt-1 whitespace-pre-line">
                  <span className="font-medium">Ghi chú bác sĩ:</span> {record.notes || "Chưa ghi"}
                </p>
              </div>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center">
              Thú cưng này chưa có hồ sơ khám trước đây.
            </p>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selectedRecord !== null}
        onOpenChange={(open) => !open && setSelectedRecord(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-2xl">
          {selectedRecord && (
            <>
              <DialogHeader>
                <DialogTitle>Hồ sơ khám bệnh chi tiết</DialogTitle>
                <DialogDescription className="text-slate-700">
                  {formatDateTimeVi(selectedRecord.start_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <RecordField label="Tên thú cưng" value={selectedRecord.pet_name} />
                <RecordField
                  label="Cân nặng"
                  value={selectedRecord.weight_kg ? `${selectedRecord.weight_kg} kg` : "Chưa ghi"}
                />
                <RecordField
                  label="Tình trạng sức khỏe"
                  value={selectedRecord.health_status || "Chưa ghi"}
                  fullWidth
                />
                <RecordField
                  label="Ghi chú bác sĩ"
                  value={selectedRecord.notes || "Chưa ghi"}
                  fullWidth
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
