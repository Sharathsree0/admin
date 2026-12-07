'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Package, Plus, Pencil, Trash2, Upload, X, Loader2, ChevronLeft, ChevronRight, Search, AlertCircle, Phone, Mail } from 'lucide-react';
import api from '@/utils/api';
import { pickList, resolveMediaUrl } from '@/utils/helpers';

interface SpecRow { label: string; value: string }

interface Product {
  id: number;
  name: string;
  category: string;
  description?: string;
  is_available?: number | boolean | string | null;
  specs?: unknown;
  contact_phone?: string;
  contact_email?: string;
  image?: string;
  image_url?: string;
  images?: string[];
  video_url?: string;
}

const DEFAULT_SPECS: SpecRow[] = [
  { label: 'Packaging', value: '' },
  { label: 'Case quantity', value: '' },
  { label: 'Origin', value: '' },
  { label: 'Shelf life', value: '' },
];
const emptyForm = { name: '', category: '', description: '', contact_phone: '', contact_email: '' };
const PER_PAGE = 8;
const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent';

const thumbOf = (p: Product) => p.image_url || p.image || '';

// missing value => available
function isAvailable(raw: unknown): boolean {
  if (raw === undefined || raw === null || raw === '') return true;
  return !['0', 'false', 'no', 'unavailable', 'not available', 'not_available'].includes(String(raw).toLowerCase().trim());
}

function parseSpecs(raw: unknown): SpecRow[] {
  let v: any = raw;
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v);
    } catch {
      return v
        .split('\n')
        .map((l: string) => {
          const i = l.indexOf(':');
          return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : null;
        })
        .filter(Boolean) as SpecRow[];
    }
  }
  if (Array.isArray(v)) {
    return v
      .map((r: any) => ({ label: String(r.label ?? r.name ?? r.key ?? '').trim(), value: String(r.value ?? '').trim() }))
      .filter((r) => r.label);
  }
  if (v && typeof v === 'object') return Object.entries(v).map(([label, value]) => ({ label, value: String(value ?? '') }));
  return [];
}

function Thumb({ src, alt, size = 'w-16 h-16' }: { src: string; alt: string; size?: string }) {
  const [err, setErr] = useState(false);
  return (
    <div className={`${size} rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center text-slate-400`}>
      {src && !err ? <img src={src} alt={alt} className="w-full h-full object-cover" onError={() => setErr(true)} /> : <Package size={24} />}
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [available, setAvailable] = useState(true);
  const [specs, setSpecs] = useState<SpecRow[]>(DEFAULT_SPECS);
  
  // Up to 10 image files and their preview URLs
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products');
      setProducts(pickList<Product>(res.data, 'products'));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.category?.trim() && set.add(p.category.trim()));
    return [...set].sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) => (category === 'all' || p.category?.trim().toLowerCase() === category.toLowerCase()) && (!q || p.name.toLowerCase().includes(q))
    );
  }, [products, category, search]);

  useEffect(() => setPage(1), [category, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setAvailable(true);
    setSpecs(DEFAULT_SPECS.map((r) => ({ ...r })));
    setFiles([]);
    setPreviews([]);
    setFormError('');
    setOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name || '',
      category: p.category || '',
      description: p.description || '',
      contact_phone: p.contact_phone || '',
      contact_email: p.contact_email || '',
    });
    setAvailable(isAvailable(p.is_available));
    const existing = parseSpecs(p.specs);
    setSpecs(existing.length ? existing : DEFAULT_SPECS.map((r) => ({ ...r })));
    setFiles([]);
    setPreviews(thumbOf(p) ? [resolveMediaUrl(thumbOf(p))] : []);
    setFormError('');
    setOpen(true);
  };

  const close = () => { 
    setOpen(false); 
    setFiles([]);
    setPreviews([]);
    if (fileRef.current) fileRef.current.value = ''; 
  };

  // Handle selecting multiple image files (up to 10 total)
  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);

    if (files.length + selected.length > 10) {
      alert('You can upload a maximum of 10 images.');
      return;
    }

    const updated = [...files, ...selected];
    setFiles(updated);
    setPreviews(updated.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (index: number) => {
    const updated = files.filter((_, i) => i !== index);
    setFiles(updated);
    setPreviews(updated.map((f) => URL.createObjectURL(f)));
    if (fileRef.current) fileRef.current.value = '';
  };

  const updateSpec = (i: number, key: keyof SpecRow, val: string) =>
    setSpecs((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));
  const addSpec = () => setSpecs((prev) => [...prev, { label: '', value: '' }]);
  const removeSpec = (i: number) => setSpecs((prev) => prev.filter((_, idx) => idx !== i));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) return setFormError('Product name is required.');
    if (!editing && files.length === 0) return setFormError('Please choose at least one product image.');

    const cleanSpecs = specs
      .map((r) => ({ label: r.label.trim(), value: r.value.trim() }))
      .filter((r) => r.label);

    const data = new FormData();
    data.append('name', form.name.trim());
    data.append('category', form.category.trim() || 'General');
    data.append('description', form.description.trim());
    data.append('is_available', available ? '1' : '0');
    data.append('specs', JSON.stringify(cleanSpecs));
    data.append('contact_phone', form.contact_phone.trim());
    data.append('contact_email', form.contact_email.trim());

    // Append all selected files under key 'images'
    files.forEach((f) => {
      data.append('images', f);
    });

    setSaving(true);
    try {
      if (editing) await api.put(`/products/${editing.id}`, data);
      else await api.post('/products', data);
      close();
      await load();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? Its image files will be removed too.`)) return;
    setDeletingId(p.id);
    try {
      await api.delete(`/products/${p.id}`);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete product.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2"><Package className="text-blue-600" /> Wholesale Products</h1>
          <p className="text-sm text-slate-500 mt-1">Manage the catalog: availability, product details and up to 10 product images.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm">
          <Plus size={16} /> Add Product
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error} <button onClick={load} className="ml-auto font-bold underline">Retry</button>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {['all', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border transition-colors ${category === c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 text-blue-600 animate-spin" /></div>
        ) : visible.length === 0 ? (
          <div className="py-20 text-center text-sm text-slate-400">No products found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((p) => {
              const avail = isAvailable(p.is_available);
              return (
                <div key={p.id} className="flex items-center gap-4 p-4 hover:bg-slate-50">
                  <Thumb src={resolveMediaUrl(thumbOf(p))} alt={p.name} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category || 'General'}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                      <span className={`font-bold px-2 py-0.5 rounded-full border ${avail ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                        {avail ? 'Available' : 'Not available'}
                      </span>
                      {p.contact_phone && <span className="inline-flex items-center gap-1"><Phone size={12} />{p.contact_phone}</span>}
                      {p.contact_email && <span className="inline-flex items-center gap-1"><Mail size={12} />{p.contact_email}</span>}
                      {p.video_url && <span className="text-emerald-600 font-semibold">▶ video linked</span>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(p)} className="p-2.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50" aria-label="Edit"><Pencil size={16} /></button>
                    <button onClick={() => remove(p)} disabled={deletingId === p.id} className="p-2.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label="Delete">
                      {deletingId === p.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={current === 1} onClick={() => setPage(current - 1)} className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronLeft size={16} /></button>
          <span className="text-sm font-semibold text-slate-600">Page {current} of {totalPages}</span>
          <button disabled={current === totalPages} onClick={() => setPage(current + 1)} className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronRight size={16} /></button>
        </div>
      )}

      {/* Create / edit modal */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={close}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-xl rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Product' : 'Add Product'}</h2>
              <button type="button" onClick={close} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-4">
              {formError && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">{formError}</div>}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Product name *</label>
                <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <input className={inputCls} list="cat-suggestions" placeholder="Pick or type" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                  <datalist id="cat-suggestions">{categories.map((c) => <option key={c} value={c} />)}</datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Availability</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAvailable(true)}
                      className={`py-2.5 rounded-lg text-sm font-bold border transition-colors ${available ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50'}`}
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailable(false)}
                      className={`py-2.5 rounded-lg text-sm font-bold border transition-colors ${!available ? 'bg-red-50 text-red-700 border-red-300' : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50'}`}
                    >
                      Not available
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
                <textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              {/* Product details table */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Product details</label>
                <p className="text-[11px] text-slate-400 mb-2">Leave a value empty to show &quot;Ask us&quot; on the website.</p>
                <div className="space-y-2">
                  {specs.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input className={inputCls} placeholder="Label (e.g. Packaging)" value={r.label} onChange={(e) => updateSpec(i, 'label', e.target.value)} />
                      <input className={inputCls} placeholder="Value (e.g. 24 cans / case)" value={r.value} onChange={(e) => updateSpec(i, 'value', e.target.value)} />
                      <button type="button" onClick={() => removeSpec(i)} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0" aria-label="Remove row">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addSpec} className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline">
                  <Plus size={14} /> Add row
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Contact phone / WhatsApp</label>
                  <input className={inputCls} type="tel" placeholder="+62 812 3456 7890" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Contact email</label>
                  <input className={inputCls} type="email" placeholder="sales@example.com" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
                </div>
              </div>

              {/* Multi-image selection (up to 10 images) */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Product images (Up to 10) {editing ? '(optional: pick new images)' : '*'}
                </label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 transition">
                  <Upload size={20} className="text-slate-400 mb-1" />
                  <span className="text-xs font-semibold text-slate-600">Click to choose image(s)</span>
                  <span className="text-[11px] text-slate-400">Select one or multiple photos</span>
                  <input 
                    ref={fileRef} 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    hidden 
                    onChange={handleFiles} 
                  />
                </label>

                {/* Previews strip */}
                {previews.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {previews.map((src, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200">
                        <img src={src} alt="preview" className="w-full h-full object-cover" />
                        {files.length > 0 && (
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="absolute top-0.5 right-0.5 bg-black/60 hover:bg-red-600 text-white rounded-full p-0.5 transition"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
              <button type="button" onClick={close} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60">
                {saving && <Loader2 size={16} className="animate-spin" />} {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}