'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { BarChart3, ArrowRight, Clock, Megaphone, CheckCircle, TrendingUp, Lock, Globe, Zap, FileText, ChevronRight } from 'lucide-react';

export default function LandingPage() {
  const [pengumuman, setPengumuman] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  // Efek shadow navbar saat di-scroll
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase.from('pengumuman').select('*, profiles(username)').eq('target', 'publik').order('created_at', { ascending: false }).limit(6);
      if (data) setPengumuman(data);
      setLoading(false);
    };
    fetch();
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] selection:bg-emerald-200 selection:text-emerald-900 overflow-x-hidden" style={{ fontFamily: "'Plus Jakarta Sans', 'Sora', system-ui, sans-serif" }}>
      
      {/* --- NAVBAR --- */}
      <nav className={`fixed w-full z-50 transition-all duration-500 ${scrolled ? 'bg-white/90 backdrop-blur-xl border-b border-slate-200/50 shadow-sm py-0' : 'bg-transparent py-2'}`}>
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3.5 group cursor-pointer">
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative transition-transform duration-500 group-hover:scale-105">
              <div className="absolute inset-0 bg-emerald-500/20 blur-md rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <img src="/logo-kejaksaan.png" alt="Logo Kejaksaan" className="w-full h-full object-contain drop-shadow-md relative z-10" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 leading-none tracking-tight">SIPE'A</span>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1">Kejaksaan Negeri</span>
            </div>
          </div>
          <Link href="/login" className="group flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-emerald-700 hover:to-teal-600 text-white font-bold rounded-full shadow-lg shadow-slate-300 hover:shadow-emerald-500/30 transition-all duration-500 text-sm hover:-translate-y-0.5">
            Portal Pegawai <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="relative pt-36 pb-24 lg:pt-44 lg:pb-32 overflow-hidden">
        {/* Background Ornaments */}
        <div className="absolute top-0 w-full h-[800px] bg-gradient-to-b from-emerald-50/80 to-transparent pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-emerald-400/20 rounded-full blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute top-40 -left-20 w-[400px] h-[400px] bg-amber-300/20 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="relative max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          
          {/* Hero Text */}
          <div className="space-y-8 relative z-10">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white/80 backdrop-blur-md border border-emerald-200/80 rounded-full text-emerald-800 text-xs font-black uppercase tracking-wider shadow-sm hover:shadow-md transition-shadow">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Transformasi Digital Terpadu
            </div>
            
            <h1 className="text-5xl lg:text-[64px] font-black leading-[1.1] tracking-tight text-slate-900">
              Kelola Anggaran Negara Lebih <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 relative inline-block bg-[length:200%_auto] animate-gradient">
                Cerdas & Cepat.
                <svg className="absolute w-full h-3 -bottom-2 left-0 text-amber-400/80" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 5 Q 50 10 100 5" stroke="currentColor" strokeWidth="4" fill="transparent"/></svg>
              </span>
            </h1>
            
            <p className="text-slate-600 text-lg leading-relaxed max-w-lg font-medium">
              Platform modern untuk monitoring, pelaporan, dan pengelolaan penyerapan anggaran Kejaksaan Negeri yang <strong className="text-slate-900 font-bold">transparan</strong> dan <strong className="text-slate-900 font-bold">akuntabel</strong>.
            </p>
            
            <div className="flex flex-wrap gap-4 pt-4">
              <Link href="/login" className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-2xl shadow-xl shadow-emerald-500/30 transition-all duration-500 hover:-translate-y-1 active:translate-y-0">
                Akses Portal Pegawai <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
              </Link>
              <a href="#pengumuman" className="group flex items-center gap-2.5 px-8 py-4 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-2xl shadow-sm border border-slate-200 transition-all duration-500 hover:-translate-y-1">
                <Megaphone className="w-5 h-5 text-amber-500 group-hover:-rotate-12 transition-transform" /> Pengumuman
              </a>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-6 pt-10 border-t border-slate-200/60">
              {[
                { label: 'Akurasi Data', value: '100%', color: 'from-emerald-600 to-emerald-400' },
                { label: 'Real-time', value: '24/7', color: 'from-blue-600 to-blue-400' },
                { label: 'Keamanan', value: 'Tinggi', color: 'from-amber-600 to-amber-400' }
              ].map((s, i) => (
                <div key={i} className="flex flex-col gap-1 group cursor-default">
                  <p className={`text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br ${s.color} font-mono tracking-tight transition-transform group-hover:scale-105 origin-left`}>{s.value}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Dashboard Visual Mockup (Polished) */}
          <div className="hidden lg:block relative group">
            {/* Glow behind the mockup */}
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-200 to-teal-100 rounded-[40px] transform rotate-3 scale-105 opacity-60 blur-xl group-hover:rotate-6 group-hover:scale-110 transition-all duration-700" />
            
            {/* The Mockup itself */}
            <div className="bg-white/80 backdrop-blur-2xl border border-white/60 rounded-[32px] p-6 shadow-2xl shadow-slate-300/50 relative transform -rotate-2 group-hover:rotate-0 transition-transform duration-700">
              {/* Window Controls */}
              <div className="flex gap-2 mb-6 px-2">
                <div className="w-3 h-3 rounded-full bg-red-400/80" />
                <div className="w-3 h-3 rounded-full bg-amber-400/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-400/80" />
              </div>
              
              <div className="space-y-5">
                {/* Mockup Cards */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { l: 'Total Pagu', v: 'Rp 8.5M', c: 'text-slate-900', bg: 'bg-gradient-to-br from-slate-50 to-white' }, 
                    { l: 'Terserap', v: 'Rp 8.0M', c: 'text-emerald-600', bg: 'bg-gradient-to-br from-emerald-50/50 to-white' }, 
                    { l: 'Sisa', v: 'Rp 0.5M', c: 'text-amber-600', bg: 'bg-gradient-to-br from-amber-50/50 to-white' }
                  ].map((c, i) => (
                    <div key={i} className={`${c.bg} border border-slate-100 rounded-2xl p-4 shadow-sm transition-transform hover:-translate-y-1 hover:shadow-md`}>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{c.l}</p>
                      <p className={`text-lg font-black ${c.c} mt-1 font-mono`}>{c.v}</p>
                    </div>
                  ))}
                </div>
                
                {/* Mockup Chart Area */}
                <div className="bg-gradient-to-br from-slate-50/80 to-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-xs font-black text-slate-800 uppercase tracking-wider">Realisasi per Bidang</p>
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                    </div>
                  </div>
                  <div className="space-y-3.5">
                    {[['Pidsus', 90, 'bg-emerald-500'], ['Intel', 75, 'bg-teal-400'], ['Pidum', 88, 'bg-blue-400']].map(([b, p, c]) => (
                      <div key={b as string} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-600 w-16 shrink-0">{b}</span>
                        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                          <div className={`h-full ${c} rounded-full`} style={{ width: `${p}%` }} />
                        </div>
                        <span className="text-xs font-black text-slate-700 w-8 text-right font-mono">{p}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mockup Notifications */}
                <div className="space-y-3 pt-2">
                  {[
                    { t: 'Pidsus mengajukan anggaran Rp 2.5M', i: FileText, c: 'text-blue-600', bg: 'bg-blue-100' },
                    { t: 'Bendahara menyetujui 3 pengajuan', i: CheckCircle, c: 'text-emerald-600', bg: 'bg-emerald-100' }
                  ].map((a, i) => (
                    <div key={i} className="flex items-center gap-3 p-3.5 bg-white border border-slate-100 rounded-xl shadow-sm hover:shadow-md transition-all">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${a.bg}`}>
                        <a.i className={`w-4 h-4 ${a.c}`} />
                      </div>
                      <p className="text-xs text-slate-700 font-bold flex-1 truncate">{a.t}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section className="py-28 bg-white relative border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em] mb-4">Keunggulan Sistem</p>
            <h2 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-700">Dirancang untuk Efisiensi Pemerintahan</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'Monitoring Real-Time', desc: 'Pantau serapan anggaran tiap bidang secara instan. Perubahan data langsung terupdate tanpa perlu memuat ulang halaman.', icon: TrendingUp, bg: 'bg-emerald-50', iconColor: 'text-emerald-600', border: 'hover:border-emerald-200', shadow: 'hover:shadow-emerald-100' },
              { title: 'Sinkronisasi Otomatis', desc: 'Sistem cerdas yang menyinkronkan saldo brankas pusat dengan pagu bidang dan riwayat pengeluaran secara akurat.', icon: Zap, bg: 'bg-blue-50', iconColor: 'text-blue-600', border: 'hover:border-blue-200', shadow: 'hover:shadow-blue-100' },
              { title: 'Laporan PDF Terpadu', desc: 'Hasilkan dokumen laporan realisasi pengajuan dan rincian item dalam format PDF profesional siap cetak.', icon: BarChart3, bg: 'bg-amber-50', iconColor: 'text-amber-600', border: 'hover:border-amber-200', shadow: 'hover:shadow-amber-100' },
            ].map((f, i) => (
              <div key={i} className={`group bg-white border border-slate-100 rounded-[32px] p-10 transition-all duration-500 shadow-sm hover:shadow-2xl hover:-translate-y-3 ${f.border} ${f.shadow}`}>
                <div className={`${f.bg} w-16 h-16 rounded-2xl flex items-center justify-center mb-8 shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}>
                  <f.icon className={`w-7 h-7 ${f.iconColor}`} />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-4">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">{f.desc}</p>
                <div className="mt-6 flex items-center gap-2 text-xs font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Pelajari <ChevronRight className="w-3 h-3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- PENGUMUMAN PUBLIK --- */}
      <section id="pengumuman" className="py-28 bg-slate-50 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-6">
            <div>
              <p className="text-[11px] font-black text-amber-600 uppercase tracking-[0.3em] mb-4">Informasi Terkini</p>
              <h2 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-700">Papan Pengumuman</h2>
            </div>
            <div className="flex items-center gap-2.5 px-6 py-3 bg-amber-100/50 border border-amber-200/60 rounded-full shadow-sm hover:shadow-md transition-shadow">
              <Globe className="w-4 h-4 text-amber-600 animate-pulse" />
              <span className="text-amber-800 text-xs font-black uppercase tracking-wider">Akses Publik</span>
            </div>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 gap-8">
              {[1, 2].map(i => <div key={i} className="bg-white rounded-[32px] p-8 animate-pulse h-56 border border-slate-100 shadow-sm" />)}
            </div>
          ) : pengumuman.length === 0 ? (
            <div className="text-center py-24 bg-white border border-dashed border-slate-300 rounded-[32px]">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Megaphone className="w-10 h-10 text-slate-300" />
              </div>
              <p className="text-slate-500 font-bold text-lg">Belum ada pengumuman publik saat ini.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-8">
              {pengumuman.map((p, i) => (
                <article key={p.id} className={`bg-white border border-slate-200/60 rounded-[32px] p-8 lg:p-10 shadow-sm hover:shadow-2xl transition-all duration-500 group hover:-translate-y-2 ${i === 0 ? 'md:col-span-2 bg-gradient-to-br from-white to-amber-50/20' : ''}`}>
                  <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
                    <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200/60 rounded-xl">
                      <Globe className="w-4 h-4 text-amber-600" />
                      <span className="text-amber-700 text-[10px] font-black uppercase tracking-wider">Publik</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-bold bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {new Date(p.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                  <h3 className={`font-black text-slate-900 mb-5 group-hover:text-amber-700 transition-colors leading-[1.3] tracking-tight ${i === 0 ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>{p.judul}</h3>
                  <p className="text-slate-600 text-base leading-relaxed line-clamp-3 font-medium">{p.isi}</p>
                  
                  <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md">
                      <span className="text-white text-sm font-black">{(p.profiles?.username || 'A').charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Diterbitkan oleh</p>
                      <p className="text-sm font-black text-slate-800 mt-0.5">{p.profiles?.username || 'Administrator'}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* --- CALL TO ACTION --- */}
      <section className="py-28 relative overflow-hidden">
        <div className="absolute inset-0 bg-slate-900" />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/80 to-slate-900" />
        
        {/* Animated Background Elements */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-600/20 rounded-full blur-[120px] mix-blend-screen" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-teal-600/20 rounded-full blur-[100px] mix-blend-screen" />
        
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center mx-auto mb-10 backdrop-blur-md border border-white/10 shadow-2xl">
            <Lock className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-white mb-6 tracking-tight leading-[1.1]">Siap Mengelola<br/>Anggaran?</h2>
          <p className="text-slate-300 text-lg md:text-xl mb-12 max-w-2xl mx-auto leading-relaxed">Login sekarang menggunakan akun kedinasan untuk mengakses fitur penuh sistem informasi SIPE'A Kejaksaan Negeri.</p>
          <Link href="/login" className="group inline-flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-900 font-black rounded-full shadow-2xl shadow-emerald-900/50 transition-all duration-300 hover:scale-105 active:scale-95 text-lg">
            Masuk ke Sistem SIPE'A <ArrowRight className="w-6 h-6 group-hover:translate-x-1.5 transition-transform duration-300" />
          </Link>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 shrink-0 opacity-80 hover:opacity-100 transition-opacity">
              <img src="/logo-kejaksaan.png" alt="Logo Kejaksaan" className="w-full h-full object-contain grayscale hover:grayscale-0 transition-all duration-500" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black text-slate-800 tracking-tight">SIPE'A</span>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kejaksaan Negeri</span>
            </div>
          </div>
          <p className="text-xs font-bold text-slate-400">© {new Date().getFullYear()} Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-2.5 px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Sistem Aktif</span>
          </div>
        </div>
      </footer>
    </div>
  );
}