'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Send, Megaphone, MessageSquare, Clock, CheckCheck, Globe, Building, Plus, X, Search } from 'lucide-react';

export default function KomunikasiPage() {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'pengumuman'>('chat');
  const [pesan, setPesan] = useState<any[]>([]);
  const [inputPesan, setInputPesan] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pengumuman, setPengumuman] = useState<any[]>([]);
  const [formPengumuman, setFormPengumuman] = useState({ judul: '', isi: '', target: 'bidang' });
  const [showForm, setShowForm] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);

  const fetchPesan = useCallback(async () => {
    const { data } = await supabase.from('pesan').select('*, profiles!pengirim_id(username, bidang, role)').order('created_at', { ascending: true });
    if (data) { setPesan(data); setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }
  }, []);

  const fetchPengumuman = useCallback(async () => {
    const { data } = await supabase.from('pengumuman').select('*, profiles(username)').order('created_at', { ascending: false });
    if (data) setPengumuman(data);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u?.user) return;
      const { data } = await supabase.from('profiles').select('*').eq('id', u.user.id).single();
      if (data) setUserProfile(data);
    };
    init(); fetchPesan(); fetchPengumuman();

    const ch = supabase.channel('komunikasi-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pesan' }, fetchPesan)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pengumuman' }, fetchPengumuman)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchPesan, fetchPengumuman]);

  const kirimPesan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPesan.trim() || !userProfile || sending) return;
    const teks = inputPesan.trim();
    setInputPesan('');
    setSending(true);
    const { error } = await supabase.from('pesan').insert([{ pengirim_id: userProfile.id, isi_pesan: teks }]);
    if (error) { alert('Gagal: ' + error.message); setInputPesan(teks); }
    setSending(false);
    inputRef.current?.focus();
  };

  const buatPengumuman = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || savingAnn) return;
    setSavingAnn(true);
    await supabase.from('pengumuman').insert([{ ...formPengumuman, created_by: userProfile.id }]);
    setFormPengumuman({ judul: '', isi: '', target: 'bidang' });
    setShowForm(false);
    fetchPengumuman();
    setSavingAnn(false);
  };

  // Group by date
  const grouped = pesan.reduce((g: Record<string, any[]>, m) => {
    const d = new Date(m.created_at).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!g[d]) g[d] = [];
    g[d].push(m);
    return g;
  }, {});

  const COLORS: Record<string, string> = {
    Pidsus: 'text-blue-600', Pidum: 'text-purple-600', Intel: 'text-orange-600',
    Datun: 'text-pink-600', Pembinaan: 'text-teal-600', Bendahara: 'text-emerald-600',
  };
  const getColor = (b: string) => COLORS[b] || 'text-slate-600';

  if (!userProfile) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-slate-100 border-t-emerald-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-7rem)]" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      
      {/* Header + Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5 shrink-0">
        <div>
          <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Internal</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Pusat Informasi</h1>
        </div>
        <div className="flex p-1 bg-slate-100 border border-slate-200 rounded-2xl w-full md:w-auto shadow-sm">
          {[{ k: 'chat', i: MessageSquare, l: 'Grup Obrolan' }, { k: 'pengumuman', i: Megaphone, l: 'Pengumuman' }].map(t => (
            <button key={t.k} onClick={() => setActiveTab(t.k as any)}
              className={`flex-1 md:w-44 py-2.5 px-4 rounded-xl text-sm font-bold flex justify-center items-center gap-2 transition-all duration-200
                ${activeTab === t.k ? 'bg-white shadow-sm text-slate-900 border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
              <t.i className="w-4 h-4" /> {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Tab */}
      {activeTab === 'chat' && (
        <div className="flex-1 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col overflow-hidden min-h-0">
          {/* Chat Header */}
          <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-100 rounded-full flex items-center justify-center border border-emerald-200">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="font-black text-slate-800 text-sm">Grup Keuangan SIPE'A</p>
                <p className="text-xs text-slate-400">{pesan.length} pesan · semua bidang</p>
              </div>
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-lg transition-all">
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-1 min-h-0 bg-[#f7f8f9]"
            style={{ backgroundImage: 'radial-gradient(circle at 20px 20px, rgba(0,0,0,0.02) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
            {pesan.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-400 font-bold text-sm">Belum ada pesan. Mulai percakapan!</p>
                </div>
              </div>
            ) : Object.entries(grouped).map(([date, msgs]) => (
              <div key={date}>
                <div className="flex justify-center my-4">
                  <span className="bg-white border border-slate-200 text-slate-500 text-xs font-bold px-4 py-1.5 rounded-full shadow-sm">{date}</span>
                </div>
                {msgs.map((msg, idx) => {
                  const isMe = msg.pengirim_id === userProfile.id;
                  const prev = msgs[idx - 1];
                  const showName = !isMe && (!prev || prev.pengirim_id !== msg.pengirim_id);
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-1`}>
                      <div className={`max-w-[78%] md:max-w-[60%] px-4 py-2.5 shadow-sm
                        ${isMe ? 'bg-emerald-600 text-white rounded-2xl rounded-tr-sm' : 'bg-white text-slate-800 rounded-2xl rounded-tl-sm border border-slate-200'}`}>
                        {showName && (
                          <p className={`text-xs font-black mb-1 ${getColor(msg.profiles?.bidang || '')}`}>
                            {msg.profiles?.username || 'User'}
                            <span className="text-[10px] font-normal text-slate-400 ml-1.5">({msg.profiles?.bidang || '-'})</span>
                          </p>
                        )}
                        <p className={`text-sm leading-relaxed whitespace-pre-wrap pr-14 pb-1 ${isMe ? 'text-white' : 'text-slate-800'}`}>{msg.isi_pesan}</p>
                        <div className={`absolute-ish text-right text-[10px] flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-emerald-200' : 'text-slate-400'}`}>
                          {new Date(msg.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          {isMe && <CheckCheck className="w-3 h-3" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={kirimPesan} className="px-4 py-3.5 bg-white border-t border-slate-200 flex items-center gap-3 shrink-0">
            <input ref={inputRef} type="text" value={inputPesan} onChange={e => setInputPesan(e.target.value)} placeholder="Ketik pesan..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium" />
            <button type="submit" disabled={!inputPesan.trim() || sending}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all shrink-0
                ${inputPesan.trim() ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200 hover:scale-110 active:scale-95' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
              {sending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4 ml-0.5" />}
            </button>
          </form>
        </div>
      )}

      {/* Pengumuman Tab */}
      {activeTab === 'pengumuman' && (
        <div className="flex-1 overflow-y-auto min-h-0 pb-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form (Admin) */}
            {userProfile.role === 'admin' && (
              <div className="lg:col-span-1">
                {!showForm ? (
                  <button onClick={() => setShowForm(true)}
                    className="w-full p-6 bg-white border-2 border-dashed border-emerald-300 hover:border-emerald-400 rounded-3xl text-emerald-600 hover:bg-emerald-50 transition-all group flex flex-col items-center gap-3 shadow-sm">
                    <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center border border-emerald-200 group-hover:bg-emerald-200 transition-colors">
                      <Plus className="w-6 h-6 text-emerald-600" />
                    </div>
                    <p className="font-bold text-sm">Buat Pengumuman Baru</p>
                  </button>
                ) : (
                  <form onSubmit={buatPengumuman} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <div className="flex justify-between items-center mb-5">
                      <h3 className="font-black text-slate-900 text-sm">Pengumuman Baru</h3>
                      <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg transition-all"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1.5">Judul</label>
                        <input required type="text" value={formPengumuman.judul} onChange={e => setFormPengumuman({ ...formPengumuman, judul: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-sm focus:outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10 transition-all" placeholder="Judul..." />
                      </div>
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1.5">Isi Pengumuman</label>
                        <textarea required rows={4} value={formPengumuman.isi} onChange={e => setFormPengumuman({ ...formPengumuman, isi: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-sm focus:outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none" placeholder="Isi pengumuman..." />
                      </div>
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1.5">Target Audiens</label>
                        <select value={formPengumuman.target} onChange={e => setFormPengumuman({ ...formPengumuman, target: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-sm focus:outline-none focus:border-emerald-400 transition-all">
                          <option value="bidang">Internal Pegawai</option>
                          <option value="publik">Publik (Tampil di Beranda)</option>
                        </select>
                      </div>
                      <button type="submit" disabled={savingAnn}
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl transition-all disabled:opacity-50 text-sm flex items-center justify-center gap-2 shadow-sm">
                        {savingAnn ? 'Menyebarkan...' : <><Megaphone className="w-4 h-4" /> Sebarkan</>}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* List */}
            <div className={`${userProfile.role === 'admin' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
              {pengumuman.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center shadow-sm">
                  <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-400 font-bold text-sm">Belum ada pengumuman</p>
                </div>
              ) : pengumuman.map(p => (
                <article key={p.id} className="bg-white border border-slate-200 hover:border-emerald-300 rounded-3xl p-7 shadow-sm hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start mb-4 flex-wrap gap-2">
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border
                      ${p.target === 'publik' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                      {p.target === 'publik' ? <Globe className="w-3 h-3" /> : <Building className="w-3 h-3" />}
                      {p.target === 'publik' ? 'Publik' : 'Internal'}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(p.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                  <h4 className="text-lg font-black text-slate-900 mb-2 group-hover:text-emerald-700 transition-colors">{p.judul}</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{p.isi}</p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
                      <span className="text-emerald-700 text-[10px] font-black">{(p.profiles?.username || 'A').charAt(0)}</span>
                    </div>
                    <p className="text-xs text-slate-400">Diterbitkan oleh <span className="font-bold text-slate-600">{p.profiles?.username || 'Admin'}</span></p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}