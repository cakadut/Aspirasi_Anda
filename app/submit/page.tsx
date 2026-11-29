"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { prepareAspirationPhoto } from "@/lib/prepare-aspiration-photo";
import { supabase } from "@/lib/supabase";

export default function SubmitPage() {
  const [loading, setLoading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState("");
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  useEffect(() => { supabase.from("categories").select("name").eq("is_active", true).order("name").then(({data,error}) => { if(error) alert("Kategori gagal dimuat"); else setCategories((data || []).map(x => x.name)); }); }, []);

  const [form, setForm] = useState({
    nama: "",
    npm: "",
    kategori: "",
    jurusan: "",
    judul: "",
    isi_aspirasi: "",
    showName: false,
  });


  async function selectPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setPhoto("");
    setPhotoError("");
    if (!file) return;

    setPreparingPhoto(true);
    try {
      setPhoto(await prepareAspirationPhoto(file));
    } catch {
      input.value = "";
      setPhotoError("Foto tidak bisa diproses. Pilih foto JPG, PNG, atau WebP lain.");
    } finally {
      setPreparingPhoto(false);
    }
  }

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (loading || preparingPhoto || photoError) return;

    setLoading(true);
    setSubmitMessage("");

    try {
      const details = {
        p_student_name: form.nama,
        p_student_number: form.npm,
        p_faculty_program: form.jurusan,
        p_category: form.kategori,
        p_title: form.judul,
        p_description: form.isi_aspirasi,
        p_show_name: form.showName,
      };
      const { data, error } = photo
        ? await supabase.rpc("submit_aspiration_with_photo", { ...details, p_photo_base64: photo })
        : await supabase.rpc("submit_aspiration_with_visibility", details);

      if (error) throw error;

      const ticketNo = data?.[0]?.ticket_code;
      if (!ticketNo) {
        setSubmitMessage("Nomor tiket belum tersedia. Hubungi admin untuk memastikan kiriman Anda sebelum mencoba lagi.");
        return;
      }

      try {
        window.sessionStorage.setItem("aspirasianda:last-ticket", ticketNo);
      } catch {
        // The receipt and tracking link also work when browser storage is unavailable.
      }

      setReceipt(ticketNo);
      setPhoto("");
      setForm({
        nama: "",
        npm: "",
        kategori: "",
        jurusan: "",
        judul: "",
        isi_aspirasi: "",
        showName: false,
      });
      window.scrollTo(0, 0);
    } catch (err) {
      console.error(err);
      setSubmitMessage("Pengiriman belum bisa dikonfirmasi. Periksa koneksi atau hubungi admin sebelum mengirim ulang.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 p-6 md:p-10">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">
            📝 Kirim Aspirasi
          </h1>

          <p className="text-slate-400 mt-2">
            Sampaikan kritik, saran, masukan, maupun keluhan
            untuk Fakultas Teknik.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
          {receipt ? (
            <section className="space-y-4 text-white" aria-labelledby="receipt-title">
              <div role="status">
                <h2 id="receipt-title" className="text-2xl font-bold text-emerald-300">Aspirasi berhasil dikirim</h2>
                <p className="mt-3 font-semibold text-cyan-300">Status Submit</p>
                <p className="mt-1 text-slate-300">Aspirasi sudah tersimpan dan menunggu peninjauan admin. Simpan nomor tiket Anda.</p>
                <p className="mt-1 text-2xl font-bold">{receipt}</p>
              </div>
              <p className="text-slate-300">Anda bisa langsung melacak tiket ini. Aspirasi akan muncul di Dashboard Publik setelah dipublikasikan oleh admin.</p>
              <div className="flex flex-wrap items-center gap-4">
                <Link href={{ pathname: "/tracking", query: { tiket: receipt } }} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold">Lacak tiket</Link>
                <button type="button" onClick={() => setReceipt("")} className="rounded-xl border border-slate-600 px-5 py-3">Kirim aspirasi lain</button>
              </div>
            </section>
          ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <div>
              <label className="block text-slate-300 mb-2">
                Nama
              </label>

              <input
                type="text"
                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl"
                placeholder="Nama Lengkap"
                value={form.nama}
                onChange={(e) =>
                  setForm({
                    ...form,
                    nama: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-2">No. NPM *</label>
              <input type="text" inputMode="numeric" pattern="[0-9]{4,40}" required value={form.npm} onChange={e => setForm({...form,npm:e.target.value})} className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl" placeholder="Nomor Pokok Mahasiswa" />
              <p className="text-slate-400 text-sm mt-2">NPM hanya dapat dilihat oleh admin. Jurusan tampil setelah aspirasi dipublikasikan.</p>
            </div>
            <div>
              <label className="block text-slate-300 mb-2">Kategori *</label>
              <select required value={form.kategori} onChange={e=>setForm({...form,kategori:e.target.value})} className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl"><option value="">Pilih kategori</option>{categories.map(x=><option key={x}>{x}</option>)}</select>
            </div>
            <div>
              <label className="block text-slate-300 mb-2">
                Jurusan
              </label>

              <select
                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl"
                value={form.jurusan}
                onChange={(e) =>
                  setForm({
                    ...form,
                    jurusan: e.target.value,
                  })
                }
                required
              >
                <option value="">
                  Pilih Jurusan
                </option>

                <option>Teknik Sipil</option>
                <option>Teknik Mesin</option>
                <option>Teknik Elektro</option>
                <option>Teknik Kimia</option>
                <option>Teknik Industri</option>
                <option>Teknik Komputer</option>
                <option>Teknik Lingkungan</option>
                <option>Teknik Perkapalan</option>
                <option>
                  Teknik Metalurgi dan Material
                </option>
                <option>Arsitektur</option>
                <option>Teknik Bioproses</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 mb-2">
                Judul Aspirasi
              </label>

              <input
                type="text"
                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl"
                minLength={5} maxLength={120} placeholder="Judul Aspirasi"
                value={form.judul}
                onChange={(e) =>
                  setForm({
                    ...form,
                    judul: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-2">
                Isi Aspirasi
              </label>

              <textarea
                className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl h-40"
                minLength={20} maxLength={10000} placeholder="Tuliskan aspirasi Anda..."
                value={form.isi_aspirasi}
                onChange={(e) =>
                  setForm({
                    ...form,
                    isi_aspirasi: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label htmlFor="aspiration-photo" className="block text-slate-300 mb-2">Foto (opsional)</label>
              <input
                ref={photoInput}
                id="aspiration-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={loading || preparingPhoto}
                onChange={selectPhoto}
                aria-describedby="photo-help"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white"
              />
              <p id="photo-help" className="mt-2 text-sm text-slate-400">Satu foto JPG, PNG, atau WebP. Foto diperkecil otomatis hingga maksimal 500 KB dan hanya dapat dilihat oleh admin.</p>
              {preparingPhoto && <p role="status" className="mt-2 text-slate-300">Memproses foto…</p>}
              {photo && (
                <div className="mt-2 flex flex-wrap gap-3">
                  <p role="status" className="text-emerald-300">Foto siap dilampirkan.</p>
                  <button type="button" disabled={loading} onClick={() => {
                    setPhoto("");
                    if (photoInput.current) photoInput.current.value = "";
                  }} className="text-cyan-300 underline">Lepas foto</button>
                </div>
              )}
              {photoError && (
                <div className="mt-2">
                  <p role="alert" className="text-red-300">{photoError}</p>
                  <button type="button" onClick={() => setPhotoError("")} className="text-cyan-300 underline">Lanjut tanpa foto</button>
                </div>
              )}
            </div>

            <fieldset className="space-y-2 text-slate-300">
              <legend className="mb-2">Nama pada dashboard publik</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="publicName" checked={!form.showName} onChange={() => setForm({ ...form, showName: false })} />
                Tampilkan sebagai Anonim
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="publicName" checked={form.showName} onChange={() => setForm({ ...form, showName: true })} />
                Saya bersedia nama saya ditampilkan
              </label>
            </fieldset>

            {submitMessage && <p role="alert" className="text-red-300">{submitMessage}</p>}

            <button
              type="submit"
              disabled={loading || preparingPhoto || Boolean(photoError)}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold py-4 rounded-xl shadow-xl hover:opacity-90 transition"
            >
              {loading
                ? "Mengirim..."
                : "🚀 Kirim Aspirasi"}
            </button>
          </form>
          )}
        </div>
      </div>
    </main>
  );
}