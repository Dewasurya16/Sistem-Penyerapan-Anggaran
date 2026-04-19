// lib/pdfGenerator.ts
// ============================================================
// PDF Generator menggunakan browser print (tanpa dependensi)
// Menghasilkan PDF berkualitas tinggi dengan layout profesional
// ============================================================

export interface PengajuanData {
  id: string;
  bidang: string;
  ro: string;
  jenis_akun: string;
  tanggal: string;
  sprint: string;
  total_nominal: number;
  status: string;
  items: { item: string; nominal: number }[];
  profiles?: { username: string };
  created_at: string;
}

export interface LaporanData {
  masterAnggaran: { bidang: string; pagu_total: number; sisa_anggaran: number }[];
  pengajuan: PengajuanData[];
  satkerWallet?: { total_pagu: number; saldo_saat_ini: number };
  generatedAt?: string;
  // --- Tambahan Field untuk TTD ---
  tempat?: string;
  nama_bendahara?: string;
  nip_bendahara?: string;
}

const formatRp = (n: number) =>
  'Rp ' + Number(n).toLocaleString('id-ID');

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    menunggu: '#F59E0B',
    disetujui: '#10B981',
    ditolak: '#EF4444',
  };
  const label: Record<string, string> = {
    menunggu: 'Menunggu',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
  };
  const color = map[status] || '#6B7280';
  return `<span style="display:inline-block;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${color}20;color:${color};border:1px solid ${color}40">${label[status] || status}</span>`;
};

export function cetakLaporanPDF(data: LaporanData) {
  // Tangkap data TTD dari parameter
  const { masterAnggaran, pengajuan, tempat, nama_bendahara, nip_bendahara } = data;
  
  const now = new Date().toLocaleString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const totalPagu = masterAnggaran.reduce((s, m) => s + Number(m.pagu_total), 0);
  const totalSisa = masterAnggaran.reduce((s, m) => s + Number(m.sisa_anggaran), 0);
  const totalTerserap = totalPagu - totalSisa;
  const persenSerap = totalPagu > 0 ? ((totalTerserap / totalPagu) * 100).toFixed(1) : '0';

  const disetujui = pengajuan.filter(p => p.status === 'disetujui');
  const menunggu = pengajuan.filter(p => p.status === 'menunggu');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <title>Laporan Penyerapan Anggaran - SIPE'A</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Sora', Arial, sans-serif; font-size: 12px; color: #1e293b; background: white; padding: 0; }
    
    /* HEADER */
    .header { background: linear-gradient(135deg, #064e3b, #065f46, #047857); color: white; padding: 32px 48px; position: relative; overflow: hidden; }
    .header::after { content: ''; position: absolute; top: -40px; right: -40px; width: 200px; height: 200px; border-radius: 50%; background: rgba(255,255,255,0.05); }
    .header-logo { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
    .logo-box { width: 48px; height: 48px; background: rgba(255,255,255,0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; border: 2px solid rgba(255,255,255,0.2); }
    .header-title { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .header-sub { font-size: 11px; opacity: 0.7; text-transform: uppercase; letter-spacing: 2px; margin-top: 2px; }
    .header-meta { display: flex; gap: 32px; margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.15); }
    .header-meta-item { font-size: 11px; opacity: 0.8; }
    .header-meta-item strong { display: block; font-size: 13px; opacity: 1; font-weight: 700; }

    /* CONTENT */
    .content { padding: 32px 48px; }
    
    /* SECTION */
    .section { margin-bottom: 32px; }
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #059669; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
    .section-title::after { content: ''; flex: 1; height: 1px; background: #e2e8f0; }

    /* SUMMARY GRID */
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .summary-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .summary-card.green { background: #ecfdf5; border-color: #a7f3d0; }
    .summary-card.blue { background: #eff6ff; border-color: #bfdbfe; }
    .summary-card.amber { background: #fffbeb; border-color: #fde68a; }
    .summary-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #64748b; margin-bottom: 6px; }
    .summary-value { font-size: 18px; font-weight: 800; color: #0f172a; }
    .summary-card.green .summary-value { color: #065f46; }
    .summary-card.blue .summary-value { color: #1e40af; }
    .summary-card.amber .summary-value { color: #92400e; }

    /* TABLE */
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th { background: #f1f5f9; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; font-size: 10px; padding: 10px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
    td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    tr:hover td { background: #fafafa; }
    tr:last-child td { border-bottom: none; }
    .right { text-align: right; }
    .center { text-align: center; }
    .mono { font-family: 'Courier New', monospace; font-size: 11px; }
    .bold { font-weight: 700; }
    .text-sm { font-size: 10.5px; color: #64748b; margin-top: 2px; }

    /* PROGRESS BAR */
    .progress-wrap { background: #e2e8f0; border-radius: 4px; height: 6px; width: 80px; display: inline-block; vertical-align: middle; margin-left: 8px; }
    .progress-fill { height: 100%; border-radius: 4px; background: #10b981; }
    .progress-fill.amber { background: #f59e0b; }
    .progress-fill.red { background: #ef4444; }

    /* ITEMS TABLE */
    .items-sub { background: #f8fafc; border-radius: 8px; overflow: hidden; margin-top: 6px; }
    .items-sub td { padding: 6px 10px; font-size: 10.5px; border-bottom: 1px solid #f1f5f9; }
    .items-sub tr:last-child td { border-bottom: none; }

    /* FOOTER & TTD FORMATTING */
    .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-start; page-break-inside: avoid; }
    .footer-left { font-size: 10px; color: #64748b; line-height: 1.5; }
    
    .ttd-container { display: flex; gap: 60px; text-align: center; }
    .ttd-box { min-width: 220px; font-size: 11px; }
    .ttd-header { margin-bottom: 70px; line-height: 1.5; }
    .ttd-name { font-size: 12px; font-weight: 800; text-decoration: underline; margin-bottom: 4px; color: #0f172a; }
    .ttd-nip { font-size: 11px; color: #475569; }
    
    .page-break { page-break-before: always; }
    
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>

<div class="header">
  <div class="header-logo">
    <div class="logo-box">⚖</div>
    <div>
      <div class="header-title">LAPORAN PENYERAPAN ANGGARAN</div>
      <div class="header-sub">Sistem Informasi Penyerapan Anggaran · SIPE'A · Kejaksaan Negeri</div>
    </div>
  </div>
  <div class="header-meta">
    <div class="header-meta-item"><strong>${now}</strong>Waktu Cetak</div>
    <div class="header-meta-item"><strong>Tahun Anggaran 2024</strong>Periode</div>
    <div class="header-meta-item"><strong>DIPA UTAMA KEJAKSAAN</strong>Nama DIPA</div>
    <div class="header-meta-item"><strong>${persenSerap}%</strong>Tingkat Serapan</div>
  </div>
</div>

<div class="content">

  <div class="section">
    <div class="section-title">Ringkasan Eksekutif</div>
    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-label">Total Pagu DIPA</div>
        <div class="summary-value">${(totalPagu / 1000000).toFixed(2)}M</div>
        <div class="text-sm">${formatRp(totalPagu)}</div>
      </div>
      <div class="summary-card green">
        <div class="summary-label">Total Terserap</div>
        <div class="summary-value">${(totalTerserap / 1000000).toFixed(2)}M</div>
        <div class="text-sm">${formatRp(totalTerserap)}</div>
      </div>
      <div class="summary-card amber">
        <div class="summary-label">Sisa Anggaran</div>
        <div class="summary-value">${(totalSisa / 1000000).toFixed(2)}M</div>
        <div class="text-sm">${formatRp(totalSisa)}</div>
      </div>
      <div class="summary-card blue">
        <div class="summary-label">Pengajuan Disetujui</div>
        <div class="summary-value">${disetujui.length} item</div>
        <div class="text-sm">${menunggu.length} menunggu review</div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Realisasi Anggaran per Bidang</div>
    <table>
      <thead>
        <tr>
          <th>Bidang</th>
          <th class="right">Pagu DIPA</th>
          <th class="right">Terserap</th>
          <th class="right">Sisa Anggaran</th>
          <th class="center">% Serapan</th>
        </tr>
      </thead>
      <tbody>
        ${masterAnggaran.map(m => {
          const terpakai = Number(m.pagu_total) - Number(m.sisa_anggaran);
          const persen = m.pagu_total > 0 ? (terpakai / Number(m.pagu_total)) * 100 : 0;
          const colorClass = persen >= 80 ? '' : persen < 40 ? 'red' : 'amber';
          return `<tr>
            <td><span class="bold">${m.bidang}</span></td>
            <td class="right mono">${formatRp(Number(m.pagu_total))}</td>
            <td class="right mono bold">${formatRp(terpakai)}</td>
            <td class="right mono">${formatRp(Number(m.sisa_anggaran))}</td>
            <td class="center">
              <span class="bold">${persen.toFixed(1)}%</span>
              <span class="progress-wrap"><span class="progress-fill ${colorClass}" style="width:${Math.min(persen,100)}%"></span></span>
            </td>
          </tr>`;
        }).join('')}
        <tr style="background:#f1f5f9">
          <td class="bold">TOTAL</td>
          <td class="right mono bold">${formatRp(totalPagu)}</td>
          <td class="right mono bold">${formatRp(totalTerserap)}</td>
          <td class="right mono bold">${formatRp(totalSisa)}</td>
          <td class="center bold">${persenSerap}%</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="section page-break">
    <div class="section-title">Detail Seluruh Pengajuan Anggaran</div>
    <table>
      <thead>
        <tr>
          <th>Tanggal</th>
          <th>Bidang / Pengaju</th>
          <th>RO / Kegiatan</th>
          <th>No. Sprint</th>
          <th class="right">Total Nominal</th>
          <th class="center">Status</th>
        </tr>
      </thead>
      <tbody>
        ${pengajuan.map((p, idx) => {
          const items = Array.isArray(p.items) ? p.items : (typeof p.items === 'string' ? JSON.parse(p.items || '[]') : []);
          return `<tr>
            <td>${p.tanggal ? new Date(p.tanggal).toLocaleDateString('id-ID', {day:'numeric',month:'short',year:'numeric'}) : '-'}</td>
            <td>
              <span class="bold">${p.bidang || '-'}</span>
              <div class="text-sm">${p.profiles?.username || '-'}</div>
            </td>
            <td>
              <div style="max-width:200px">${p.ro || '-'}</div>
              ${p.jenis_akun ? `<div class="text-sm">${p.jenis_akun}</div>` : ''}
              ${items.length > 0 ? `
              <div class="items-sub" style="margin-top:6px">
                <table style="width:100%">
                  ${items.map((it: any) => `<tr class="items-sub"><td>${it.item || '-'}</td><td class="right mono">${formatRp(Number(it.nominal)||0)}</td></tr>`).join('')}
                </table>
              </div>` : ''}
            </td>
            <td>${p.sprint || '-'}</td>
            <td class="right mono bold">${formatRp(Number(p.total_nominal))}</td>
            <td class="center">${statusBadge(p.status || 'menunggu')}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>

  <div class="footer">
    <div class="footer-left">
      <div><strong>Sistem Informasi Penyerapan Anggaran (SIPE'A)</strong></div>
      <div>Kejaksaan Negeri</div>
      <div style="margin-top:4px">Dicetak secara otomatis dari sistem.</div>
    </div>
    
    <div class="ttd-container">
      <div class="ttd-box">
        <div class="ttd-header">
          <br>Mengetahui,<br><strong>Kepala Kejaksaan Negeri</strong>
        </div>
        <div class="ttd-name">.......................................................</div>
        <div class="ttd-nip">NIP. ........................................</div>
      </div>
      
      <div class="ttd-box">
        <div class="ttd-header">
          ${tempat || '........................'}, ${tanggalCetak}<br><strong>Bendahara Pengeluaran</strong>
        </div>
        <div class="ttd-name">${nama_bendahara || '.......................................................'}</div>
        <div class="ttd-nip">NIP. ${nip_bendahara || '........................................'}</div>
      </div>
    </div>

  </div>
</div>

<script>
  window.onload = function() { window.print(); }
</script>
</body>
</html>`;

  const printWindow = window.open('', '_blank', 'width=1200,height=800');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
  }
}

export function cetakDetailPengajuan(p: PengajuanData) {
  const items = Array.isArray(p.items) ? p.items : (typeof p.items === 'string' ? JSON.parse(p.items || '[]') : []);
  const now = new Date().toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <title>Nota Pengajuan Anggaran - ${p.bidang}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Sora', Arial, sans-serif; font-size: 12px; color: #1e293b; background: white; padding: 40px; max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 3px solid #065f46; margin-bottom: 28px; }
    .logo-area h1 { font-size: 20px; font-weight: 800; color: #065f46; }
    .logo-area p { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 2px; margin-top: 2px; }
    .nota-info { text-align: right; }
    .nota-info h2 { font-size: 16px; font-weight: 800; color: #1e293b; }
    .nota-info .status { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; margin-top: 6px; }
    .status-menunggu { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .status-disetujui { background: #d1fae5; color: #065f46; border: 1px solid #6ee7b7; }
    .status-ditolak { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border-radius: 12px; padding: 20px; margin-bottom: 24px; }
    .info-item label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 4px; }
    .info-item span { font-size: 13px; font-weight: 600; color: #1e293b; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { background: #065f46; color: white; padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; }
    td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; }
    tr:last-child td { border-bottom: none; }
    .right { text-align: right; }
    .total-row { background: #ecfdf5; font-weight: 800; }
    .total-row td { border-top: 2px solid #10b981; color: #065f46; font-size: 14px; }
    .footer { display: flex; justify-content: flex-end; gap: 40px; margin-top: 48px; padding-top: 24px; border-top: 1px solid #e2e8f0; }
    .sign-box { text-align: center; }
    .sign-line { border-top: 1px solid #94a3b8; margin-top: 48px; padding-top: 6px; font-size: 10px; color: #64748b; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo-area">
      <h1>⚖ SIPE'A</h1>
      <p>Sistem Informasi Penyerapan Anggaran · Kejaksaan Negeri</p>
    </div>
    <div class="nota-info">
      <h2>NOTA PENGAJUAN ANGGARAN</h2>
      <p style="font-size:10px;color:#64748b;margin-top:4px">Dicetak: ${now}</p>
      <div class="status status-${p.status || 'menunggu'}">${p.status === 'disetujui' ? '✓ Disetujui' : p.status === 'ditolak' ? '✗ Ditolak' : '⏳ Menunggu Review'}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-item"><label>Bidang Pengaju</label><span>${p.bidang || '-'}</span></div>
    <div class="info-item"><label>Nama Pengaju</label><span>${p.profiles?.username || '-'}</span></div>
    <div class="info-item"><label>Rincian Output (RO)</label><span>${p.ro || '-'}</span></div>
    <div class="info-item"><label>Tanggal Pengajuan</label><span>${p.tanggal ? new Date(p.tanggal).toLocaleDateString('id-ID', {weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '-'}</span></div>
    <div class="info-item"><label>No. Sprint</label><span>${p.sprint || '-'}</span></div>
    <div class="info-item"><label>Jenis Akun / Kegiatan</label><span>${p.jenis_akun || '-'}</span></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:40px">No</th>
        <th>Uraian Barang / Kegiatan</th>
        <th class="right" style="width:180px">Nominal</th>
      </tr>
    </thead>
    <tbody>
      ${items.map((it: any, i: number) => `
        <tr>
          <td>${i + 1}</td>
          <td>${it.item || '-'}</td>
          <td class="right" style="font-family:'Courier New',monospace">Rp ${Number(it.nominal || 0).toLocaleString('id-ID')}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="2" style="font-weight:800">TOTAL PENGAJUAN</td>
        <td class="right" style="font-family:'Courier New',monospace;font-size:15px">Rp ${Number(p.total_nominal).toLocaleString('id-ID')}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <div class="sign-box">
      <div class="sign-line">Kepala Bidang ${p.bidang}</div>
    </div>
    <div class="sign-box">
      <div class="sign-line">Bendahara Pengeluaran</div>
    </div>
    <div class="sign-box">
      <div class="sign-line">Kepala Kejaksaan Negeri</div>
    </div>
  </div>
<script>window.onload = function(){ window.print(); }</script>
</body></html>`;

  const w = window.open('', '_blank', 'width=900,height=700');
  if (w) { w.document.write(html); w.document.close(); }
}