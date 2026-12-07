'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Video, Plus, Trash2, X, Upload, Loader2, Link2, AlertCircle } from 'lucide-react';
import api from '@/utils/api';
import { pickList, resolveMediaUrl, isVideoUrl, formatDate } from '@/utils/helpers';

interface Post {
  id: number;
  content?: string;
  caption?: string;
  media_url?: string;
  media_type?: string;
  product_id?: number | null;
  product_name?: string | null;
  created_at?: string;
}
interface ProductOption { id: number; name: string }

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent';

export default function ShowcasePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [productId, setProductId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [p, pr] = await Promise.all([api.get('/community'), api.get('/products').catch(() => null)]);
      setPosts(pickList<Post>(p.data, 'posts'));
      if (pr) setProducts(pickList<ProductOption>(pr.data, 'products').map((x: any) => ({ id: x.id, name: x.name })));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load showcase posts.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const openModal = () => { setContent(''); setProductId(''); setFile(null); setFormError(''); setOpen(true); };
  const close = () => { setOpen(false); if (fileRef.current) fileRef.current.value = ''; };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!file) return setFormError('Please choose a video or image to upload.');
    const data = new FormData();
    data.append('media', file);
    data.append('content', content.trim());
    if (productId) data.append('product_id', productId);

    setSaving(true);
    try {
      await api.post('/community', data);
      close();
      await load();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Post) => {
    if (!confirm('Delete this showcase post? The video file will be removed from the server.')) return;
    setDeletingId(p.id);
    try {
      await api.delete(`/community/${p.id}`);
      setPosts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete post.');
    } finally {
      setDeletingId(null);
    }
  };

  const productName = (p: Post) => p.product_name || products.find((x) => String(x.id) === String(p.product_id))?.name || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2"><Video className="text-blue-600" /> Video Showcase</h1>
          <p className="text-sm text-slate-500 mt-1">Upload launch reels and product ads. Link a video to a product so buyers can click through.</p>
        </div>
        <button onClick={openModal} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm">
          <Plus size={16} /> Upload Video
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error} <button onClick={load} className="ml-auto font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24 bg-white rounded-2xl border border-slate-200"><Loader2 className="w-8 h-8 text-blue-600 animate-spin" /></div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center text-sm text-slate-400 bg-white rounded-2xl border border-slate-200">No showcase videos yet. Upload your first one.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {posts.map((p) => {
            const url = resolveMediaUrl(p.media_url);
            const video = p.media_type === 'video' || isVideoUrl(p.media_url);
            const name = productName(p);
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="bg-black aspect-[9/16] max-h-[420px] w-full">
                  {video ? (
                    <video src={url} controls muted playsInline preload="metadata" className="w-full h-full object-contain" />
                  ) : (
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <p className="text-sm text-slate-800 line-clamp-3">{p.content || p.caption || <span className="text-slate-400">No caption</span>}</p>
                  {name && <span className="inline-flex items-center gap-1.5 self-start text-[11px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full"><Link2 size={12} /> {name}</span>}
                  <div className="flex items-center justify-between mt-auto pt-2">
                    <span className="text-xs text-slate-400">{formatDate(p.created_at)}</span>
                    <button onClick={() => remove(p)} disabled={deletingId === p.id} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label="Delete">
                      {deletingId === p.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={close}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Upload Showcase Video</h2>
              <button type="button" onClick={close} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              {formError && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">{formError}</div>}

              <label className="block border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 overflow-hidden">
                {preview ? (
                  file?.type.startsWith('video/') ? <video src={preview} muted playsInline className="w-full max-h-64 object-contain bg-black" /> : <img src={preview} alt="preview" className="w-full max-h-64 object-cover" />
                ) : (
                  <div className="py-10 text-center text-sm text-slate-500 flex flex-col items-center gap-2"><Upload size={22} /> Click to choose a video or image</div>
                )}
                <input ref={fileRef} type="file" accept="video/*,image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Caption</label>
                <textarea rows={3} className={inputCls} placeholder="Describe this launch / ad…" value={content} onChange={(e) => setContent(e.target.value)} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Linked product (optional)</label>
                <select className={inputCls} value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">- No linked product -</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
              <button type="button" onClick={close} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60">
                {saving && <Loader2 size={16} className="animate-spin" />} {saving ? 'Uploading…' : 'Upload'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
