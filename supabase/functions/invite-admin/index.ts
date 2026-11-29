import { createClient } from "npm:@supabase/supabase-js@2";

const origin = "https://aspirasianda-three.vercel.app";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (message: string, status = 200) => Response.json({ message }, { status, headers });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return reply("Metode tidak didukung", 405);
  const token = request.headers.get("Authorization");
  if (!token?.startsWith("Bearer ")) return reply("Sesi admin diperlukan", 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user }, error: authError } = await service.auth.getUser(token.slice(7));
  if (authError || !user) return reply("Sesi admin tidak valid", 401);

  const payload = await request.json().catch(() => null);
  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply("Masukkan alamat email yang valid", 400);
  }

  const actor = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: token } },
  });
  const { data: result, error: lookupError } = await actor.rpc("admin_invite_member_lookup", { p_email: email });
  if (lookupError) return reply("Akses admin ditolak", 403);
  const account = result?.[0];
  if (account?.member && account.confirmed) return reply("Akun ini sudah menjadi administrator.");

  if (!account?.confirmed) {
    const { error } = await service.auth.admin.inviteUserByEmail(email, { redirectTo: origin + "/admin/set-password" });
    if (error) {
      console.error("Admin invitation delivery failed", error.code, error.status);
      return reply("Undangan gagal dikirim. Periksa konfigurasi email Supabase atau coba lagi nanti.", 502);
    }
  }

  const { data: granted, error: grantError } = await service.rpc("admin_invite_member_grant", {
    p_actor: user.id, p_email: email,
  });
  if (grantError || !granted) return reply("Hak admin belum tersimpan. Coba lagi.", 409);
  return reply(account?.confirmed ? "Administrator berhasil ditambahkan." : "Undangan dikirim. Pengguna dapat mengatur password dari email.");
});
