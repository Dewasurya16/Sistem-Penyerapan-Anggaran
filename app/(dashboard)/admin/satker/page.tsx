'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Wallet, Landmark, Save, RefreshCw, TrendingUp, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';

// ============================================================
// SINKRONISASI: satker_wallet ↔ master_anggaran
// Saldo satker = total_pagu - Σ(pagu bidang yang sudah dialokasikan)
// ============================================================

export default function SatkerBudgetPage() {
  const [wallet, setWallet] = useState<any>(null);
  const [masterData, setMasterData] = useState<any[]>([]);
  const [newPagu, setNewPagu] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    const [wRes, mRes] = await Promise.all([
      supabase.from('satker_wallet').select('*').single(),
      supabase.from('master_anggaran').select('*'),
    ]);
    if (wRes.data) { setWallet(wRes.data); setNewPagu(wRes.data.total_pagu); }
    if (mRes.data) setMasterData(mRes.data);
  };

  // Total yang sudah dialokasikan ke bidang
  const totalAlokasiKeBidang = masterData.reduce((s, m) => s + Number(m.pagu_total), 0);

  const updateBudget = async () => {
    if (newPagu < totalAlokasiKeBidang) {
      alert(`Pagu baru (Rp ${newPagu.toLocaleString('id-ID')}) tidak boleh lebih kecil dari total alokasi bidang (Rp ${totalAlokasiKeBidang.toLocaleString('id-ID')}). Kurangi pagu bidang terlebih dahulu.`);
      return;
    }
    setLoading(true);
    // Saldo saat ini = pagu baru - total yang sudah dialokasikan ke bidang
    const saldoBaru = newPagu - totalAlokasiKeBidang;
    const { error } = await supabase.from('satker_wallet')
      .update({ total_pagu: newPagu, saldo_saat_ini: saldoBaru })
      .eq('nama_dipa', 'DIPA UTAMA KEJAKSAAN');

    if (!error) { setSaved(true); fetchAll(); setTimeout(() => setSaved(false), 3000); }
    setLoading(false);
  };

  const formatRp = (n: number) => 'Rp ' + Number(n).toLocaleString('id-ID');
  const saldoTersedia = wallet ? Number(wallet.total_pagu) - totalAlokasiKeBidang : 0;
  const persenAlokasi = wallet && wallet.total_pagu > 0 ? (totalAlokasiKeBidang / Number(wallet.total_pagu)) * 100 : 0;

  if (!wallet) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-400 text-sm animate-pulse">Menghubungkan ke brankas...</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Admin · Bendahara</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Pagu Satuan Kerja</h1>
          <p className="text-slate-500 text-sm mt-1">Manajemen saldo pusat DIPA Utama Kejaksaan Negeri</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl shadow-sm">
          <Landmark className="w-4 h-4 text-emerald-600" />
          <span className="text-emerald-700 text-sm font-bold">TA 2026</span>
        </div>
      </div>

      {saved && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-emerald-700 text-sm font-bold">Anggaran satker berhasil diperbarui dan sinkron!</p>
        </div>
      )}

      {/* Saldo Card */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-8 text-white shadow-xl shadow-emerald-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-12 -mt-12" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full -ml-8 -mb-8" />
        <Wallet className="w-10 h-10 text-emerald-200 mb-5 relative z-10" />
        <p className="text-emerald-200 text-xs font-black uppercase tracking-widest mb-2">Saldo Brankas Pusat (DIPA)</p>
        <h2 className="text-4xl font-black relative z-10">{formatRp(wallet.saldo_saat_ini)}</h2>
        <div className="mt-5 flex items-center gap-2 relative z-10">
          <TrendingUp className="w-4 h-4 text-emerald-300" />
          <span className="text-sm text-emerald-200 font-semibold">Dana tersedia untuk alokasi bidang</span>
        </div>
        {/* Progress bar alokasi */}
        <div className="mt-4 relative z-10">
          <div className="flex justify-between text-xs text-emerald-300 mb-1.5">
            <span>Sudah dialokasikan ke bidang</span>
            <span className="font-bold">{persenAlokasi.toFixed(1)}% ({formatRp(totalAlokasiKeBidang)})</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white/60 rounded-full transition-all duration-700" style={{ width: `${Math.min(persenAlokasi, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Input + Info Grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Input Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4">Perbarui Total Pagu DIPA</p>
          <div className="relative mb-4">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">Rp</span>
            <input type="number" value={newPagu} onChange={e => setNewPagu(Number(e.target.value))}
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-xl font-black text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all" />
          </div>
          <button onClick={updateBudget} disabled={loading}
            className="w-full py-3.5 bg-slate-900 hover:bg-black text-white font-black rounded-xl shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
            {loading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Menyimpan...</> : <><Save className="w-4 h-4" /> Simpan & Sinkron</>}
          </button>
        </div>

        {/* Info breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4">Rincian Anggaran</p>
          <div className="space-y-3">
            {[
              { label: 'Total Pagu DIPA', value: formatRp(Number(wallet.total_pagu)), color: 'text-slate-900', bg: 'bg-slate-50', border: 'border-slate-200' },
              { label: 'Dialokasikan ke Bidang', value: formatRp(totalAlokasiKeBidang), color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
              { label: 'Saldo Tersedia Satker', value: formatRp(Math.max(saldoTersedia, 0)), color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
            ].map((r, i) => (
              <div key={i} className={`${r.bg} border ${r.border} rounded-xl px-4 py-3 flex justify-between items-center`}>
                <span className="text-xs font-bold text-slate-500">{r.label}</span>
                <span className={`text-sm font-black ${r.color} font-mono`}>{r.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Distribusikan ke bidang melalui <strong className="text-slate-600">Alokasi Bidang</strong></span>
          </div>
        </div>
      </div>

      {/* Warning */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex gap-3 items-start shadow-sm">
        <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
        <p className="text-amber-800 text-sm leading-relaxed">
          <span className="font-bold">Perhatian:</span> Pagu baru tidak boleh kurang dari total yang sudah dialokasikan ke bidang ({formatRp(totalAlokasiKeBidang)}). Kurangi pagu bidang terlebih dahulu jika diperlukan. Perubahan ini akan otomatis menyinkronkan saldo brankas pusat.
        </p>
      </div>
    </div>
  );
}