'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Package,
  Inbox,
  Video,
  Settings,
  LogOut,
  Menu,
  X,
  Image,
} from 'lucide-react';
import api from '@/utils/api';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Inquiries', href: '/inquiries', icon: Inbox },
  { name: 'Video Showcase', href: '/community', icon: Video },
  {  name: 'Hero Banners',  href: '/banners',  icon: Image},
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 1. Define the valid base routes (excluding exact root '/')
  const validBaseRoutes = ['/products', '/inquiries', '/banners','/community', '/settings'];
  
  // 2. Check if the current URL is valid (exact root OR starts with a valid base)
  const isValidRoute = pathname === '/' || validBaseRoutes.some(route => pathname.startsWith(route));

  // 3. Bypass admin shell wrapper for login page OR any invalid/404 routes
  if (pathname === '/login' || !isValidRoute) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
    } catch (err) {
      console.warn('Logout request failed:', err);
    } finally {
      window.location.href = '/login';
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col md:flex-row text-slate-800">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3 shrink-0 z-30">
        <span className="font-bold text-lg tracking-tight text-blue-600">MISBAH ADMIN</span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-full bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Brand Heading */}
          <div className="group hidden md:flex relative h-16 shrink-0 items-center px-6 border-b border-slate-200 overflow-hidden cursor-pointer select-none">
            {/* Brand name: hides on hover */}
            <span className="font-brand text-xl font-bold tracking-tight text-slate-900 transition-all duration-300 group-hover:opacity-0 group-hover:-translate-y-2">
              Misbah<span className="ml-1 font-medium text-blue-600">Admin</span>
            </span>

            {/* Logo: appears on hover, slightly bigger */}
            <img
              src="/logo.png"
              alt="Misbah Logo"
              className="absolute left-6 h-11 w-auto object-contain origin-left opacity-0 scale-90 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100"
            />
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 flex-1">
            {navigation.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Pinned User Badge & Logout */}
        <div className="p-4 border-t border-slate-200 space-y-2 shrink-0 bg-white">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
              AD
            </div>
            <div className="text-xs truncate">
              <p className="font-semibold text-slate-900">Administrator</p>
              <p className="text-slate-500">Misbah Trading</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Independently Scrollable Right Content Area */}
      <main className="flex-1 h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-7xl mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}