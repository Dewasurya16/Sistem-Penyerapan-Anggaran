'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast'; // Pastikan react-hot-toast sudah di-install

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    
    if (authError) {
      toast.error('Email atau kata sandi salah!');
      setLoading(false);
      return;
    }

    if (data.user) {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, bidang')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) {
        toast.error('Data profil tidak ditemukan. Hubungi admin.');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      if (profile.role === 'admin') {
        toast.success('Selamat datang, Admin!');
        router.push('/admin');
      } else {
        toast.success(`Selamat datang, Tim Bidang ${profile.bidang}!`);
        router.push('/bidang');
      }
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col lg:flex-row bg-white selection:bg-emerald-200 selection:text-emerald-900"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      {/* =========================================================
          LEFT PANEL (Branding Area - Meniru referensi gambar) 
          ========================================================= */}
      <div className="hidden lg:flex w-[45%] bg-gradient-to-br from-emerald-800 to-emerald-600 relative flex-col justify-between p-16 overflow-hidden">
        
        {/* Efek Tekstur Noise & Garis Melengkung */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />
        
        {/* Dekorasi Garis Lengkung */}
        <div className="absolute -top-[20%] -left-[10%] w-[150%] h-[150%] pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full border-[1px] border-white/10 rounded-[100%] transform -rotate-12 scale-110" />
          <div className="absolute top-[5%] left-[5%] w-full h-full border-[1px] border-white/10 rounded-[100%] transform -rotate-12 scale-105" />
          <div className="absolute top-[10%] left-[10%] w-full h-full border-[1px] border-white/10 rounded-[100%] transform -rotate-12 scale-100" />
          <div className="absolute top-[15%] left-[15%] w-full h-full border-[1px] border-white/10 rounded-[100%] transform -rotate-12 scale-95" />
        </div>

        {/* Bintang / Ikon Atas */}
        <div className="relative z-10 text-white mt-8">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="2" x2="12" y2="22"></line>
            <line x1="2" y1="12" x2="22" y2="12"></line>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
            <line x1="4.93" y1="19.07" x2="19.07" y2="4.93"></line>
          </svg>
        </div>

        {/* Teks Utama */}
        <div className="relative z-10 -mt-20">
          <h1 className="text-5xl xl:text-[56px] font-bold text-white leading-[1.1] tracking-tight mb-6">
            Halo<br />SIPE'A! <span className="inline-block origin-bottom-right animate-wave">👋</span>
          </h1>
          <p className="text-emerald-50 text-lg leading-relaxed max-w-md font-medium opacity-90">
            Kelola penyerapan anggaran dengan mudah. Tingkatkan produktivitas melalui monitoring otomatis dan hemat banyak waktu!
          </p>
        </div>

        {/* Footer Kiri */}
        <div className="relative z-10">
          <p className="text-emerald-100/60 text-sm">
            © {new Date().getFullYear()} Kejaksaan Negeri. All rights reserved.
          </p>
        </div>
      </div>

      {/* =========================================================
          RIGHT PANEL (Form Login - Putih Bersih) 
          ========================================================= */}
      <div className="w-full lg:w-[55%] flex flex-col relative bg-white min-h-screen">
        
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 md:px-24 lg:px-32 xl:px-40 py-12">
          
          {/* Logo Brand di Kanan Atas Formulir */}
          <div className="flex items-center gap-3 mb-20 lg:absolute lg:top-12 lg:left-16 xl:left-24">
            <div className="w-8 h-8 shrink-0">
              <img src="/logo-kejaksaan.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">SIPE'A</span>
          </div>

          <div className="w-full max-w-sm">
            <h2 className="text-[28px] font-bold text-slate-900 mb-2 tracking-tight">Selamat Datang!</h2>
            <p className="text-slate-500 text-sm mb-10 leading-relaxed">
              Ada Kendala Bapak / Ibu ?  <Link href="/" className="font-bold text-slate-900 underline hover:text-emerald-600 transition-colors">Hubungi admin IT ya </Link>, prosesnya cepat dan gratis.
            </p>

            <form onSubmit={handleLogin} className="space-y-6">
              
              {/* Box Error dihapus karena sudah pakai Toast pop-up */}

              {/* Input Email (Gaya Bottom Border) */}
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Email Kedinasan"
                  className="w-full py-3 bg-transparent border-0 border-b-2 border-slate-200 focus:border-slate-900 focus:ring-0 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors px-0"
                />
              </div>

              {/* Input Password (Gaya Bottom Border) */}
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Kata Sandi"
                  className="w-full py-3 bg-transparent border-0 border-b-2 border-slate-200 focus:border-slate-900 focus:ring-0 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors px-0 tracking-widest"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !email || !password}
                className="w-full mt-8 py-3.5 bg-[#1A1A1A] hover:bg-black disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Login Sekarang'
                )}
              </button>
            </form>

            <div className="mt-8 text-center">
              <span className="text-sm text-slate-500">Lupa Akun ? </span>
              <button className="text-sm font-bold text-slate-900 hover:text-emerald-600 underline transition-colors">
                Hubungi Admin IT  Yah 
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Tambahan animasi wave tangan (opsional, diletakkan di global css, tapi kita inline-kan disini via style) */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes wave {
          0% { transform: rotate(0.0deg) }
          10% { transform: rotate(14.0deg) }
          20% { transform: rotate(-8.0deg) }
          30% { transform: rotate(14.0deg) }
          40% { transform: rotate(-4.0deg) }
          50% { transform: rotate(10.0deg) }
          60% { transform: rotate(0.0deg) }
          100% { transform: rotate(0.0deg) }
        }
        .animate-wave {
          animation: wave 2.5s infinite;
        }
      `}} />
    </div>
  );
}