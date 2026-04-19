import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast"; 
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SIPE'A - Kejaksaan Negeri",
  description: "Sistem Informasi Penyerapan Anggaran Terpadu",
  icons: {
    icon: '/logo-kejaksaan.png', // <-- Logo Kejaksaan untuk Tab Browser
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Toaster 
          position="top-center" 
          toastOptions={{
            style: {
              background: '#1e293b', 
              color: '#fff',
              borderRadius: '12px',
              fontFamily: 'var(--font-geist-sans), sans-serif',
              fontSize: '13px',
              fontWeight: '600',
              padding: '12px 16px',
            },
            success: {
              style: { background: '#059669' }, 
              iconTheme: { primary: '#fff', secondary: '#059669' },
            },
            error: {
              style: { background: '#e11d48' }, 
              iconTheme: { primary: '#fff', secondary: '#e11d48' },
            },
          }} 
        />
        
        {children}
      </body>
    </html>
  );
}