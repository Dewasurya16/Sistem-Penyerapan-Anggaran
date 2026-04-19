// ================================================================
// FILE: setup-page.tsx  →  app/setup/page.tsx
// ================================================================
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle2, XCircle, Shield, Users, AlertTriangle } from 'lucide-react';

const AKUN_LIST = [
  { email: 'admin@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'admin', bidang: 'Bendahara', username: 'Admin Bendahara' },
  { email: 'pidsus@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'user', bidang: 'Pidsus', username: 'Tim Pidsus' },
  { email: 'pidum@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'user', bidang: 'Pidum', username: 'Tim Pidum' },
  { email: 'intel@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'user', bidang: 'Intel', username: 'Tim Intel' },
  { email: 'datun@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'user', bidang: 'Datun', username: 'Tim Datun' },
  { email: 'pembinaan@kejaksaan.go.id', pass: 'Kejaksaan123!', role: 'user', bidang: 'Pembinaan', username: 'Tim Pembinaan' },
];

export default function SetupPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string }[]>([]);
  const [done, setDone] = useState(false);

  const generateAccounts = async () => {
    setLoading(true);
    setStatus([]);
    setDone(false);

    for (const akun of AKUN_LIST) {
      const { data, error } = await supabase.auth.signUp({
        email: akun.email,
        password: akun.pass,
      });

      if (error) {
        setStatus(prev => [...prev, { type: 'error', msg: `Gagal buat ${akun.email}: ${error.message}` }]);
        continue;
      }

      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: data.user.id,
          username: akun.username,
          role: akun.role,
          bidang: akun.bidang,
        });

        if (profileError) {
          setStatus(prev => [...prev, { type: 'error', msg: `Profil gagal ${akun.email}: ${profileError.message}` }]);
        } else {
          setStatus(prev => [...prev, { type: 'success', msg: `${akun.username} (${akun.email})` }]);
        }
      }
    }
    setLoading(false);
    setDone(true);
  };

  const successCount = status.filter(s => s.type === 'success').length;
  const errorCount = status.filter(s => s.type === 'error').length;

  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-[#030712] p-6"
      style={{ fontFamily: "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif" }}
    >
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/6 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-md relative z-10">
        
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl shadow-xl shadow-emerald-500/25 mb-4">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white">Setup Awal SIPE'A</h1>
          <p className="text-[#64748B] text-sm mt-1">Generate semua akun admin dan bidang</p>
        </div>

        {/* Warning */}
        <div className="bg-amber-500/8 border border-amber-500/15 rounded-2xl p-4 flex gap-3 mb-6">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-amber-400/80 text-sm leading-relaxed">
            Halaman ini hanya digunakan <strong className="text-amber-400">satu kali</strong> saat inisialisasi sistem. Jangan diakses ulang setelah setup selesai.
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#0D1117] border border-white/8 rounded-3xl p-7 shadow-2xl">
          
          {/* Account preview */}
          <div className="mb-6 space-y-2">
            <p className="text-xs font-black text-[#64748B] uppercase tracking-wider mb-3 flex items-center gap-2">
              <Users className="w-3.5 h-3.5" /> Akun yang akan dibuat ({AKUN_LIST.length})
            </p>
            {AKUN_LIST.map((akun, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2 bg-white/3 rounded-xl border border-white/5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black ${
                  akun.role === 'admin' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'bg-blue-500/15 text-blue-400 border border-blue-500/20'
                }`}>
                  {akun.username.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-bold truncate">{akun.username}</p>
                  <p className="text-[#484F58] text-[10px] truncate">{akun.email}</p>
                </div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${
                  akun.role === 'admin' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'
                }`}>
                  {akun.role}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={generateAccounts}
            disabled={loading || done}
            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/5 disabled:text-[#484F58] text-white font-black rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm shadow-lg shadow-emerald-500/20"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Membuat akun...</>
            ) : done ? (
              <><CheckCircle2 className="w-4 h-4" /> Setup Selesai</>
            ) : (
              'Generate Semua Akun'
            )}
          </button>

          {/* Status logs */}
          {status.length > 0 && (
            <div className="mt-5">
              {done && (
                <div className="flex items-center gap-4 mb-3 text-xs font-bold">
                  <span className="text-emerald-400">{successCount} berhasil</span>
                  {errorCount > 0 && <span className="text-red-400">{errorCount} gagal</span>}
                </div>
              )}
              <div className="bg-[#080D15] border border-white/5 rounded-2xl p-4 space-y-2 max-h-48 overflow-y-auto">
                {status.map((s, i) => (
                  <div key={i} className={`flex items-start gap-2 text-xs font-mono ${s.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {s.type === 'success'
                      ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      : <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    }
                    {s.msg}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}