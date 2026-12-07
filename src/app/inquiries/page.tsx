'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Inbox, Search, Trash2, X, Loader2, Phone, Mail, MessageCircle, Building2, Package, AlertCircle } from 'lucide-react';
import api from '@/utils/api';
import { pickList, formatDateTime, waLink, STATUS_STYLES, type InquiryStatus } from '@/utils/helpers';

interface Inquiry {
  id: number;
  product_id?: number | null;
  product_name?: string | null;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  company_name?: string;
  message?: string;
  status: InquiryStatus;
  created_at: string;
}

const STATUSES: InquiryStatus[] = ['new', 'contacted', 'closed'];
const TABS: ('all' | InquiryStatus)[] = ['all', 'new', 'contacted', 'closed'];

export default function InquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'all' | InquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/inquiries');
      const list = pickList<Inquiry>(res.data, 'inquiries').map((q) => ({ ...q, status: (q.status || 'new') as InquiryStatus }));
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setItems(list);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: items.length, new: 0, contacted: 0, closed: 0 };
    items.forEach((q) => { c[q.status] = (c[q.status] || 0) + 1; });
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) =>
      (tab === 'all' || i.status === tab) &&
      (!q || [i.customer_name, i.company_name, i.customer_email, i.customer_phone, i.product_name, i.message].some((v) => (v || '').toLowerCase().includes(q)))
    );
  }, [items, tab, search]);

  const updateStatus = async (inq: Inquiry, status: InquiryStatus) => {
    if (status === inq.status) return;
    setBusyId(inq.id);
    try {
      await api.patch(`/inquiries/${inq.id}/status`, { status });
      setItems((prev) => prev.map((x) => (x.id === inq.id ? { ...x, status } : x)));
      setSelected((s) => (s && s.id === inq.id ? { ...s, status } : s));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (inq: Inquiry) => {
    if (!confirm(`Delete the inquiry from ${inq.customer_name}? This cannot be undone.`)) return;
    setBusyId(inq.id);
    try {
      await api.delete(`/inquiries/${inq.id}`);
      setItems((prev) => prev.filter((x) => x.id !== inq.id));
      setSelected(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2"><Inbox className="text-blue-600" /> Wholesale Inquiries</h1>
        <p className="text-sm text-slate-500 mt-1">Quote requests from buyers. Move each lead from new to contacted to closed.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
          <button onClick={load} className="ml-auto font-bold underline">Retry</button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border transition-colors ${tab === t ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              {t} <span className={`ml-1 ${tab === t ? 'text-blue-100' : 'text-slate-400'}`}>{counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, product…"
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 text-blue-600 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-400">No inquiries found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-bold">Buyer</th>
                  <th className="px-5 py-3 font-bold">Product</th>
                  <th className="px-5 py-3 font-bold hidden lg:table-cell">Received</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setSelected(q)}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{q.customer_name}</p>
                      <p className="text-xs text-slate-500">{q.company_name || q.customer_email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{q.product_name || <span className="text-slate-400">General inquiry</span>}</td>
                    <td className="px-5 py-3.5 text-slate-500 hidden lg:table-cell">{formatDateTime(q.created_at)}</td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={q.status}
                        disabled={busyId === q.id}
                        onChange={(e) => updateStatus(q, e.target.value as InquiryStatus)}
                        className={`text-xs font-bold capitalize rounded-full border px-2.5 py-1.5 focus:outline-none ${STATUS_STYLES[q.status]}`}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => remove(q)} disabled={busyId === q.id} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between p-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selected.customer_name}</h2>
                <p className="text-xs text-slate-500">{formatDateTime(selected.created_at)}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              {selected.company_name && <p className="flex items-center gap-2 text-slate-700"><Building2 size={16} className="text-slate-400" /> {selected.company_name}</p>}
              <p className="flex items-center gap-2 text-slate-700"><Package size={16} className="text-slate-400" /> {selected.product_name || 'General inquiry'}</p>
              {selected.customer_phone && <p className="flex items-center gap-2 text-slate-700"><Phone size={16} className="text-slate-400" /> {selected.customer_phone}</p>}
              {selected.customer_email && <p className="flex items-center gap-2 text-slate-700"><Mail size={16} className="text-slate-400" /> {selected.customer_email}</p>}

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Message</p>
                <p className="text-slate-800 whitespace-pre-line leading-relaxed">{selected.message || '-'}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {waLink(selected.customer_phone, `Hello ${selected.customer_name}, thank you for your inquiry to Misbah Fair Trading Center.`) && (
                  <a href={waLink(selected.customer_phone, `Hello ${selected.customer_name}, thank you for your inquiry to Misbah Fair Trading Center.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"><MessageCircle size={15} /> WhatsApp</a>
                )}
                {selected.customer_phone && <a href={`tel:${selected.customer_phone}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"><Phone size={15} /> Call</a>}
                {selected.customer_email && <a href={`mailto:${selected.customer_email}?subject=${encodeURIComponent('Your wholesale inquiry - Misbah Fair Trading Center')}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"><Mail size={15} /> Email</a>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Status</span>
                  <select
                    value={selected.status}
                    disabled={busyId === selected.id}
                    onChange={(e) => updateStatus(selected, e.target.value as InquiryStatus)}
                    className={`text-xs font-bold capitalize rounded-full border px-3 py-1.5 focus:outline-none ${STATUS_STYLES[selected.status]}`}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <button onClick={() => remove(selected)} className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg"><Trash2 size={14} /> Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
