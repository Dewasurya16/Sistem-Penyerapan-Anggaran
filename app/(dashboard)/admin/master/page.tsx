'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Edit2, Save, X, DollarSign, Coins, TrendingUp, Check, AlertCircle, RefreshCw } from 'lucide-react';

export default function MasterAnggaranPage() {
  const [masterData, setMasterData] = useState<any[]>([]);
  const [satkerWallet, setSatkerWallet] = useState<any>(null);
  const [editingBidang, setEditingBidang] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [savedBidang, setSavedBidang] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    const [mRes, wRes] = await Promise.all([
      supabase.from('master_anggaran').select('*').order('bidang'),
      // Gunakan maybeSingle agar tidak error jika dompet satker masih kosong
      supabase.from('satker_wallet').select('*').limit(1).maybeSingle(),
    ]);
    if (mRes.data) setMasterData(mRes.data);
    if (wRes.data) setSatkerWallet(wRes.data);
  }, []);

  useEffect(() => { 
    fetchAll(); 
    // Sensor Real-time
    const channel = supabase.channel('master-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'master_anggaran' }, fetchAll)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchAll]);

  const handleEdit = (bidang: string, currentPagu: number) => {
    setEditingBidang(bidang);
    setEditValue(currentPagu);
  };

  const handleSave = async (bidang: string, sisaLama: number, paguLama: number) => {
    setLoading(true);

    const terpakai = Number(paguLama) - Number(sisaLama);
    const sisaBaru = Math.max(0, Number(editValue) - terpakai);

    // 1. Simpan ke master anggaran dan TAMBAHKAN .select() untuk mengecek apakah benar-benar tersimpan
    const { data, error } = await supabase.from('master_anggaran')
      .update({ pagu_total: editValue, sisa_anggaran: sisaBaru })
      .eq('bidang', bidang)
      .select();

    // JIKA ERROR ATAU DATA TIDAK TERSIMPAN (diblokir database), HENTIKAN PROSES!
    if (error || !data || data.length === 0) { 
      alert('Gagal menyimpan! Pagu bidang gagal di-update. Uang Satker batal dipotong.'); 
      setLoading(false); 
      return; 
    }

    // 2. Sinkronisasi ke Saldo Satker (Hanya berjalan JIKA langkah 1 di atas sukses 100%)
    if (satkerWallet) {
      const allBidang = masterData.map(m => m.bidang === bidang ? { ...m, pagu_total: editValue } : m);
      const totalAlokasi = allBidang.reduce((s, m) => s + Number(m.pagu_total), 0);
      const saldoBaru = Number(satkerWallet.total_pagu) - totalAlokasi;
      
      await supabase.from('satker_wallet')
        .update({ saldo_saat_ini: Math.max(0, saldoBaru) })
        .eq('id', satkerWallet.id);
    }

    setEditingBidang(null);
    setSavedBidang(bidang);
    setTimeout(() => setSavedBidang(null), 2500);
    fetchAll();
    setLoading(false);
  };
  const totalPagu = masterData.reduce((s, m) => s + Number(m.pagu_total), 0);
  const totalSisa = masterData.reduce((s, m) => s + Number(m.sisa_anggaran), 0);
  const saldoSatker = satkerWallet ? Number(satkerWallet.saldo_saat_ini) : 0;
  const formatRp = (n: number) => 'Rp ' + Number(n).toLocaleString('id-ID');

  return (
    <div className="max-w-5xl mx-auto space-y-6" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Admin · Manajemen Pusat</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Alokasi Pagu Bidang</h1>
          <p className="text-slate-500 text-sm mt-1">Distribusi DIPA pusat ke masing-masing bidang operasional.</p>
        </div>
        <button onClick={fetchAll} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 text-sm font-bold hover:bg-slate-50 shadow-sm transition-all">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* --- SUMMARY CARDS --- */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Pagu Satker', value: formatRp(satkerWallet?.total_pagu || 0), color: 'text-slate-900', bg: 'bg-slate-50 border-slate-200', icon: '🏛️' },
          { label: 'Dialokasikan', value: formatRp(totalPagu), color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', icon: '📤' },
          { label: 'Saldo Satker Sisa', value: formatRp(saldoSatker), color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', icon: '💰' },
          { label: 'Total Sisa Bidang', value: formatRp(totalSisa), color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: '✅' },
        ].map((c, i) => (
          <div key={i} className={`${c.bg} border rounded-2xl p-4 shadow-sm`}>
            <p className="text-lg mb-2">{c.icon}</p>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">{c.label}</p>
            <p className={`text-base font-black ${c.color} font-mono leading-tight`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* --- NOTIFIKASI SALDO --- */}
      {saldoSatker > 0 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3 items-center shadow-sm">
          <DollarSign className="w-5 h-5 text-blue-500 shrink-0" />
          <p className="text-blue-800 text-sm"><span className="font-bold">Saldo satker tersedia:</span> {formatRp(saldoSatker)} — Dapat dialokasikan.</p>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 items-center shadow-sm">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
          <p className="text-amber-800 text-sm font-medium"><span className="font-bold">Perhatian:</span> Saldo satker kosong atau belum diatur.</p>
        </div>
      )}

      {/* --- TABLE --- */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
          <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
            <Coins className="w-4 h-4 text-amber-600" />
          </div>
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Tabel Distribusi Anggaran</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-white">
                {['Bidang & Serapan', 'Pagu DIPA Total', 'Terpakai', 'Sisa Anggaran', 'Aksi'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {masterData.map(row => {
                const terpakai = Number(row.pagu_total) - Number(row.sisa_anggaran);
                const persen = Number(row.pagu_total) > 0 ? (terpakai / Number(row.pagu_total)) * 100 : 0;
                const isEditing = editingBidang === row.bidang;
                const justSaved = savedBidang === row.bidang;
                const barColor = persen >= 80 ? 'bg-emerald-500' : persen < 40 ? 'bg-red-400' : 'bg-amber-400';

                return (
                  <tr key={row.bidang} className={`transition-colors ${isEditing ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'}`}>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center border border-slate-200 shadow-sm shrink-0">
                          <span className="text-slate-700 text-xs font-black">{row.bidang.substring(0,2).toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-black text-slate-900">{row.bidang}</p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.min(persen,100)}%` }} />
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold">{persen.toFixed(0)}% terserap</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      {isEditing ? (
                        <div className="relative max-w-[200px]">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">Rp</span>
                          <input type="number" value={editValue} onChange={e => setEditValue(Number(e.target.value))} autoFocus
                            className="w-full pl-9 pr-3 py-2.5 bg-white border-2 border-blue-400 rounded-xl text-slate-900 font-black text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/15 text-right" />
                        </div>
                      ) : (
                        <p className="font-black text-slate-900 font-mono">{formatRp(Number(row.pagu_total))}</p>
                      )}
                    </td>

                    <td className="px-6 py-5">
                      <p className="font-bold text-slate-500 font-mono text-sm">{formatRp(terpakai)}</p>
                    </td>

                    <td className="px-6 py-5">
                      <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl shadow-sm">
                        <p className="font-black text-emerald-700 font-mono text-sm">{formatRp(Number(row.sisa_anggaran))}</p>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      {justSaved ? (
                        <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold"><Check className="w-4 h-4" /> Tersimpan</div>
                      ) : isEditing ? (
                        <div className="flex gap-2">
                          <button onClick={() => setEditingBidang(null)} className="p-2 text-slate-500 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 rounded-xl transition-all shadow-sm"><X className="w-4 h-4" /></button>
                          <button onClick={() => handleSave(row.bidang, row.sisa_anggaran, row.pagu_total)} disabled={loading} className="p-2 text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-40">
                            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => handleEdit(row.bidang, row.pagu_total)} className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm">
                          <Edit2 className="w-3.5 h-3.5" /> Edit Pagu
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}