"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
const services=[{n:"01",title:"Kirim aspirasi",desc:"Sampaikan ide, kritik, atau keluhan untuk Fakultas Teknik.",href:"/submit",icon:"↗"},{n:"02",title:"Lacak tiket",desc:"Pantau tindak lanjut dengan nomor tiketmu.",href:"/tracking",icon:"⌕"},{n:"03",title:"Dashboard publik",desc:"Lihat progres aspirasi yang telah dipublikasikan.",href:"/dashboard",icon:"▥"}];
export default function Home(){
const [stats,setStats]=useState<{total:number,process:number,done:number}|null>(null);
const [failed,setFailed]=useState(false);
useEffect(()=>{supabase.from("public_aspirations").select("status").then(({data,error})=>{if(error||!data){setFailed(true);return;}setStats({total:data.length,process:data.filter(x=>x.status==="diproses").length,done:data.filter(x=>x.status==="selesai").length});});},[]);
return <div className="az-home">
<section className="az-hero"><div className="az-hero-copy"><span className="az-eyebrow">Fakultas Teknik / RUANG ASPIRASI MAHASISWA</span><h1>Suaramu.<br/><span>Perubahan kita.</span></h1><p>Satu ruang untuk menyampaikan aspirasi, memantau tindak lanjut, dan membangun kampus yang lebih baik bersama.</p><div className="az-actions"><Link className="az-primary" href="/submit">Kirim aspirasi <span>↗</span></Link><Link className="az-secondary" href="/tracking">Lacak tiket</Link></div><small>Nama pelapor anonim secara default.</small></div><div className="az-visual"><span className="az-eyebrow">ALUR ASPIRASI</span><Image className="az-flow-logo" src="/aspirasianda-logo.png" alt="" width={370} height={372} unoptimized /><div className="az-steps">{["Dikirim","Diterima","Diproses","Selesai"].map((s,i)=><div key={s}><span>{String(i+1).padStart(2,"0")}</span>{s}</div>)}</div></div></section>
<section className="az-section" aria-labelledby="stats"><div className="az-section-head"><h2 id="stats">Aspirasi dalam angka</h2><span className="az-live">{failed?"Data belum tersedia":stats?"● Data publik":"Memuat data…"}</span></div><div className="az-stats">{[["Total publik",stats?.total],["Diproses",stats?.process],["Selesai",stats?.done]].map(([label,value])=><div className="az-stat" key={label}><span>{label}</span><strong>{value??"—"}</strong></div>)}</div></section>
<section className="az-section"><div className="az-section-head"><h2>Mulai dari sini</h2><span>01 — 03</span></div><div className="az-services">{services.map(s=><Link href={s.href} className="az-service" key={s.href}><div><span>{s.n}</span><b aria-hidden="true">{s.icon}</b></div><h3>{s.title}</h3><p>{s.desc}</p><span className="az-link">Buka layanan ↗</span></Link>)}</div></section>
<section className="az-trust"><div><span className="az-eyebrow">PRIVASI & TRANSPARANSI</span><h2>Suara didengar.<br/>Identitas dijaga.</h2></div><p>Nama hanya ditampilkan kepada publik jika kamu memilihnya. Jurusan tampil pada dashboard publik. NPM hanya dapat dilihat oleh admin. Aspirasi baru ditinjau sebelum dipublikasikan.</p><Link href="/dashboard" className="az-secondary">Lihat dashboard ↗</Link></section>
</div>;
}