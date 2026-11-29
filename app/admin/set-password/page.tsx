"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const inviteClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
  auth: { persistSession: false, detectSessionInUrl: false, autoRefreshToken: false },
});

export default function SetAdminPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("Memeriksa tautan undangan…");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (!(["invite", "recovery"].includes(params.get("type") ?? "")) || !access_token || !refresh_token) {
      setMessage("Tautan email tidak valid atau kedaluwarsa. Minta tautan baru.");
      return;
    }
    inviteClient.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) {
        setMessage("Tautan email tidak valid atau kedaluwarsa.");
        return;
      }
      window.history.replaceState(null, "", window.location.pathname);
      setMessage("");
      setReady(true);
    });
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setMessage("Konfirmasi password belum cocok.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await inviteClient.auth.updateUser({ password });
      if (error) {
        setMessage("Password gagal disimpan. Gunakan password yang lebih kuat atau minta tautan baru.");
        return;
      }
      await inviteClient.auth.signOut({ scope: "local" });
      window.location.assign("/admin/login");
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-md space-y-4 p-6 text-white">
    <h1 className="text-2xl font-bold">Atur password admin</h1>
    {ready && <form onSubmit={save} className="space-y-4">
      <label className="block">Password baru
        <input className="mt-1 w-full rounded-xl bg-slate-800 p-3" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={event => setPassword(event.target.value)} />
      </label>
      <label className="block">Ulangi password baru
        <input className="mt-1 w-full rounded-xl bg-slate-800 p-3" type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
      </label>
      <button className="rounded-xl bg-cyan-700 px-4 py-3" disabled={busy}>{busy ? "Menyimpan…" : "Simpan password"}</button>
    </form>}
    <p role="status">{message}</p>
  </main>;
}
