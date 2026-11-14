import React from "react";
import { CheckCircle2, XCircle, ShieldAlert } from "lucide-react";
import { PendingAction } from "../api/client";

interface ConfirmCardProps {
  pending: PendingAction;
  loading: boolean;
  onConfirm: (approved: boolean) => void;
}

export const ConfirmCard: React.FC<ConfirmCardProps> = ({
  pending,
  loading,
  onConfirm,
}) => {
  const s = pending.summary || {};

  return (
    <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50/90 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm mb-2">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
        <span>{pending.title} (Human-in-the-loop Confirmation)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-white rounded-lg p-3 border border-amber-200 text-slate-700 mb-3">
        {pending.action_type === "create_booking" && (
          <>
            <div>
              <span className="text-slate-500">Tài nguyên:</span>{" "}
              <strong className="text-slate-900">{s.resource_name}</strong>
            </div>
            <div>
              <span className="text-slate-500">Ngày sử dụng:</span>{" "}
              <strong className="text-slate-900">{s.date}</strong>
            </div>
            <div>
              <span className="text-slate-500">Khung giờ:</span>{" "}
              <strong className="text-emerald-700">
                {s.start_time} – {s.end_time} ({s.duration_min} phút)
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Căn hộ / Số người:</span>{" "}
              <strong>
                {s.apartment_code} ({s.participants} người)
              </strong>
            </div>
            {s.fee_note && (
              <div className="sm:col-span-2 text-slate-600">
                <span className="text-slate-500">Biểu phí mô phỏng:</span> {s.fee_note}
              </div>
            )}
          </>
        )}

        {pending.action_type === "cancel_booking" && (
          <>
            <div>
              <span className="text-slate-500">Mã đặt chỗ:</span>{" "}
              <strong className="text-rose-700">{s.code}</strong>
            </div>
            <div>
              <span className="text-slate-500">Tài nguyên:</span>{" "}
              <strong>{s.resource_name}</strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Thời gian:</span>{" "}
              <strong>
                {s.start_time} – {s.end_time} ngày {s.date}
              </strong>
            </div>
          </>
        )}

        {pending.action_type === "create_ticket" && (
          <>
            <div>
              <span className="text-slate-500">Phân loại AI gợi ý:</span>{" "}
              <strong className=" uppercase text-indigo-700">
                {s.category_label_vi} ({s.category})
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Mức ưu tiên gợi ý:</span>{" "}
              <strong className="uppercase text-amber-700">
                {s.priority_label_vi} ({s.priority})
              </strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Vị trí:</span>{" "}
              <strong>{s.location}</strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Mô tả sự cố:</span>{" "}
              <span>{s.description}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => onConfirm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Xác nhận thực hiện
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => onConfirm(false)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          <XCircle className="w-4 h-4 text-rose-500" />
          Hủy bỏ
        </button>
      </div>
    </div>
  );
};

