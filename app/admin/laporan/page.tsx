"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type ReportRow = { day: string; category: string; program: string; status: string | null; total: number };
type Period = { from: string; through: string };
type Report = { period: Period; rows: ReportRow[] };

const fields = ["category", "program", "status"] as const;
const filterLabels = { category: "Kategori", program: "Jurusan", status: "Status terkini" };
const statuses: Record<string, string> = {
  submit: "Baru", diterima: "Diterima", diproses: "Diproses", selesai: "Selesai", ditolak: "Ditolak",
};
const jakartaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
const dateLabel = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const numberLabel = new Intl.NumberFormat("id-ID");

function currentPeriod(): Period {
  const today = jakartaDate.format(new Date());
  return { from: today.slice(0, 7) + "-01", through: today };
}

function statusLabel(value: string | null) {
  return statuses[value ?? ""] ?? "Status lainnya";
}

function countBy(rows: ReportRow[], getKey: (row: ReportRow) => string) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = getKey(row);
    counts.set(key, (counts.get(key) ?? 0) + row.total);
  }
  return counts;
}

function Bars({ title, entries }: { title: string; entries: [string, number][] }) {
  const max = Math.max(1, ...entries.map(([, count]) => count));
  return (
    <section className="report-card rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {entries.length ? (
        <ul className="grid gap-3">
          {entries.map(([label, count]) => (
            <li key={label}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span>{label}</span><span className="font-semibold tabular-nums">{numberLabel.format(count)}</span>
              </div>
              <div aria-hidden="true" className="h-2 rounded-full bg-slate-700">
                <div className="h-full rounded-full bg-yellow-400" style={{ width: `${count / max * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-slate-400">Belum ada data.</p>}
    </section>
  );
}

function exportCsv(rows: ReportRow[], period: Period) {
  const header = ["Tanggal pengajuan (WIB)", "Kategori", "Jurusan", "Status terkini", "Jumlah"];
  function csvCell(value: string | number) {
    const plain = String(value);
    const escaped = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(plain) ? "'" + plain : plain;
    return '"' + escaped.replaceAll('"', '""') + '"';
  }
  const records = rows.map((row) => [row.day, row.category, row.program, statusLabel(row.status), row.total]);
  const csv = [header, ...records].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-aspirasi-${period.from}-${period.through}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportPage() {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-6xl p-6">Memuat laporan…</p>}>
      <ReportDashboard />
    </Suspense>
  );
}

function ReportDashboard() {
  const router = useRouter();
  const [period, setPeriod] = useState(currentPeriod);
  const [requested, setRequested] = useState<Period>(period);
  const [report, setReport] = useState<Report | null>(null);
  const [failure, setFailure] = useState<Period | null>(null);
  const [filters, setFilters] = useState({ category: "", program: "", status: "" });

  useEffect(() => {
    const controller = new AbortController();

    async function loadReport() {
      const { data, error } = await supabase.rpc("admin_aspiration_report", {
        p_from: requested.from, p_through: requested.through,
      }).abortSignal(controller.signal).overrideTypes<ReportRow[], { merge: false }>();

      if (controller.signal.aborted) return;
      if (error?.code === "42501") {
        router.replace("/admin/login");
        return;
      }
      if (error || !Array.isArray(data)) {
        setFailure(requested);
        return;
      }
      setReport({ period: requested, rows: data });
    }

    void loadReport();
    return () => controller.abort();
  }, [requested, router]);

  const visibleReport = report?.period === requested ? report : null;
  const reportRows = visibleReport?.rows ?? [];
  const valueFor = (row: ReportRow, field: typeof fields[number]) => field === "status" ? statusLabel(row.status) : row[field];
  const rows = reportRows.filter((row) => fields.every((field) => !filters[field] || valueFor(row, field) === filters[field]));
  const counts = countBy(rows, (row) => statusLabel(row.status));
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const closed = counts.get("Selesai") ?? 0;
  const rejected = counts.get("Ditolak") ?? 0;
  const rangeDays = (Date.parse(period.through) - Date.parse(period.from)) / 86_400_000;
  const valid = Number.isFinite(rangeDays) && rangeDays >= 0 && rangeDays <= 365;

  const firstDay = new Date(requested.from);
  const lastDay = new Date(requested.through);
  const days = (lastDay.getTime() - firstDay.getTime()) / 86_400_000;
  const daily = days <= 13;
  const weekly = !daily && days <= 62;
  const month = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric", timeZone: "UTC" });
  const bucket = (day: string) => {
    if (daily) return day;
    if (!weekly) return day.slice(0, 7);
    const week = Math.floor((Date.parse(day) - firstDay.getTime()) / (7 * 86_400_000));
    return new Date(firstDay.getTime() + week * 7 * 86_400_000).toISOString().slice(0, 10);
  };
  const timeline = countBy(rows, (row) => bucket(row.day));
  const trend: [string, number][] = [];
  if (rows.length) {
    const buckets = new Set<string>();
    for (let date = firstDay.getTime(); date <= lastDay.getTime(); date += 86_400_000) {
      buckets.add(bucket(new Date(date).toISOString().slice(0, 10)));
    }
    for (const date of buckets) {
      const label = daily || weekly ? dateLabel.format(new Date(date)) : month.format(new Date(date + "-01"));
      trend.push([label, timeline.get(date) ?? 0]);
    }
  }
  const categories = [...countBy(rows, (row) => row.category)].sort((a, b) => b[1] - a[1]);
  const programs = [...countBy(rows, (row) => row.program)].sort((a, b) => b[1] - a[1]);
  const activeFilters = fields.filter((field) => filters[field]).map((field) => `${filterLabels[field]} ${filters[field]}`);

  return (
    <main className="admin-report mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <Link href="/admin/dashboard" className="report-controls mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-yellow-300">← Dashboard Admin</Link>
        <p className="text-sm text-slate-300">AspirasiAnda · Fakultas Teknik</p>
        <h1 className="text-4xl font-bold tracking-tight">Laporan &amp; Analitik</h1>
      </header>

      <form className="report-controls mb-4 grid items-end gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) {
            setFilters({ category: "", program: "", status: "" });
            setRequested({ ...period });
          }
        }}>
        <label className="grid gap-1 text-sm">Tanggal mulai
          <input type="date" required className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={period.from} onChange={(event) => setPeriod({ ...period, from: event.target.value })} />
        </label>
        <label className="grid gap-1 text-sm">Tanggal akhir
          <input type="date" required className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={period.through} onChange={(event) => setPeriod({ ...period, through: event.target.value })} />
        </label>
        <button type="submit" disabled={!valid} className="rounded-lg bg-yellow-400 px-4 font-semibold text-slate-950 disabled:opacity-40">Tampilkan laporan</button>
        {!valid && <p className="text-sm text-red-300 sm:col-span-3">Pilih rentang tanggal berurutan, maksimal 366 hari.</p>}
      </form>

      {failure === requested ? (
        <p role="alert" className="rounded-xl border border-slate-700 p-4">Laporan gagal dimuat. Pilih Tampilkan laporan untuk mencoba lagi.</p>
      ) : !visibleReport ? (
        <p role="status" className="rounded-xl border border-slate-700 p-4">Memuat laporan…</p>
      ) : (
        <>
          <div className="report-controls mb-6 grid gap-3 sm:grid-cols-3">
            {fields.map((field) => (
              <label key={field} className="grid gap-1 text-sm">{filterLabels[field]}
                <select className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 p-2"
                  value={filters[field]} onChange={(event) => setFilters({ ...filters, [field]: event.target.value })}>
                  <option value="">Semua</option>
                  {[...new Set(reportRows.map((row) => valueFor(row, field)))].sort().map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{dateLabel.format(new Date(requested.from))} – {dateLabel.format(new Date(requested.through))} WIB</h2>
              <p className="mt-1 text-sm text-slate-300">Aspirasi yang diajukan selama periode ini, berdasarkan status saat laporan dibuka.</p>
              {activeFilters.length > 0 && <p className="mt-1 text-sm">{activeFilters.join(" · ")}</p>}
            </div>
            <div className="report-controls flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-700 px-3 text-sm font-semibold">Cetak / simpan PDF</button>
              <button type="button" disabled={!rows.length} onClick={() => exportCsv(rows, requested)} className="rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-40">Unduh CSV untuk Excel</button>
            </div>
          </div>
          <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {([["Masuk", total], ["Masih terbuka", total - closed - rejected], ["Selesai", closed], ["Ditolak", rejected]] as const).map(([label, count]) => (
              <div key={label} className="report-card rounded-xl border border-slate-800 bg-slate-900 p-3 sm:p-4">
                <dt className="text-sm">{label}</dt><dd className="mt-1 text-3xl font-bold tabular-nums text-yellow-300">{numberLabel.format(count)}</dd>
              </div>
            ))}
          </dl>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <Bars title={daily ? "Pengajuan per hari" : weekly ? "Pengajuan per 7 hari sejak awal periode" : "Pengajuan per bulan"} entries={trend} />
            <Bars title="Status terkini" entries={[...counts]} />
            <Bars title="Aspirasi per kategori" entries={categories} />
            <Bars title="Aspirasi per jurusan" entries={programs} />
          </div>
        </>
      )}
    </main>
  );
}
