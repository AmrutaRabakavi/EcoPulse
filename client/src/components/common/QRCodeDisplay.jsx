import React, { useState, useEffect } from 'react';
import { Copy, Check, Clock, Sparkles, KeyRound } from 'lucide-react';

/**
 * Dynamic Text Claim Code Display (OLED-style) with live 60s countdown
 */
const QRCodeDisplay = ({
  code,
  points = 25,
  expiresAt,
  durationSeconds = 60,
  onExpired,
}) => {
  const [copied, setCopied] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(durationSeconds);

  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const target = new Date(expiresAt).getTime();
      const diff = Math.max(0, Math.round((target - now) / 1000));
      setSecondsRemaining(diff);

      if (diff <= 0) {
        clearInterval(interval);
        if (onExpired) onExpired();
      }
    }, 500);

    return () => clearInterval(interval);
  }, [expiresAt, onExpired]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const progressPct = Math.max(0, Math.min(100, (secondsRemaining / durationSeconds) * 100));
  const isUrgent = secondsRemaining <= 15;

  return (
    <div className="flex flex-col items-center bg-white p-6 rounded-3xl border border-slate-200 shadow-xl max-w-sm mx-auto text-center">
      {/* Top Banner */}
      <div className="flex items-center justify-between w-full mb-4 px-1">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>+{points} EcoPoints</span>
        </div>
        <div
          className={`inline-flex items-center space-x-1 text-xs font-mono font-semibold px-2.5 py-1 rounded-full ${
            isUrgent
              ? 'bg-rose-100 text-rose-700 animate-pulse'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{secondsRemaining}s left</span>
        </div>
      </div>

      {/* OLED-Style Digital Text Code Screen */}
      <div className="w-full bg-slate-900 rounded-2xl p-6 border-2 border-slate-700 shadow-inner space-y-3">
        <div className="inline-flex items-center space-x-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400">
          <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
          <span>Enter Station Claim Code</span>
        </div>

        <div className="flex items-center justify-center space-x-2">
          <span className="font-mono font-extrabold text-3xl tracking-widest text-emerald-400 select-all">
            {code}
          </span>
          <button
            onClick={handleCopyCode}
            title="Copy claim code"
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        <p className="text-[11px] font-mono text-slate-400">
          Single-use code &bull; Valid for {secondsRemaining}s
        </p>
      </div>

      {/* Progress Bar for Expiration */}
      <div className="w-full bg-slate-100 rounded-full h-1.5 mt-4 overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${
            isUrgent ? 'bg-rose-500' : 'bg-emerald-500'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};

export default QRCodeDisplay;
