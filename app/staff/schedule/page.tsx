"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { m } from "framer-motion";
import { ChevronLeft, ChevronRight, AlertCircle, CalendarX } from "lucide-react";

interface ScheduleItem {
  id: string;
  date: string;
  isOnLeave: boolean;
  shiftTemplate: {
    shiftName: string;
    startTime: string;
    endTime: string;
  };
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
} as const;

const WEEKDAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Local calendar date (not UTC) formatted as YYYY-MM-DD, matching the
// UTC-midnight keys the schedule API expects and returns.
function toDateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function StaffSchedulePage() {
  const router = useRouter();
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMonthSchedule();
  }, [viewDate]);

  const fetchMonthSchedule = async () => {
    try {
      setLoading(true);
      setError(null);
      const year = viewDate.getFullYear();
      const month = viewDate.getMonth();
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      const res = await fetch(
        `/api/staff/schedule/list?startDate=${toDateKey(start)}&endDate=${toDateKey(end)}`
      );
      if (!res.ok) throw new Error("Gagal memuat jadwal");
      const data = await res.json();
      setSchedules(data.schedules || []);
    } catch (err: any) {
      console.error("Failed to fetch month schedule:", err);
      setError(err.message || "Gagal memuat jadwal");
    } finally {
      setLoading(false);
    }
  };

  const scheduleMap = new Map(schedules.map((s) => [s.date.slice(0, 10), s]));
  const todayKey = toDateKey(new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = firstDay.getDay(); // 0 = Sunday

  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const goToPrevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const goToNextMonth = () => setViewDate(new Date(year, month + 1, 1));

  if (loading) {
    return (
      <div className="px-4 pt-2 pb-4">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-slate-200 rounded-2xl w-2/3" />
          <div className="h-10 bg-slate-200 rounded-2xl" />
          <div className="h-80 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 pt-2 pb-4">
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
          <p className="text-red-800 font-medium mb-2">Gagal Memuat Jadwal</p>
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={fetchMonthSchedule}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-2xl active:scale-[0.98] transition-transform duration-150"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <m.div
      className="px-4 pt-2 pb-4 space-y-4"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <m.div variants={itemVariants} className="flex items-center gap-2">
        <button onClick={() => router.push("/staff/dashboard")} className="text-slate-400">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Jadwal Saya</h1>
          <p className="text-sm text-slate-400 mt-0.5">Kalender shift bulanan</p>
        </div>
      </m.div>

      {/* Month Navigation */}
      <m.div
        variants={itemVariants}
        className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.06)] p-2 flex items-center justify-between"
      >
        <button
          onClick={goToPrevMonth}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 active:scale-[0.9] transition-transform duration-150"
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <p className="text-sm font-semibold text-slate-900">
          {viewDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
        </p>
        <button
          onClick={goToNextMonth}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 active:scale-[0.9] transition-transform duration-150"
          aria-label="Bulan berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </m.div>

      {/* Calendar Grid */}
      <m.div
        variants={itemVariants}
        className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.06)] p-3"
      >
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="text-center text-[10px] font-medium text-slate-400 py-1"
            >
              {label}
            </div>
          ))}

          {cells.map((date, index) => {
            if (!date) return <div key={`blank-${index}`} />;

            const key = toDateKey(date);
            const entry = scheduleMap.get(key);
            const isToday = key === todayKey;

            const cellBg = entry?.isOnLeave
              ? "bg-amber-50"
              : entry
              ? "bg-blue-50"
              : "bg-slate-50";
            const numberColor = entry?.isOnLeave
              ? "text-amber-700"
              : entry
              ? "text-blue-700"
              : "text-slate-400";

            return (
              <div
                key={key}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 px-0.5 ${cellBg} ${
                  isToday ? "ring-2 ring-blue-500" : ""
                }`}
              >
                <span className={`text-xs font-semibold ${numberColor}`}>
                  {date.getDate()}
                </span>
                {entry?.isOnLeave ? (
                  <span className="text-[8px] font-semibold text-amber-600 leading-none">
                    Cuti
                  </span>
                ) : entry ? (
                  <span className="text-[8px] font-semibold text-blue-600 leading-none truncate w-full text-center">
                    {entry.shiftTemplate.shiftName}
                  </span>
                ) : (
                  <span className="text-[8px] text-slate-300 leading-none">OFF</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-slate-50">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-blue-50 border border-blue-200" />
            <span className="text-[10px] text-slate-400">Ada Jadwal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-amber-50 border border-amber-200" />
            <span className="text-[10px] text-slate-400">Cuti</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-slate-50 border border-slate-200" />
            <span className="text-[10px] text-slate-400">OFF</span>
          </div>
        </div>
      </m.div>

      {/* Empty state when the visible month has no schedule at all */}
      {schedules.length === 0 && (
        <m.div
          variants={itemVariants}
          className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.06)] p-6 text-center"
        >
          <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-2">
            <CalendarX className="w-6 h-6 text-slate-300" />
          </div>
          <p className="text-sm font-medium text-slate-900">Belum ada jadwal</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Tidak ada jadwal yang dibuat untuk bulan ini
          </p>
        </m.div>
      )}
    </m.div>
  );
}
