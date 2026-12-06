"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type AdminMember = { user_id: string; email: string; is_super_admin: boolean; confirmed: boolean; is_active: boolean };

export default function DashboardPage() {
  const [aspirasi, setAspirasi] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [memberMessage, setMemberMessage] = useState("");
  const [adding, setAdding] = useState(false);
  const [changingStatus, setChangingStatus] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [members, setMembers] = useState<AdminMember[]>([]);

  async function loadMembers() {
    const { data, error } = await supabase.rpc("admin_list_members");
    if (error) {
      setMemberMessage("Daftar administrator gagal dimuat.");
      return;
    }
    setMembers(data || []);
  }

  async function addMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    setMemberMessage("");
    try {
      const { data, error } = await supabase.functions.invoke("invite-admin", { body: { email: email.trim() } });
      if (error) {
        const details = error.context instanceof Response ? await error.context.json().catch(() => null) : null;
        setMemberMessage(details?.message || "Undangan gagal diproses. Coba lagi.");
        return;
      }
      setMemberMessage(data.message);
      setEmail("");
      await loadMembers();
    } finally {
      setAdding(false);
    }
  }

  async function changeStatus(member: AdminMember) {
    const active = !member.is_active;
    if (!window.confirm(`${active ? "Aktifkan" : "Nonaktifkan"} akun ${member.email}?`)) return;
    setChangingStatus(member.user_id);
    setMemberMessage("");
    try {
      const { data, error } = await supabase.rpc("admin_set_member_active", { p_user_id: member.user_id, p_active: active });
      setMemberMessage(error || !data ? "Status admin gagal diubah." : active ? "Akun admin diaktifkan." : "Akun admin dinonaktifkan.");
      await loadMembers();
    } finally {
      setChangingStatus(null);
    }
  }

  useEffect(() => {
    void loadData();
    void loadMembers();
    void supabase.auth.getSession().then(({ data }) => setCurrentUser(data.session?.user.id ?? null));
  }, []);

  async function loadData() {
    setLoading(true);

    const { data, error } = await supabase.rpc("admin_list_aspirations_v2");

    if (error) {
      setAspirasi([]); await supabase.auth.signOut(); window.location.replace("/admin/login"); return;
    }

    setAspirasi(data || []);
    setLoading(false);
  }

  async function save(item: any) {
    const {error}=await supabase.rpc("admin_update_aspiration_v2",{p_id:item.id,p_status:item.status,p_public_progress:item.public_progress || "",p_private_admin_note:item.private_admin_note || "",p_is_published:item.is_published,p_assigned_to:item.assigned_to || ""});
    if(error) alert(error.message); else {alert("Perubahan tersimpan"); await loadData();}
  }
  function edit(id:string,field:string,value:string|boolean){setAspirasi(prev=>prev.map(x=>x.id===id?{...x,[field]:value}:x));}
  function statusColor(status: string) {
    switch ((status || "").toUpperCase()) {
      case "SELESAI":
        return "bg-green-600";
      case "DIPROSES":
        return "bg-yellow-500";
      case "DITOLAK":
        return "bg-red-600";
      case "MENUNGGU_KLARIFIKASI":
        return "bg-orange-600";
      default:
        return "bg-blue-600";
    }
  }

  const total = aspirasi.length;

  const baru = aspirasi.filter(
    (x) => (x.status || "").toUpperCase() === "SUBMIT"
  ).length;

  const diproses = aspirasi.filter(
    (x) => (x.status || "").toUpperCase() === "DIPROSES"
  ).length;

  const selesai = aspirasi.filter(
    (x) => (x.status || "").toUpperCase() === "SELESAI"
  ).length;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto">

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold">
              Dashboard Admin
            </h1>
            <p className="text-slate-400 mt-2">
              Kelola Aspirasi Mahasiswa Fakultas Teknik UI
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/laporan" className="inline-flex min-h-11 items-center rounded-xl bg-yellow-400 px-4 font-semibold text-slate-950">
              Laporan &amp; Analitik
            </Link>
            <button onClick={loadData} className="rounded-xl border border-slate-700 px-4 font-semibold">
              Muat ulang
            </button>
            <button onClick={async () => { await supabase.auth.signOut(); window.location.replace("/admin/login"); }} className="rounded-xl bg-slate-700 px-4">
              Keluar
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-slate-400">
              Total Aspirasi
            </div>
            <div className="text-4xl font-bold text-cyan-400 mt-2">
              {total}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-slate-400">
              Status Baru
            </div>
            <div className="text-4xl font-bold text-blue-400 mt-2">
              {baru}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-slate-400">
              Diproses
            </div>
            <div className="text-4xl font-bold text-yellow-400 mt-2">
              {diproses}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-slate-400">
              Selesai
            </div>
            <div className="text-4xl font-bold text-green-400 mt-2">
              {selesai}
            </div>
          </div>
        </div>

        <section className="mb-8 space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-xl font-bold">Administrator</h2>
          <form onSubmit={addMember} className="space-y-2">
            <label htmlFor="invite-email" className="block">Email administrator</label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input id="invite-email" type="email" required value={email} onChange={event => setEmail(event.target.value)} className="min-w-0 flex-1 rounded-xl bg-slate-800 p-3" />
              <button disabled={adding} className="rounded-xl bg-cyan-700 px-5 py-3">{adding ? "Memproses…" : "Tambah admin"}</button>
            </div>
          </form>
          <p role="status" className="text-sm text-slate-300">{memberMessage}</p>
          <ul className="divide-y divide-slate-800">
            {members.map(member => <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 break-all">
                <div>{member.email}</div>
                <div className="text-sm text-slate-400">{member.is_super_admin ? "Super Admin" : !member.is_active ? "Admin · Nonaktif" : member.confirmed ? "Admin · Aktif" : "Undangan menunggu konfirmasi"}</div>
              </div>
              {!member.is_super_admin && members.some(actor => actor.user_id === currentUser && actor.is_super_admin) &&
                <button type="button" disabled={changingStatus !== null} onClick={() => changeStatus(member)} className="rounded-lg border border-red-500/40 px-3 py-2 text-red-300">
                  {changingStatus === member.user_id ? "Memproses…" : member.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>}
            </li>)}
          </ul>
        </section>
        {loading ? (
          <div className="bg-slate-900 rounded-2xl p-6">
            Memuat data...
          </div>
        ) : aspirasi.length === 0 ? (
          <div className="bg-slate-900 rounded-2xl p-6">
            Belum ada aspirasi yang ditampilkan.
          </div>
        ) : (
          <div className="grid gap-5">
            {aspirasi.map((item) => (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
              >
                <div className="flex flex-col md:flex-row md:justify-between gap-4">

                  <div className="flex-1">
                    <h2 className="text-2xl font-semibold">
                      {item.title}
                    </h2>

                    <p className="text-cyan-400 mt-2">
                      {item.ticket_code}
                    </p>

                    <p className="text-slate-400 mt-2">
                      {item.student_name}
                    </p>

                    <p className="text-slate-500">
                      {item.faculty_program} · NPM: {item.student_number}
                    </p>

                    <div className="mt-4 bg-slate-800 rounded-xl p-4">
                      {item.description}
                    </div>

                    <AspirationPhoto aspirationId={item.id} />

                    {item.private_admin_note && (
                      <div className="mt-4 bg-slate-700 rounded-xl p-4">
                        <div className="font-semibold mb-2">
                          Catatan Admin
                        </div>
                        {item.private_admin_note}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 flex flex-col">
                    <select className="bg-slate-800 p-3 rounded-xl" value={item.status} onChange={e=>edit(item.id,"status",e.target.value)}>{["submit","diterima","diproses","selesai","ditolak"].map(s=><option key={s}>{s}</option>)}</select>
                    <input className="bg-slate-800 p-3 rounded-xl" placeholder="Departemen / pihak terkait" value={item.assigned_to||""} onChange={e=>edit(item.id,"assigned_to",e.target.value)}/>
                    <textarea className="bg-slate-800 p-3 rounded-xl" placeholder="Progres publik (tanpa identitas)" value={item.public_progress||""} onChange={e=>edit(item.id,"public_progress",e.target.value)}/>
                    <textarea className="bg-slate-800 p-3 rounded-xl" placeholder="Catatan internal admin" value={item.private_admin_note||""} onChange={e=>edit(item.id,"private_admin_note",e.target.value)}/>
                    <label><input type="checkbox" checked={item.is_published} onChange={e=>edit(item.id,"is_published",e.target.checked)}/> Publikasikan aspirasi</label>
                    <button className="bg-cyan-600 p-3 rounded-xl" onClick={()=>save(item)}>Simpan perubahan</button>
                    <span
                      className={`px-4 py-2 rounded-full text-sm text-white ${statusColor(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function AspirationPhoto({ aspirationId }: { aspirationId: string }) {
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function openPhoto() {
    setLoading(true);
    setMessage("");
    try {
      const { data, error } = await supabase.rpc("admin_get_aspiration_photo", { p_id: aspirationId });
      if (error) throw error;
      if (data) setPhoto(data);
      else setMessage("Tidak ada foto pada tiket ini.");
    } catch {
      setMessage("Foto gagal dimuat. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      {photo ? (
        <>
          <button type="button" onClick={() => setPhoto(null)} className="text-cyan-300 underline">Tutup foto</button>
          <Image src={`data:image/jpeg;base64,${photo}`} alt="Foto lampiran aspirasi" width={1280} height={1280} unoptimized className="mt-2 max-h-[70vh] w-auto max-w-full rounded-xl object-contain" />
        </>
      ) : (
        <button type="button" disabled={loading} onClick={openPhoto} className="text-cyan-300 underline">
          {loading ? "Memuat foto…" : "Lihat foto lampiran"}
        </button>
      )}
      {message && <p role="status" className="mt-2 text-sm text-slate-300">{message}</p>}
    </div>
  );
}
