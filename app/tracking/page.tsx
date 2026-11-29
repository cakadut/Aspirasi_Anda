"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatSubmittedAt } from "@/lib/format-submitted-at";
import { supabase } from "@/lib/supabase";

export default function TrackingPage() {
  return (
    <Suspense fallback={<p className="p-6">Memuat pelacakan tiket...</p>}>
      <TrackingForm />
    </Suspense>
  );
}

function TrackingForm() {
  const router = useRouter();
  const code = useSearchParams().get("tiket")?.trim() || "";
  const [ticket, setTicket] = useState(code);
  const [attempt, setAttempt] = useState(0);
  const [lookup, setLookup] = useState<{
    code: string;
    attempt: number;
    result: {
      ticket_code: string;
      status: string;
      category: string | null;
      submitted_at: string;
      title: string;
      public_progress: string | null;
    } | null;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!code) return;

    const controller = new AbortController();
    async function loadTicket() {
      try {
        const { data, error } = await supabase
          .rpc("track_aspiration_public", { p_ticket_code: code })
          .abortSignal(controller.signal)
          .maybeSingle<NonNullable<NonNullable<typeof lookup>["result"]>>();

        if (!controller.signal.aborted) {
          setLookup({ code, attempt, result: data, error: Boolean(error) });
        }
      } catch {
        if (!controller.signal.aborted) {
          setLookup({ code, attempt, result: null, error: true });
        }
      }
    }
    void loadTicket();
    return () => controller.abort();
  }, [code, attempt]);

  const current = lookup?.code === code && lookup.attempt === attempt ? lookup : null;
  const loading = Boolean(code) && !current;
  const result = current?.result;

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = ticket.trim();
    if (!value) return;
    if (value === code) {
      setAttempt((previous) => previous + 1);
    } else {
      router.replace(`/tracking?tiket=${encodeURIComponent(value)}`);
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "submit":
        return "bg-blue-600";
      case "diproses":
        return "bg-yellow-500";
      case "selesai":
        return "bg-green-600";
      case "ditolak":
        return "bg-red-600";
      default:
        return "bg-slate-600";
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="mb-10">
          <h1 className="text-4xl md:text-5xl font-bold mb-3">
            🎫 Tracking Aspirasi
          </h1>

          <p className="text-slate-400">
            Masukkan nomor tiket untuk melihat perkembangan aspirasi Anda.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
            <input
              aria-label="Nomor tiket"
              required
              value={ticket}
              onChange={(e) => setTicket(e.target.value)}
              placeholder="Contoh: 20261123-92745"
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-4 text-white focus:outline-none focus:border-cyan-500"
            />

            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-blue-600 to-cyan-500 px-8 py-4 rounded-xl font-bold hover:opacity-90 transition"
            >
              {loading ? "Mencari..." : "🔍 Cari Tiket"}
            </button>
          </form>

          {current && !result && (
            <div className="mt-6 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl p-4">
              {current.error ? "Pelacakan gagal dimuat. Silakan coba lagi." : "Nomor tiket tidak ditemukan."}
            </div>
          )}

          {result && (
            <div className="mt-8">
              <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <div>
                    <p className="text-slate-400 text-sm">
                      Nomor Tiket
                    </p>

                    <h2 className="text-2xl font-bold text-cyan-400">
                      {result.ticket_code}
                    </h2>
                  </div>

                  <span
                    className={`${getStatusColor(
                      result.status
                    )} px-5 py-2 rounded-full font-bold`}
                  >
                    {result.status}
                  </span>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  

                  <div>
                    <p className="text-slate-400 text-sm">
                      Kategori
                    </p>

                    <p>{result.category || "Menunggu publikasi"}</p>
                  </div>

                  <div>
                    <p className="text-slate-400 text-sm">
                      Tanggal Pengiriman
                    </p>

                    <p>
                      {formatSubmittedAt(result.submitted_at)}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-slate-400 text-sm mb-2">
                    Judul Aspirasi
                  </p>

                  <p className="font-semibold text-lg">
                    {result.title}
                  </p>
                </div>

                

                <div className="mt-6">
                  <p className="text-slate-400 text-sm mb-2">
                    Progres publik
                  </p>

                  <div className="bg-slate-900 rounded-xl p-4 border border-slate-700">
                    {result.public_progress ||
                      "Belum ada catatan dari admin."}
                  </div>
                </div>

                <div className="mt-8 grid md:grid-cols-4 gap-3">
                  <div className="bg-blue-600/20 border border-blue-600/30 rounded-xl p-3 text-center">
                    submit
                  </div>

                  <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-xl p-3 text-center">
                    diproses
                  </div>

                  <div className="bg-green-600/20 border border-green-600/30 rounded-xl p-3 text-center">
                    selesai
                  </div>

                  <div className="bg-red-600/20 border border-red-600/30 rounded-xl p-3 text-center">
                    ditolak
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}