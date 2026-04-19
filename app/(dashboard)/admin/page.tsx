'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { TrendingUp, DollarSign, FileCheck, Clock, CheckCircle2, XCircle, RefreshCw, BarChart3, Download, Eye, Wallet, ChevronUp, AlertCircle, PenTool, MapPin, User, FileSignature } from 'lucide-react';
import { cetakLaporanPDF, cetakDetailPengajuan } from '@/lib/pdfGenerator';

type Status = 'menunggu' | 'disetujui' | 'ditolak';

const STATUS = {
  menunggu: { label: 'Menunggu', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', icon: Clock },
  disetujui: { label: 'Disetujui', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: CheckCircle2 },
  ditolak: { label: 'Ditolak', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', icon: XCircle },
};

export default function AdminDashboardPage() {
  const [pengajuan, setPengajuan] = useState<any[]>([]);
  const [masterData, setMasterData] = useState<any[]>([]);
  const [satkerWallet, setSatkerWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('semua');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // === STATE UNTUK MODAL CETAK PDF ===
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printForm, setPrintForm] = useState({
    tempat: 'Rantau', // Default tempat Kejaksaan Negeri Rantau
    nama_bendahara: '',
    nip_bendahara: ''
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [pRes, mRes, wRes] = await Promise.all([
      supabase.from('anggaran').select('*, profiles(username, bidang)').order('created_at', { ascending: false }),
      supabase.from('master_anggaran').select('*').order('bidang'),
      supabase.from('satker_wallet').select('*').single(),
    ]);
    if (pRes.data) setPengajuan(pRes.data);
    if (mRes.data) setMasterData(mRes.data);
    if (wRes.data) setSatkerWallet(wRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
    const ch = supabase.channel('admin-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anggaran' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'master_anggaran' }, fetchAll)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchAll]);

  const updateStatus = async (row: any, newStatus: Status) => {
    if (updatingId) return;
    setUpdatingId(row.id);

    const prevStatus: Status = row.status || 'menunggu';
    const nominal = Number(row.total_nominal);

    const { error } = await supabase.from('anggaran').update({ status: newStatus }).eq('id', row.id);
    if (error) { alert('Gagal update status: ' + error.message); setUpdatingId(null); return; }

    const masterBidang = masterData.find(m => m.bidang?.toLowerCase() === row.bidang?.toLowerCase());

    if (masterBidang) {
      let deltaSisa = 0;
      if (prevStatus !== 'disetujui' && newStatus === 'disetujui') deltaSisa = -nominal;
      else if (prevStatus === 'disetujui' && newStatus !== 'disetujui') deltaSisa = +nominal;

      if (deltaSisa !== 0) {
        const sisaBaru = Math.max(0, Number(masterBidang.sisa_anggaran) + deltaSisa);
        await supabase.from('master_anggaran').update({ sisa_anggaran: sisaBaru }).eq('bidang', masterBidang.bidang);
      }
    }

    fetchAll();
    setUpdatingId(null);
  };

  // Fungsi Cetak yang baru (mengirim data form ke pdfGenerator)
  const handleCetakLaporan = (e: React.FormEvent) => {
    e.preventDefault();
    cetakLaporanPDF({
      masterAnggaran: masterData,
      pengajuan: pengajuan,
      satkerWallet,
      generatedAt: new Date().toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      ...printForm // Mengirim data TTD ke fungsi PDF
    });
    setShowPrintModal(false); // Tutup modal setelah cetak
  };

  const totalPagu = masterData.reduce((s, m) => s + Number(m.pagu_total), 0);
  const totalSisa = masterData.reduce((s, m) => s + Number(m.sisa_anggaran), 0);
  const totalTerserap = totalPagu - totalSisa;
  const persenSerap = totalPagu > 0 ? ((totalTerserap / totalPagu) * 100).toFixed(1) : '0';

  const counts = {
    menunggu: pengajuan.filter(p => p.status === 'menunggu').length,
    disetujui: pengajuan.filter(p => p.status === 'disetujui').length,
    ditolak: pengajuan.filter(p => p.status === 'ditolak').length,
  };

  const filtered = filterStatus === 'semua' ? pengajuan : pengajuan.filter(p => p.status === filterStatus);

  return (
    <div style={{ fontFamily: "'Sora', system-ui, sans-serif" }} className="relative">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Admin · Dashboard</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Monitoring Realisasi</h1>
          <p className="text-slate-500 text-sm mt-1">Pantau serapan anggaran seluruh bidang secara real-time</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={fetchAll} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 text-sm font-bold shadow-sm transition-all hover:-translate-y-0.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          
          {/* Tombol Cetak Sekarang Membuka Modal */}
          <button onClick={() => setShowPrintModal(true)} className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-200 transition-all hover:-translate-y-0.5 active:translate-y-0">
            <Download className="w-4 h-4" /> Download PDF Laporan
          </button>
        </div>
      </div>

      {/* --- MODAL FORM TTD PDF --- */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowPrintModal(false)} />
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative z-10 overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-emerald-50 px-6 py-5 border-b border-emerald-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0">
                <FileSignature className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-black text-slate-800">Pengaturan Tanda Tangan</h3>
                <p className="text-xs text-emerald-600 font-bold">Kolom TTD Laporan PDF</p>
              </div>
            </div>
            
            <form onSubmit={handleCetakLaporan} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tempat & Tanggal</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" required value={printForm.tempat} onChange={e => setPrintForm({...printForm, tempat: e.target.value})} className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all" placeholder="Misal: Rantau" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Bendahara</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" required value={printForm.nama_bendahara} onChange={e => setPrintForm({...printForm, nama_bendahara: e.target.value})} className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all" placeholder="Nama Lengkap & Gelar" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">NIP / NRP</label>
                <div className="relative">
                  <PenTool className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" required value={printForm.nip_bendahara} onChange={e => setPrintForm({...printForm, nip_bendahara: e.target.value})} className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all" placeholder="Nomor Induk Pegawai" />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowPrintModal(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors text-sm">Batal</button>
                <button type="submit" className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-emerald-700 shadow-md shadow-slate-200 transition-all text-sm flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Cetak Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* --- END MODAL --- */}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Pagu DIPA', value: `Rp ${(totalPagu/1e6).toFixed(1)}M`, sub: `Rp ${totalPagu.toLocaleString('id-ID')}`, icon: Wallet, bg: 'bg-blue-50', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', borderColor: 'border-blue-200' },
          { label: 'Terserap', value: `Rp ${(totalTerserap/1e6).toFixed(1)}M`, sub: `${persenSerap}% dari pagu`, icon: TrendingUp, bg: 'bg-emerald-50', iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', borderColor: 'border-emerald-200' },
          { label: 'Sisa Anggaran', value: `Rp ${(totalSisa/1e6).toFixed(1)}M`, sub: 'Belum terserap', icon: DollarSign, bg: 'bg-amber-50', iconBg: 'bg-amber-100', iconColor: 'text-amber-600', borderColor: 'border-amber-200' },
          { label: 'Total Pengajuan', value: `${pengajuan.length}`, sub: `${counts.menunggu} menunggu`, icon: FileCheck, bg: 'bg-purple-50', iconBg: 'bg-purple-100', iconColor: 'text-purple-600', borderColor: 'border-purple-200' },
        ].map((s, i) => (
          <div key={i} className={`${s.bg} border ${s.borderColor} rounded-2xl p-5 shadow-sm`}>
            <div className={`w-10 h-10 ${s.iconBg} rounded-xl flex items-center justify-center mb-4`}>
              <s.icon className={`w-5 h-5 ${s.iconColor}`} />
            </div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{s.label}</p>
            <p className="text-2xl font-black text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Progress Per Bidang */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center"><BarChart3 className="w-4 h-4 text-emerald-600" /></div>
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Progres Serapan per Bidang</h2>
        </div>
        <div className="space-y-4">
          {masterData.map(m => {
            const terpakai = Number(m.pagu_total) - Number(m.sisa_anggaran);
            const persen = Number(m.pagu_total) > 0 ? (terpakai / Number(m.pagu_total)) * 100 : 0;
            const barColor = persen >= 80 ? 'bg-emerald-500' : persen < 40 ? 'bg-red-400' : 'bg-amber-400';
            return (
              <div key={m.bidang} className="flex items-center gap-4">
                <div className="w-28 shrink-0">
                  <span className="text-sm font-bold text-slate-700">{m.bidang}</span>
                </div>
                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${barColor} rounded-full transition-all duration-700`} style={{ width: `${Math.min(persen, 100)}%` }} />
                </div>
                <div className="flex items-center gap-3 shrink-0 w-64">
                  <span className={`text-sm font-black w-12 text-right ${persen >= 80 ? 'text-emerald-600' : persen < 40 ? 'text-red-500' : 'text-amber-600'}`}>{persen.toFixed(0)}%</span>
                  <span className="text-xs text-slate-400 hidden md:block">Rp {terpakai.toLocaleString('id-ID')} / {Number(m.pagu_total).toLocaleString('id-ID')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pengajuan Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <div>
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Daftar Pengajuan Anggaran</h2>
            <p className="text-xs text-slate-400 mt-0.5">{filtered.length} dari {pengajuan.length} pengajuan</p>
          </div>
          <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
            {[
              { key: 'semua', label: 'Semua', count: pengajuan.length },
              { key: 'menunggu', label: 'Menunggu', count: counts.menunggu },
              { key: 'disetujui', label: 'Disetujui', count: counts.disetujui },
              { key: 'ditolak', label: 'Ditolak', count: counts.ditolak },
            ].map(tab => (
              <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filterStatus === tab.key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {tab.label} <span className={`ml-1 ${filterStatus === tab.key ? 'opacity-70' : 'text-slate-400'}`}>({tab.count})</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Memuat data...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileCheck className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 font-bold text-sm">Tidak ada pengajuan</p>
          </div>
        ) : (
          <div>
            {filtered.map(row => {
              const cfg = STATUS[(row.status as Status) || 'menunggu'];
              const StatusIcon = cfg.icon;
              const isExpanded = expandedId === row.id;
              let items: any[] = [];
              try { items = Array.isArray(row.items) ? row.items : JSON.parse(row.items || '[]'); } catch {}

              return (
                <div key={row.id} className={`border-b border-slate-100 last:border-0 transition-colors ${isExpanded ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}>
                  <div className="px-6 py-4 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0 border border-emerald-200">
                        <span className="text-emerald-700 text-xs font-black">{(row.bidang||'??').substring(0,2).toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-sm">{row.bidang}</p>
                        <p className="text-xs text-slate-400 truncate">{row.profiles?.username} · {row.tanggal ? new Date(row.tanggal).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}) : '-'}</p>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 hidden md:block">
                      <p className="text-sm text-slate-600 truncate max-w-xs font-medium">{row.ro || '-'}</p>
                      {row.jenis_akun && <p className="text-xs text-slate-400 truncate max-w-xs">{row.jenis_akun}</p>}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-black text-slate-900 text-base">Rp {Number(row.total_nominal).toLocaleString('id-ID')}</p>
                      <p className="text-xs text-slate-400">{items.length} item rincian</p>
                    </div>

                    <div className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                      <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
                    </div>

                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => setExpandedId(isExpanded ? null : row.id)}
                        className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-all" title="Lihat detail">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {row.status === 'menunggu' && (
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => updateStatus(row, 'disetujui')} disabled={!!updatingId}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all active:scale-95 disabled:opacity-50">
                          {updatingId === row.id ? '...' : 'Setujui'}
                        </button>
                        <button onClick={() => updateStatus(row, 'ditolak')} disabled={!!updatingId}
                          className="px-3 py-1.5 bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-lg transition-all disabled:opacity-50">
                          Tolak
                        </button>
                      </div>
                    )}
                    {row.status === 'disetujui' && (
                      <button onClick={() => updateStatus(row, 'ditolak')} disabled={!!updatingId}
                        className="px-3 py-1.5 bg-white border border-slate-200 text-slate-500 text-xs font-bold rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all disabled:opacity-50 shrink-0">
                        Batalkan
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="px-6 pb-5 pt-1">
                      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                          <div>
                            <p className="text-xs font-black text-slate-700 uppercase tracking-wider">Rincian Pengeluaran</p>
                            {row.ro && <p className="text-xs text-slate-400 mt-0.5">{row.ro}</p>}
                          </div>
                          {row.sprint && <span className="text-xs bg-blue-50 border border-blue-200 text-blue-700 px-2 py-1 rounded-lg font-bold">Sprint: {row.sprint}</span>}
                        </div>
                        {items.length === 0 ? (
                          <div className="px-4 py-4 flex items-center gap-2 text-slate-400 text-sm">
                            <AlertCircle className="w-4 h-4" /> Tidak ada rincian item
                          </div>
                        ) : (
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-slate-100">
                                <th className="px-4 py-2.5 text-left text-xs font-black text-slate-400 uppercase tracking-wider">No</th>
                                <th className="px-4 py-2.5 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Uraian Barang / Kegiatan</th>
                                <th className="px-4 py-2.5 text-right text-xs font-black text-slate-400 uppercase tracking-wider">Nominal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {items.map((it: any, idx: number) => (
                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-4 py-2.5 text-slate-400 text-xs">{idx + 1}</td>
                                  <td className="px-4 py-2.5 font-medium text-slate-700">{it.item || '-'}</td>
                                  <td className="px-4 py-2.5 text-right font-bold text-slate-800 font-mono">Rp {Number(it.nominal || 0).toLocaleString('id-ID')}</td>
                                </tr>
                              ))}
                              <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                                <td colSpan={2} className="px-4 py-3 font-black text-emerald-800 text-sm">TOTAL</td>
                                <td className="px-4 py-3 text-right font-black text-emerald-700 font-mono text-base">Rp {Number(row.total_nominal).toLocaleString('id-ID')}</td>
                              </tr>
                            </tbody>
                          </table>
                        )}
                        {row.nota && (
                          <div className="px-4 py-3 border-t border-slate-100 bg-amber-50">
                            <p className="text-xs text-amber-700"><span className="font-bold">Catatan:</span> {row.nota}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}