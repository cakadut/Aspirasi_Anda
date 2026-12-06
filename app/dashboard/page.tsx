"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatSubmittedAt } from "@/lib/format-submitted-at";
import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 6;
const statuses = [
  ["submit", "Baru"],
  ["diterima", "Diterima"],
  ["diproses", "Diproses"],
  ["selesai", "Selesai"],
  ["ditolak", "Ditolak"],
] as const;

type Aspiration = {
  ticket_code: string;
  title: string;
  status: string;
  submitted_at: string | null;
  category: string | null;
  public_progress: string | null;
  display_name: string | null;
  faculty_program: string | null;
  description: string | null;
};

export default function DashboardPage() {
  const [data, setData] = useState<Aspiration[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [expandStatuses, setExpandStatuses] = useState(false);
  const [page, setPage] = useState(1);
  const [lastTicket, setLastTicket] = useState<{ code: string; status?: string } | null>(null);
  const [selected, setSelected] = useState<Aspiration | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      const records: Aspiration[] = [];
      const batchSize = 500;

      for (let offset = 0; ; offset += batchSize) {
        const { data, error } = await supabase
          .from("public_aspirations")
          .select("ticket_code,title,category,status,submitted_at,public_progress,display_name,faculty_program,description")
          .order("submitted_at", { ascending: false })
          .order("ticket_code", { ascending: false })
          .range(offset, offset + batchSize - 1)
          .abortSignal(controller.signal)
          .returns<Aspiration[]>();

        if (controller.signal.aborted) return;
        if (error) {
          setLoadFailed(true);
          setLoading(false);
          return;
        }

        records.push(...data);
        if (data.length < batchSize) break;
      }

      setData(records);
      setLoading(false);
    }

    void loadData();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (selected) dialog.current?.showModal();
  }, [selected]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLastTicket() {
      try {
        const code = window.sessionStorage.getItem("aspirasianda:last-ticket");
        if (!code) return;

        setLastTicket({ code });
        const { data, error } = await supabase
          .rpc("track_aspiration_public", { p_ticket_code: code })
          .abortSignal(controller.signal)
          .maybeSingle<{ status: string }>();

        if (!controller.signal.aborted && !error && data) {
          setLastTicket({ code, status: data.status });
        }
      } catch {
        // Tracking remains available through the dashboard's main link.
      }
    }

    void loadLastTicket();
    return () => controller.abort();
  }, []);

  const term = search.trim().toLowerCase();
  const filtered = data.filter((item) =>
    (statusFilter === "SEMUA" || item.status === statusFilter) &&
    (item.title?.toLowerCase().includes(term) || item.ticket_code?.toLowerCase().includes(term)),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const counts = new Map(statuses.map(([value]) => [value, data.filter((item) => item.status === value).length]));
  const summary = [
    ["Dipublikasikan", data.length],
    ["Dalam tindak lanjut", data.filter((item) => !["selesai", "ditolak"].includes(item.status)).length],
    ["Selesai", counts.get("selesai") ?? 0],
  ] as const;

  const badgeColor = (status: string) => {
    switch (status) {
      case "selesai":
        return "bg-green-600";

      case "diproses":
        return "bg-yellow-500";

      case "ditolak":
        return "bg-red-600";

      case "diterima":
        return "bg-orange-500";

      default:
        return "bg-blue-600";
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white px-4 py-8 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-5xl font-extrabold">
            Dashboard Aspirasi
          </h1>

          <p className="text-slate-400 mt-3">
            Aspirasi yang sudah dipublikasikan oleh admin Fakultas Teknik.
          </p>
          <p className="mt-2 text-slate-400">
            Baru mengirim aspirasi? <Link href="/tracking" className="text-cyan-300 underline">Lacak dengan nomor tiket</Link>.
          </p>
        </div>

        {lastTicket && (
          <section className="mb-8 rounded-3xl border border-cyan-900 bg-slate-900 p-5" aria-labelledby="last-ticket-title">
            <h2 id="last-ticket-title" className="text-lg font-semibold">Tiket terakhir Anda</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="font-bold">{lastTicket.code}</span>
              {lastTicket.status && (
                <span className={`${badgeColor(lastTicket.status)} rounded-full px-3 py-1 text-sm font-semibold capitalize`}>
                  {lastTicket.status}
                </span>
              )}
              <Link href={{ pathname: "/tracking", query: { tiket: lastTicket.code } }} className="text-cyan-300 underline">
                Lacak tiket
              </Link>
            </div>
            {lastTicket.status === "submit" && (
              <p className="mt-2 text-sm text-slate-300">Aspirasi sudah tersimpan dan menunggu peninjauan admin.</p>
            )}
          </section>
        )}

        {!loading && !loadFailed && (
          <section aria-label="Ringkasan aspirasi publik" className="mb-8">
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {summary.map(([label, count]) => (
                <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-5">
                  <p className="text-xs text-slate-300 sm:text-sm">{label}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-yellow-300 sm:text-4xl">{count}</p>
                </div>
              ))}
            </div>
            <button type="button" aria-expanded={expandStatuses} aria-controls="public-status-breakdown" className="mt-1 text-sm font-semibold text-yellow-300" onClick={() => setExpandStatuses(!expandStatuses)}>
              {expandStatuses ? "Sembunyikan rincian status" : "Lihat rincian status"}
            </button>
            <dl id="public-status-breakdown" hidden={!expandStatuses} className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2">
              {statuses.map(([value, label]) => (
                <div key={value} className="flex justify-between gap-3 border-b border-slate-800 py-2 last:border-0">
                  <dt>{label}</dt><dd className="tabular-nums">{counts.get(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Filter */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-8">
          <div className="grid md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Cari nomor tiket atau judul aspirasi..."
              value={search}
              aria-label="Cari aspirasi"
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="bg-slate-800 rounded-xl px-4 py-3 outline-none border border-slate-700"
            />

            <select
              value={statusFilter}
              aria-label="Filter status"
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-slate-800 rounded-xl px-4 py-3 border border-slate-700"
            >
              <option value="SEMUA">Semua status</option>
              {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        {/* List Aspirasi */}

        {loading ? (
          <div className="bg-slate-900 rounded-3xl p-10 text-center">
            Memuat data...
          </div>
        ) : loadFailed ? (
          <p role="alert" className="rounded-2xl border border-slate-800 bg-slate-900 p-5">Aspirasi gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>
        ) : (
          <div className="space-y-3">
            {filtered.length === 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center">
                <div className="text-6xl mb-4">
                  📭
                </div>

                <h2 className="text-2xl font-bold">
                  Tidak Ada Data
                </h2>

                <p className="text-slate-400 mt-2">
                  Tidak ada aspirasi yang sesuai
                  dengan filter yang dipilih.
                </p>
              </div>
            )}

            {pageItems.map((item) => (
              <button
                type="button"
                key={item.ticket_code}
                onClick={() => setSelected(item)}
                className="block w-full cursor-pointer rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left transition-colors hover:border-yellow-400 sm:p-5"
              >
                <span className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 md:gap-4">
                  <span className="min-w-0 break-words">
                    <span className="block text-base font-semibold sm:text-lg">{item.title}</span>

                    <span className="mt-1 block text-sm text-slate-400">
                      {[item.category, item.ticket_code].filter(Boolean).join(" · ")}
                    </span>

                  </span>

                  <span
                    className={`${badgeColor(
                      item.status
                    )} justify-self-end whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold`}
                  >
                    {statuses.find(([value]) => value === item.status)?.[1] ?? item.status}
                  </span>
                </span>
              </button>
            ))}
            {filtered.length > 0 && (
              <nav aria-label="Halaman aspirasi" className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span aria-live="polite" className="text-sm text-slate-300">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} dari {filtered.length} aspirasi
                </span>
                {totalPages > 1 && (
                  <div className="flex gap-2">
                    <button className="rounded-lg border border-slate-700 px-3 disabled:opacity-40" type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Sebelumnya</button>
                    <button className="rounded-lg border border-slate-700 px-3 disabled:opacity-40" type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Berikutnya</button>
                  </div>
                )}
              </nav>
            )}
          </div>
        )}

        {/* Modal Detail */}

        {selected && (
          <dialog ref={dialog} onClose={() => setSelected(null)} aria-labelledby="aspiration-detail-title" className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-3xl bg-transparent p-0 text-white backdrop:bg-black/80">
            <div className="bg-slate-900 border border-slate-700 max-w-4xl w-full rounded-3xl p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 id="aspiration-detail-title" className="text-xl font-bold sm:text-3xl">
                  Detail Aspirasi
                </h2>

                <button
                  onClick={() => dialog.current?.close()}
                  className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-xl font-semibold"
                >
                  Tutup
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="text-slate-400">
                    Nomor Tiket
                  </div>
                  <div>{selected.ticket_code}</div>
                </div>

                <div>
                  <div className="text-slate-400">
                    Tanggal
                  </div>
                  <div>
                    {selected.submitted_at ? formatSubmittedAt(selected.submitted_at) : "—"}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400">
                    Judul
                  </div>
                  <div>{selected.title}</div>
                </div>

                <div>
                  <div className="text-slate-400">Pelapor</div>
                  <div>{selected.display_name}</div>
                </div>

                <div>
                  <div className="text-slate-400">Jurusan</div>
                  <div>{selected.faculty_program || "—"}</div>
                </div>

                <div>
                  <div className="text-slate-400">Isi aspirasi</div>
                  <div className="whitespace-pre-wrap break-words">{selected.description || "—"}</div>
                </div>


                <div>
                  <div className="text-slate-400">
                    Kategori
                  </div>
                  <div>{selected.category}</div>
                </div>


                <div>
                  <div className="text-slate-400">
                    Status
                  </div>

                  <span
                    className={`${badgeColor(
                      selected.status
                    )} inline-block px-3 py-2 rounded-full mt-2`}
                  >
                    {selected.status}
                  </span>
                </div>

                <div>
                  <div className="text-slate-400">
                    Tanggapan Admin
                  </div>

                  <div className="bg-slate-800 p-4 rounded-xl mt-2">
                    {selected.public_progress ||
                      "Belum ada tanggapan admin"}
                  </div>
                </div>

              </div>
            </div>
          </dialog>
        )}
      </div>
    </main>
  );
}
