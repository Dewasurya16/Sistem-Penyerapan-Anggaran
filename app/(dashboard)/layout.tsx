'use client';

import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { LayoutDashboard, FileText, LogOut, DollarSign, MessageSquare, ChevronRight, Bell, Landmark, Menu, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast'; // <-- Import Toast sudah siap

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<any>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  
  // State untuk Notifikasi
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Cek user saat pertama kali load
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/login'); return; }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      if (data) {
        setProfile(data);
        fetchNotifications(data);
      }
    };
    checkUser();
  }, [router]);

  // Fungsi mengambil notifikasi dari database
  const fetchNotifications = async (userProfile: any) => {
    let query = supabase.from('anggaran').select('id, ro, bidang, status, total_nominal, created_at').order('created_at', { ascending: false }).limit(10);
    
    // Logika Pemisahan Notifikasi
    if (userProfile.role === 'admin') {
      query = query.eq('status', 'menunggu');
    } else {
      query = query.eq('user_id', userProfile.id).in('status', ['disetujui', 'ditolak']);
    }

    const { data } = await query;
    if (data) {
      setNotifications(data);
      const savedState = localStorage.getItem(`notif_state_${userProfile.id}`);
      const currentState = JSON.stringify(data.map(d => `${d.id}-${d.status}`));
      
      if (savedState !== currentState) {
        setHasNewNotif(true);
        // <-- Toast pop-up akan muncul otomatis di sini
        if (savedState !== null) {
          toast('Ada pembaruan data pengajuan!', { 
            icon: '🔔',
            style: { background: '#f8fafc', color: '#0f172a', border: '1px solid #e2e8f0' } 
          });
        }
      }
    }
  };

  // Sensor Real-time agar notifikasi masuk otomatis
  useEffect(() => {
    if (!profile) return;
    const channel = supabase.channel('notif-system')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anggaran' }, () => {
        fetchNotifications(profile);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile]);

  // Menutup dropdown notifikasi jika klik di luar area
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotif(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // <-- Eksekusi Toast saat Logout
  const handleLogout = async () => {
    toast.loading('Keluar dari sistem...', { id: 'logout-toast' });
    await supabase.auth.signOut();
    toast.success('Berhasil keluar!', { id: 'logout-toast' });
    router.push('/login');
  };

  const handleOpenNotif = () => {
    setShowNotif(!showNotif);
    if (!showNotif && profile) {
      setHasNewNotif(false);
      const currentState = JSON.stringify(notifications.map(d => `${d.id}-${d.status}`));
      localStorage.setItem(`notif_state_${profile.id}`, currentState);
    }
  };

  const NavItem = ({ href, icon: Icon, label, active }: any) => (
    <a href={href} onClick={() => setMobileOpen(false)}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 group border
        ${active ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-transparent'}`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors
        ${active ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="flex-1">{label}</span>
      {active && <ChevronRight className="w-3.5 h-3.5 text-emerald-400 opacity-60" />}
    </a>
  );

  if (!profile) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-100 border-t-emerald-500 animate-spin mx-auto mb-4" />
        <p className="text-slate-400 text-sm font-medium">Memuat sistem...</p>
      </div>
    </div>
  );

  const SidebarInner = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-20 flex items-center px-5 border-b border-slate-100 shrink-0">
        <div className="w-11 h-11 mr-3 shrink-0 flex items-center justify-center">
          <img src="/logo-kejaksaan.png" alt="Logo Kejaksaan" className="w-full h-full object-contain drop-shadow-sm" />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-900 leading-tight">SIPE'A</h1>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Kejaksaan Negeri</p>
        </div>
      </div>
      
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {profile.role === 'admin' && (
          <>
            <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2 mb-2">Manajemen Pusat</p>
            <NavItem href="/admin/satker" icon={Landmark} label="Pagu Satker" active={pathname === '/admin/satker'} />
            <NavItem href="/admin/master" icon={DollarSign} label="Alokasi Bidang" active={pathname === '/admin/master'} />
            <NavItem href="/admin" icon={LayoutDashboard} label="Monitoring Realisasi" active={pathname === '/admin'} />
          </>
        )}
        <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mt-5 mb-2">Operasional</p>
        <NavItem href="/bidang" icon={FileText} label="Pengajuan Anggaran" active={pathname === '/bidang'} />
        <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mt-5 mb-2">Komunikasi</p>
        <NavItem href="/komunikasi" icon={MessageSquare} label="Grup & Pengumuman" active={pathname === '/komunikasi'} />
      </nav>
      
      <div className="p-3 border-t border-slate-100 shrink-0 bg-slate-50/60">
        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 mb-2 shadow-sm">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shrink-0">
            <span className="text-white font-black text-sm">{profile.username.charAt(0)}</span>
          </div>
          <div className="overflow-hidden flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">{profile.username}</p>
            <p className="text-xs font-semibold text-emerald-600 truncate">{profile.role === 'admin' ? '⚡ Administrator' : `Bidang ${profile.bidang}`}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="flex w-full justify-center items-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-500 rounded-xl hover:bg-red-50 hover:text-red-600 transition-all border border-transparent hover:border-red-100">
          <LogOut className="w-3.5 h-3.5" /> Keluar Sistem
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex" style={{ fontFamily: "'Sora', 'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <aside className="w-[240px] border-r border-slate-200 hidden lg:flex flex-col fixed h-full z-30 shadow-sm"><SidebarInner /></aside>
      
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[240px] z-50 shadow-2xl"><SidebarInner /></aside>
        </div>
      )}

      <main className="flex-1 flex flex-col lg:ml-[240px] h-screen overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-5 shrink-0 shadow-sm z-20">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-all"><Menu className="w-5 h-5" /></button>
            <div className="hidden sm:block">
              <h2 className="text-sm font-black text-slate-800">Sistem Penyerapan Anggaran Terpadu</h2>
              <p className="text-xs text-slate-400 font-medium">Monitoring Real-Time · Kejaksaan Negeri</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            
            <div className="relative" ref={notifRef}>
              <button onClick={handleOpenNotif} className={`relative p-2 rounded-lg transition-all ${showNotif ? 'bg-slate-100 text-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}>
                <Bell className="w-5 h-5" />
                {hasNewNotif && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-pulse" />}
              </button>

              {showNotif && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden transform origin-top-right transition-all">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Notifikasi Sistem</span>
                  </div>
                  <div className="max-h-[350px] overflow-y-auto divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-400 font-medium">Belum ada notifikasi baru</div>
                    ) : (
                      notifications.map(notif => (
                        <div key={notif.id} className="px-4 py-3 hover:bg-slate-50 transition-colors flex gap-3 items-start">
                          <div className="mt-0.5 shrink-0">
                            {notif.status === 'disetujui' ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : 
                             notif.status === 'ditolak' ? <XCircle className="w-5 h-5 text-red-500" /> : 
                             <Clock className="w-5 h-5 text-amber-500" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 line-clamp-1">{notif.ro || 'Pengajuan Anggaran'}</p>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                              {profile?.role === 'admin' 
                                ? <span className="font-semibold text-slate-700">Bidang {notif.bidang}</span> 
                                : 'Pengajuan Anda'} 
                              {notif.status === 'disetujui' ? ' telah disetujui senilai ' : 
                               notif.status === 'ditolak' ? ' telah ditolak.' : ' baru saja dikirim.'}
                              {notif.status !== 'ditolak' && <span className="font-bold text-slate-700">Rp {Number(notif.total_nominal).toLocaleString('id-ID')}</span>}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">{new Date(notif.created_at).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-2 border-t border-slate-100 bg-slate-50/50">
                    <button onClick={() => setShowNotif(false)} className="w-full py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors">Tutup Notifikasi</button>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-200">
              <div className="w-7 h-7 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-black text-xs">{profile.username.charAt(0)}</span>
              </div>
              <span className="text-xs font-semibold text-slate-700">{profile.username}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="p-5 md:p-8 min-h-full">{children}</div>
        </div>
      </main>
    </div>
  );
}