'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Package, Inbox, Video, MailPlus, ArrowUpRight, Loader2, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '@/utils/api';
import { STATUS_STYLES, formatDate, type InquiryStatus } from '@/utils/helpers';

interface RecentInquiry {
  id: number;
  customer_name: string;
  company_name?: string;
  product_name?: string;
  status: InquiryStatus;
  created_at: string;
}

interface DashboardStats {
  totalProducts: number;
  totalInquiries: number;
  newInquiries: number;
  contactedInquiries: number;
  closedInquiries: number;
  totalVideos: number;
  chartData: { name: string; value: number }[];
  recentInquiries: RecentInquiry[];
}

// The overview response shape isn't fixed, so accept the common field names.
function normalizeStats(raw: any): DashboardStats {
  const s = raw?.stats ?? raw?.data ?? raw ?? {};
  const by = s.byStatus ?? s.inquiriesByStatus ?? {};
  const chart = s.chartData ?? s.leadChart ?? s.leads ?? s.weeklyInquiries ?? [];
  return {
    totalProducts: Number(s.totalProducts ?? s.total_products ?? 0),
    totalInquiries: Number(s.totalInquiries ?? s.total_inquiries ?? s.totalLeads ?? 0),
    newInquiries: Number(s.newInquiries ?? s.new_inquiries ?? s.newLeads ?? by.new ?? 0),
    contactedInquiries: Number(s.contactedInquiries ?? s.contacted_inquiries ?? by.contacted ?? 0),
    closedInquiries: Number(s.closedInquiries ?? s.closed_inquiries ?? by.closed ?? 0),
    totalVideos: Number(s.totalVideos ?? s.totalPosts ?? s.total_posts ?? s.totalShowcase ?? 0),
    chartData: (Array.isArray(chart) ? chart : []).map((c: any) => ({
      name: String(c.name ?? c.day ?? c.label ?? c.date ?? ''),
      value: Number(c.inquiries ?? c.leads ?? c.count ?? c.value ?? 0),
    })),
    recentInquiries: s.recentInquiries ?? s.recent_inquiries ?? s.recentLeads ?? [],
  };
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (offset = 0, initial = false) => {
    if (initial) setLoading(true);
    else setChartLoading(true);
    setError('');
    try {
      const res = await api.get(`/dashboard/overview?weekOffset=${offset}`);
      setStats(normalizeStats(res.data));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  }, []);

  useEffect(() => { load(0, true); }, [load]);

  const changeWeek = (n: number) => { setWeekOffset(n); load(n, false); };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 bg-white rounded-xl border border-slate-200">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  const cards = [
    { label: 'Total Products', value: stats?.totalProducts ?? 0, icon: Package, href: '/products', color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Inquiries', value: stats?.totalInquiries ?? 0, icon: Inbox, href: '/inquiries', color: 'bg-violet-50 text-violet-600' },
    { label: 'New Leads', value: stats?.newInquiries ?? 0, icon: MailPlus, href: '/inquiries', color: 'bg-amber-50 text-amber-600' },
    { label: 'Showcase Videos', value: stats?.totalVideos ?? 0, icon: Video, href: '/community', color: 'bg-emerald-50 text-emerald-600' },
  ];

  const weekLabel = weekOffset === 0 ? 'This week' : weekOffset === -1 ? 'Last week' : `${Math.abs(weekOffset)} weeks ago`;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 md:p-8 text-white shadow-sm">
        <h1 className="text-2xl font-extrabold tracking-tight">Wholesale Dashboard</h1>
        <p className="text-sm text-blue-100 mt-1">Track incoming leads, products and showcase activity.</p>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">{error}</div>}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href} className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color}`}><Icon size={20} /></div>
                <ArrowUpRight size={16} className="text-slate-300 group-hover:text-blue-600 transition-colors" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{c.value}</p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">{c.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Inquiries per day</h2>
              <p className="text-xs text-slate-500">{weekLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => changeWeek(weekOffset - 1)} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50" aria-label="Previous week"><ChevronLeft size={16} /></button>
              <button onClick={() => changeWeek(0)} disabled={weekOffset === 0} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40">Today</button>
              <button onClick={() => changeWeek(weekOffset + 1)} disabled={weekOffset >= 0} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40" aria-label="Next week"><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className={`h-72 transition-opacity ${chartLoading ? 'opacity-40' : ''}`}>
            {stats && stats.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} width={30} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="value" name="Inquiries" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No inquiry data for this week.</div>
            )}
          </div>
        </div>

        {/* Pipeline */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Lead pipeline</h2>
          {([
            ['new', 'New', stats?.newInquiries ?? 0],
            ['contacted', 'Contacted', stats?.contactedInquiries ?? 0],
            ['closed', 'Closed', stats?.closedInquiries ?? 0],
          ] as [InquiryStatus, string, number][]).map(([k, label, n]) => (
            <div key={k} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${STATUS_STYLES[k]}`}>{label}</span>
              <span className="text-lg font-extrabold text-slate-900">{n}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent inquiries */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Recent inquiries</h2>
          <Link href="/inquiries" className="text-xs font-bold text-blue-600 hover:underline">View all →</Link>
        </div>
        {!stats || stats.recentInquiries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
            <CheckCircle2 size={28} className="text-slate-300" /> No inquiries yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {stats.recentInquiries.map((q) => (
              <Link href="/inquiries" key={q.id} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{q.customer_name}{q.company_name ? ` · ${q.company_name}` : ''}</p>
                  <p className="text-xs text-slate-500 truncate">{q.product_name || 'General inquiry'} · {formatDate(q.created_at)}</p>
                </div>
                <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border capitalize ${STATUS_STYLES[q.status] || STATUS_STYLES.new}`}>{q.status || 'new'}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
