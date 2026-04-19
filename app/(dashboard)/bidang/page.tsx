'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, Send, AlertCircle, Wallet, Activity, CheckCircle2, Clock, XCircle, Download, ChevronDown, ChevronUp } from 'lucide-react';
import { cetakDetailPengajuan } from '@/lib/pdfGenerator';

const RO_PER_BIDANG: Record<string, string[]> = {
  'Pembinaan': ['001.01.A (Gaji & Tunjangan)', '001.02.B (Operasional Kantor)', '001.03.C (Pemeliharaan)'],
  'Intel': ['002.01.A (Penyelidikan)', '002.02.B (Pengamanan)', '002.03.C (Penerangan Hukum)'],
  'Pidsus': ['003.01.A (Penyidikan Korupsi)', '003.02.B (Penuntutan Pidsus)', '003.03.C (Eksekusi)'],
  'Pidum': ['004.01.A (Pra-Penuntutan)', '004.02.B (Penuntutan Pidum)', '004.03.C (Sidang Keliling)'],
  'Datun': ['005.01.A (Bantuan Hukum)', '005.02.B (Pertimbangan Hukum)', '005.03.C (Tindakan Hukum Lain)'],
};

const STATUS_CFG = {
  menunggu: { label: 'Menunggu Review', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', icon: Clock },
  disetujui: { label: 'Disetujui', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: CheckCircle2 },
  ditolak: { label: 'Ditolak', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', icon: XCircle },
};

export default function InputAnggaranPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [budgetInfo, setBudgetInfo] = useState({ pagu_total: 0, sisa_anggaran: 0 });
  const [formData, setFormData] = useState({ bidang: '', ro: '', jenis_akun: '', tanggal: '', nota: '', sprint: '' });
  const [items, setItems] = useState([{ item: '', nominal: 0 }]);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const bidangRef = useRef('');

  const fetchBudget = useCallback(async (bidangName: string) => {
    if (!bidangName) return;
    const { data } = await supabase.from('master_anggaran').select('*').ilike('bidang', bidangName).single();
    if (data) setBudgetInfo({ pagu_total: Number(data.pagu_total) || 0, sisa_anggaran: Number(data.sisa_anggaran) || 0 });
  }, []);

  const fetchRiwayat = useCallback(async (userId: string) => {
    const { data } = await supabase.from('anggaran').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (data) setRiwayat(data);
  }, []);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', userData.user.id).single();
      if (profile && mounted) {
        setUserProfile(profile);
        bidangRef.current = profile.bidang;
        const defaultRO = RO_PER_BIDANG[profile.bidang]?.[0] || '';
        setFormData(prev => ({ ...prev, bidang: profile.bidang, ro: defaultRO }));
        await fetchBudget(profile.bidang);
        await fetchRiwayat(userData.user.id);
      }
    };
    init();

    const ch = supabase.channel('bidang-sync')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'master_anggaran' }, payload => {
        if (payload.new.bidang?.toLowerCase() === bidangRef.current?.toLowerCase()) {
          setBudgetInfo({ pagu_total: Number(payload.new.pagu_total) || 0, sisa_anggaran: Number(payload.new.sisa_anggaran) || 0 });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anggaran' }, async () => {
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) fetchRiwayat(userData.user.id);
      })
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(ch); };
  }, [fetchBudget, fetchRiwayat]);

  const handleAddItem = () => setItems([...items, { item: '', nominal: 0 }]);
  const handleRemoveItem = (i: number) => { if (items.length > 1) setItems(items.filter((_, idx) => idx !== i)); };
  const updateItem = (i: number, field: string, value: any) => {
    const n = [...items]; n[i] = { ...n[i], [field]: value }; setItems(n);
  };
  const calculateTotal = () => items.reduce((s, c) => s + (Number(c.nominal) || 0), 0);

  const handleSubmit = async () => {
    const total = calculateTotal();
    if (total <= 0) { alert('Total pengajuan harus lebih dari Rp 0.'); return; }
    if (total > budgetInfo.sisa_anggaran) { alert(`Total (Rp ${total.toLocaleString('id-ID')}) melebihi Sisa Pagu (Rp ${budgetInfo.sisa_anggaran.toLocaleString('id-ID')}).`); return; }
    if (!formData.tanggal) { alert('Tanggal wajib diisi.'); return; }
    if (!formData.ro) { alert('Rincian Output (RO) wajib dipilih.'); return; }

    setLoading(true);
    const payload = { ...formData, user_id: userProfile.id, items: JSON.stringify(items), total_nominal: total, status: 'menunggu' };
    const { error } = await supabase.from('anggaran').insert([payload]);

    if (error) { alert('Gagal menyimpan: ' + error.message); }
    else {
      setSubmitted(true);
      setFormData(prev => ({ ...prev, jenis_akun: '', tanggal: '', nota: '', sprint: '' }));
      setItems([{ item: '', nominal: 0 }]);
      setTimeout(() => setSubmitted(false), 4000);
    }
    setLoading(false);
  };

  const total = calculateTotal();
  const isOverBudget = total > budgetInfo.sisa_anggaran;
  const progressPersen = budgetInfo.pagu_total > 0 ? ((budgetInfo.pagu_total - budgetInfo.sisa_anggaran) / budgetInfo.pagu_total) * 100 : 0;
  const formatRp = (n: number) => 'Rp ' + Number(n).toLocaleString('id-ID');

  const parseItems = (rawItems: any) => {
    if (!rawItems) return [];
    if (Array.isArray(rawItems)) return rawItems;
    try { return JSON.parse(rawItems); } catch { return []; }
  };

  if (!userProfile) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-400 text-sm">Memuat data anggaran...</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      {/* Header */}
      <div>
        <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Bidang {formData.bidang}</p>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Formulir Penyerapan</h1>
        <p className="text-slate-500 mt-1 text-sm">Ajukan pencairan dana ke Bendahara dengan mengisi formulir berikut.</p>
      </div>

      {/* Success Banner */}
      {submitted && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="font-black text-emerald-800">Pengajuan berhasil dikirim ke Bendahara!</p>
            <p className="text-emerald-600 text-sm mt-0.5">Status: Menunggu review. Pantau di riwayat pengajuan di bawah.</p>
          </div>
        </div>
      )}

      {/* Budget Info Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-emerald-600 text-white rounded-2xl p-6 shadow-lg shadow-emerald-200 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-6 -mt-6" />
          <div className="flex items-center gap-3 mb-3 relative">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center"><Wallet className="w-5 h-5" /></div>
            <p className="text-emerald-200 text-xs font-black uppercase tracking-wider">Sisa Pagu Tersedia</p>
          </div>
          <h2 className="text-3xl font-black relative font-mono">{formatRp(budgetInfo.sisa_anggaran)}</h2>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-emerald-300 mb-1">
              <span>Sudah terpakai</span>
              <span className="font-bold">{progressPersen.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all ${progressPersen > 80 ? 'bg-amber-300' : 'bg-white/70'}`} style={{ width: `${Math.min(progressPersen, 100)}%` }} />
            </div>
          </div>
        </div>

        <div className="bg-white border border-blue-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center"><Activity className="w-5 h-5 text-blue-600" /></div>
            <p className="text-slate-500 text-xs font-black uppercase tracking-wider">Total Pagu DIPA Bidang</p>
          </div>
          <h2 className="text-3xl font-black text-slate-900 font-mono">{formatRp(budgetInfo.pagu_total)}</h2>
          <p className="text-slate-400 text-xs mt-2">Terpakai: <span className="font-bold text-slate-600">{formatRp(budgetInfo.pagu_total - budgetInfo.sisa_anggaran)}</span></p>
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-7 py-5 border-b border-slate-100 bg-slate-50/60">
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Detail Pengajuan</h2>
        </div>
        <div className="p-7 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Bidang locked */}
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Bidang Pengaju</label>
              <div className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3.5 text-slate-600 font-bold text-sm cursor-not-allowed">{formData.bidang || 'Memuat...'}</div>
            </div>
            {/* RO */}
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Rincian Output (RO)</label>
              <select value={formData.ro} onChange={e => setFormData({ ...formData, ro: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-800 font-medium text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-400 outline-none transition-all shadow-sm">
                {formData.bidang && RO_PER_BIDANG[formData.bidang]
                  ? RO_PER_BIDANG[formData.bidang].map(ro => <option key={ro} value={ro}>{ro}</option>)
                  : <option>Memuat RO...</option>}
              </select>
            </div>
            {/* Tanggal */}
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Tanggal</label>
              <input type="date" value={formData.tanggal} onChange={e => setFormData({ ...formData, tanggal: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-800 text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-400 outline-none transition-all shadow-sm" />
            </div>
            {/* Sprint */}
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">No. Sprint</label>
              <input type="text" value={formData.sprint} onChange={e => setFormData({ ...formData, sprint: e.target.value })}
                placeholder="Print-123/P.4.19/..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-800 text-sm placeholder-slate-300 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-400 outline-none transition-all shadow-sm" />
            </div>
            {/* Jenis Akun */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Jenis Akun / Kegiatan</label>
              <input type="text" value={formData.jenis_akun} onChange={e => setFormData({ ...formData, jenis_akun: e.target.value })}
                placeholder="Deskripsi singkat keperluan dana..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-slate-800 text-sm placeholder-slate-300 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-400 outline-none transition-all shadow-sm" />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4">Rincian Pengeluaran</h3>
            <div className="space-y-3">
              {items.map((it, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row items-center gap-3 bg-slate-50 border border-slate-200 hover:border-emerald-300 p-3 rounded-xl transition-colors shadow-sm">
                  <input type="text" value={it.item} onChange={e => updateItem(idx, 'item', e.target.value)}
                    placeholder="Nama barang / kegiatan"
                    className="flex-1 bg-transparent text-slate-800 placeholder-slate-300 text-sm font-medium outline-none w-full px-2 py-1" />
                  <div className="relative w-full sm:w-56 shrink-0">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">Rp</span>
                    <input type="number" value={it.nominal || ''} onChange={e => updateItem(idx, 'nominal', e.target.value)} placeholder="0"
                      className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-right font-black text-slate-800 text-sm focus:outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10 transition-all" />
                  </div>
                  {items.length > 1 && (
                    <button onClick={() => handleRemoveItem(idx)}
                      className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Total Row */}
            <div className="mt-5 flex flex-wrap justify-between items-center gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm">
              <button onClick={handleAddItem}
                className="flex items-center gap-2 text-sm text-emerald-700 font-bold bg-white border border-emerald-200 hover:bg-emerald-50 px-4 py-2.5 rounded-xl transition-all shadow-sm active:scale-95">
                <Plus className="w-4 h-4" /> Tambah Baris
              </button>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Usulan</p>
                <p className={`text-4xl font-black mt-1 font-mono ${isOverBudget ? 'text-red-500' : 'text-slate-900'}`}>{formatRp(total)}</p>
                {isOverBudget && (
                  <div className="flex items-center justify-end gap-1.5 text-xs text-red-600 font-bold mt-2 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200">
                    <AlertCircle className="w-3.5 h-3.5" /> Melebihi sisa anggaran!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 px-7 py-5 border-t border-slate-100 flex justify-end">
          <button onClick={handleSubmit} disabled={loading || isOverBudget || total === 0}
            className="flex items-center gap-2.5 px-8 py-3.5 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-lg shadow-emerald-200 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100">
            {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Menyimpan...</>
              : <><Send className="w-4 h-4" /> Ajukan ke Bendahara</>}
          </button>
        </div>
      </div>

      {/* Riwayat Pengajuan */}
      {riwayat.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-7 py-5 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Riwayat Pengajuan Saya</h2>
            <p className="text-xs text-slate-400 mt-0.5">{riwayat.length} pengajuan tercatat</p>
          </div>
          <div className="divide-y divide-slate-50">
            {riwayat.map(r => {
              const cfg = STATUS_CFG[(r.status as keyof typeof STATUS_CFG) || 'menunggu'];
              const StatusIcon = cfg.icon;
              const parsedItems = parseItems(r.items);
              const isExpanded = expandedId === r.id;

              return (
                <div key={r.id} className={`transition-colors ${isExpanded ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}>
                  <div className="px-7 py-4 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-800 text-sm">{r.ro || '-'}</p>
                        {r.sprint && <span className="text-[10px] bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded-md font-bold">{r.sprint}</span>}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {r.tanggal ? new Date(r.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
                        {r.jenis_akun && ` · ${r.jenis_akun}`}
                      </p>
                    </div>
                    <p className="font-black text-slate-900 font-mono text-base shrink-0">{formatRp(Number(r.total_nominal))}</p>
                    <div className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                      <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => setExpandedId(isExpanded ? null : r.id)}
                        className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-all" title="Detail rincian">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <button onClick={() => cetakDetailPengajuan({ ...r, items: parsedItems, profiles: { username: userProfile.username } })}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" title="Cetak PDF">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded items detail - BUG FIX: tampilan rincian yang benar */}
                  {isExpanded && (
                    <div className="px-7 pb-5">
                      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                          <p className="text-xs font-black text-slate-600 uppercase tracking-wider">Rincian Item Pengeluaran</p>
                        </div>
                        {parsedItems.length === 0 ? (
                          <div className="px-5 py-4 text-sm text-slate-400 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" /> Tidak ada rincian item tersimpan
                          </div>
                        ) : (
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-slate-100">
                                <th className="px-5 py-2.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider w-10">No</th>
                                <th className="px-5 py-2.5 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider">Uraian</th>
                                <th className="px-5 py-2.5 text-right text-[10px] font-black text-slate-400 uppercase tracking-wider w-44">Nominal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {parsedItems.map((it: any, idx: number) => (
                                <tr key={idx} className="hover:bg-slate-50">
                                  <td className="px-5 py-2.5 text-slate-400 text-xs">{idx + 1}</td>
                                  <td className="px-5 py-2.5 font-medium text-slate-700">{it.item || '-'}</td>
                                  <td className="px-5 py-2.5 text-right font-bold text-slate-800 font-mono">Rp {Number(it.nominal || 0).toLocaleString('id-ID')}</td>
                                </tr>
                              ))}
                              <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                                <td colSpan={2} className="px-5 py-3 font-black text-emerald-800 text-sm">TOTAL</td>
                                <td className="px-5 py-3 text-right font-black text-emerald-700 font-mono text-base">
                                  {formatRp(Number(r.total_nominal))}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}