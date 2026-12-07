'use client';

import React from 'react';
import Link from 'next/link';
import { Settings, Wrench, ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-6">
        {/* Animated Badge Icon */}
        <div className="relative mx-auto w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-inner">
          <Settings size={28} className="animate-[spin_8s_linear_infinite]" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center border-2 border-white">
            <Wrench size={12} />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Sparkles size={12} />
            <span>Under Construction</span>
          </div>

          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Settings Module Coming Soon
          </h1>

          <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
            Wholesale preferences, contact details and admin access roles will arrive here shortly.
          </p>
        </div>

        {/* Status Indicators */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-blue-600" />
            Admin Role: Verified
          </span>
          <span className="font-mono text-[11px] font-semibold text-amber-600 bg-amber-100/70 px-2 py-0.5 rounded">
            v1.0.4 Pending
          </span>
        </div>

        {/* Back to Dashboard */}
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-sm"
          >
            <ArrowLeft size={14} />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}