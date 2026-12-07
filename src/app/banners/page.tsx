'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Image as ImageIcon, Plus, Pencil, Trash2, Upload, X, Loader2, AlertCircle, Eye, EyeOff, ExternalLink } from 'lucide-react';
import api from '@/utils/api';
import { resolveMediaUrl } from '@/utils/helpers';

interface Banner {
  id: number;
  image_url: string;
  title_prefix: string;
  title_highlight?: string;
  subtitle?: string;
  link_url?: string;
  cta_text?: string;
  order_index?: number;
  is_active: number | boolean;
}

const emptyForm = {
  title_prefix: '',
  title_highlight: '',
  subtitle: '',
  link_url: '/shop',
  cta_text: 'Browse the Catalog →',
  order_index: 0,
};

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent';

export default function BannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isActive, setIsActive] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Fetch all banners (including inactive ones)
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/banners?all=true');
      const list = res.data?.banners || res.data?.data || [];
      setBanners(list);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load banners.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Handle local file preview
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsActive(true);
    setFile(null);
    setPreview('');
    setFormError('');
    setOpen(true);
  };

  const openEdit = (b: Banner) => {
    setEditing(b);
    setForm({
      title_prefix: b.title_prefix || '',
      title_highlight: b.title_highlight || '',
      subtitle: b.subtitle || '',
      link_url: b.link_url || '/shop',
      cta_text: b.cta_text || 'Browse the Catalog →',
      order_index: b.order_index || 0,
    });
    setIsActive(Number(b.is_active) === 1 || b.is_active === true);
    setFile(null);
    setPreview(b.image_url ? (b.image_url.startsWith('http') ? b.image_url : resolveMediaUrl(b.image_url)) : '');
    setFormError('');
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setFile(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.title_prefix.trim()) return setFormError('Title prefix is required.');
    if (!editing && !file) return setFormError('Please select a banner image.');

    const data = new FormData();
    data.append('title_prefix', form.title_prefix.trim());
    data.append('title_highlight', form.title_highlight.trim());
    data.append('subtitle', form.subtitle.trim());
    data.append('link_url', form.link_url.trim() || '/shop');
    data.append('cta_text', form.cta_text.trim() || 'Browse the Catalog →');
    data.append('order_index', String(form.order_index || 0));
    data.append('is_active', isActive ? '1' : '0');

    // Single image file key as expected by uploadSingleImage
    if (file) {
      data.append('image', file);
    }

    setSaving(true);
    try {
      if (editing) await api.put(`/banners/${editing.id}`, data);
      else await api.post('/banners', data);
      close();
      await load();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to save banner.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: Banner) => {
    if (!confirm(`Delete banner "${b.title_prefix}"?`)) return;
    setDeletingId(b.id);
    try {
      await api.delete(`/banners/${b.id}`);
      setBanners((prev) => prev.filter((x) => x.id !== b.id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete banner.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ImageIcon className="text-blue-600" /> Hero Banners
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage homepage slider banners, titles, call-to-actions, and display order.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm"
        >
          <Plus size={16} /> Add Banner
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}{' '}
          <button onClick={load} className="ml-auto font-bold underline">
            Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : banners.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-400">No banners found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {banners.map((b) => {
              const active = Number(b.is_active) === 1 || b.is_active === true;
              const imgSource = b.image_url?.startsWith('http') ? b.image_url : resolveMediaUrl(b.image_url);

              return (
                <div key={b.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 hover:bg-slate-50">
                  {/* Banner Preview Thumbnail */}
                  <div className="w-full sm:w-36 h-20 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                    <img src={imgSource} alt={b.title_prefix} className="w-full h-full object-cover" />
                  </div>

                  {/* Banner Content Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900 truncate">
                        {b.title_prefix}{' '}
                        {b.title_highlight && <span className="text-blue-600 font-bold">{b.title_highlight}</span>}
                      </p>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                        Order: {b.order_index ?? 0}
                      </span>
                    </div>

                    {b.subtitle && <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{b.subtitle}</p>}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full border ${
                          active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {active ? <Eye size={12} /> : <EyeOff size={12} />}
                        {active ? 'Active' : 'Hidden'}
                      </span>
                      {b.link_url && (
                        <span className="inline-flex items-center gap-1">
                          <ExternalLink size={12} /> {b.link_url}
                        </span>
                      )}
                      {b.cta_text && <span className="font-medium text-slate-700">CTA: &ldquo;{b.cta_text}&rdquo;</span>}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 self-end sm:self-center">
                    <button
                      onClick={() => openEdit(b)}
                      className="p-2.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                      aria-label="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => remove(b)}
                      disabled={deletingId === b.id}
                      className="p-2.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
                      aria-label="Delete"
                    >
                      {deletingId === b.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal for Add / Edit Banner */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={close}>
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-xl rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Banner' : 'Add New Banner'}</h2>
              <button type="button" onClick={close} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Title Prefix *</label>
                <input
                  className={inputCls}
                  placeholder="e.g. Everything for Your Daily Needs,"
                  value={form.title_prefix}
                  onChange={(e) => setForm({ ...form, title_prefix: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Title Highlight (Accent Color)</label>
                <input
                  className={inputCls}
                  placeholder="e.g. Kunafa."
                  value={form.title_highlight}
                  onChange={(e) => setForm({ ...form, title_highlight: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Subtitle / Description</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  placeholder="e.g. Wholesale household essentials, snacks and kiosks..."
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Link URL</label>
                  <input
                    className={inputCls}
                    placeholder="/shop or /kiosks"
                    value={form.link_url}
                    onChange={(e) => setForm({ ...form, link_url: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Button Text</label>
                  <input
                    className={inputCls}
                    placeholder="Browse the Catalog →"
                    value={form.cta_text}
                    onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Order Index (Sort)</label>
                  <input
                    className={inputCls}
                    type="number"
                    value={form.order_index}
                    onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className={`w-full py-2.5 rounded-lg text-sm font-bold border transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-slate-100 text-slate-600 border-slate-300'
                    }`}
                  >
                    {isActive ? 'Active (Visible)' : 'Hidden (Draft)'}
                  </button>
                </div>
              </div>

              {/* Banner Image Upload & Compression */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Banner Image {editing ? '(leave empty to keep current)' : '*'}
                </label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 transition">
                  {preview ? (
                    <div className="w-full h-32 rounded-lg overflow-hidden border border-slate-200 mb-2">
                      <img src={preview} alt="preview" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <Upload size={24} className="text-slate-400 mb-1" />
                  )}
                  <span className="text-xs font-semibold text-slate-600">
                    {file ? file.name : 'Click to choose banner photo (auto-converted to WebP)'}
                  </span>
                  <span className="text-[11px] text-slate-400">Recommended ratio: 16:9 or 21:9</span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
              <button
                type="button"
                onClick={close}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Banner'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}