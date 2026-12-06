'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Database,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Copy,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Minimize2,
  SlidersHorizontal,
} from 'lucide-react';

const SAMPLE_SQL = `SELECT p.id, p.title, p.contentType, COUNT(c.id) AS totalViews FROM ContentItem p LEFT JOIN ContentMetrics c ON p.id = c.itemId WHERE p.contentType IN ('portfolio', 'blog') AND p.createdAt >= '2025-01-01' GROUP BY p.id, p.title, p.contentType HAVING COUNT(c.id) > 10 ORDER BY totalViews DESC LIMIT 50;`;

function formatSqlQuery(raw: string, uppercase: boolean, indentSize: number): string {
  if (!raw.trim()) return '';
  const pad = ' '.repeat(indentSize);
  let sql = raw.replace(/\s+/g, ' ').trim();

  const majorClauses = [
    'SELECT',
    'FROM',
    'LEFT OUTER JOIN',
    'RIGHT OUTER JOIN',
    'LEFT JOIN',
    'RIGHT JOIN',
    'INNER JOIN',
    'FULL JOIN',
    'CROSS JOIN',
    'JOIN',
    'WHERE',
    'GROUP BY',
    'HAVING',
    'ORDER BY',
    'LIMIT',
    'OFFSET',
    'UNION ALL',
    'UNION',
    'INSERT INTO',
    'VALUES',
    'UPDATE',
    'SET',
    'DELETE FROM',
  ];

  const inlineKeywords = ['AND', 'OR', 'ON', 'AS', 'IN', 'NOT IN', 'IS NULL', 'IS NOT NULL', 'BETWEEN', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'DISTINCT', 'DESC', 'ASC', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];

  majorClauses.forEach((kw) => {
    const regex = new RegExp(`\\b${kw}\\b`, 'gi');
    const target = uppercase ? kw : kw.toLowerCase();
    sql = sql.replace(regex, `\n${target}`);
  });

  inlineKeywords.forEach((kw) => {
    const regex = new RegExp(`\\b${kw}\\b`, 'gi');
    const target = uppercase ? kw : kw.toLowerCase();
    if (kw === 'AND' || kw === 'OR') {
      sql = sql.replace(regex, `\n${pad}${target}`);
    } else {
      sql = sql.replace(regex, target);
    }
  });

  sql = sql.replace(/,\s*/g, `,\n${pad}`);
  return sql.replace(/^\n+/, '').trim();
}

export default function SqlFormatterPage() {
  const [input, setInput] = useState('');
  const [uppercase, setUppercase] = useState(true);
  const [indentSize, setIndentSize] = useState<number>(2);
  const [minified, setMinified] = useState(false);

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const output = useMemo(() => {
    if (!input.trim()) return '';
    if (minified) return input.replace(/\s+/g, ' ').trim();
    return formatSqlQuery(input, uppercase, indentSize);
  }, [input, uppercase, indentSize, minified]);

  const hints = useMemo(() => {
    const list: string[] = [];
    const upper = input.toUpperCase();
    if (/\bSELECT\s+\*/i.test(input)) list.push('Avoid SELECT * in production — specify required columns to reduce I/O.');
    if (/\b(UPDATE|DELETE)\b/i.test(upper) && !/\bWHERE\b/i.test(upper)) list.push('UPDATE/DELETE without WHERE clause affects every row!');
    if (/LIKE\s+['"]%/i.test(input)) list.push('Leading wildcard (LIKE "%...") prevents index usage.');
    if (/\bORDER\s+BY\b/i.test(upper) && !/\bLIMIT\b|\bTOP\b/i.test(upper)) list.push('Consider adding LIMIT / TOP when sorting large tables.');
    return list;
  }, [input]);

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    showToast('Copied formatted SQL');
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'query.sql';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded query.sql');
  };

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Tools</span>
            <span className="sm:hidden">Tools</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <Database className="w-4 h-4 text-[#2563EB] shrink-0" />
              SQL Query Formatter &amp; Optimizer
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              Beautify • Minify • Query Optimization Hints • 100% Offline
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!output}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Copy</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!output}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="hidden sm:inline">.SQL</span>
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-rose-500 cursor-pointer"
            title="Clear"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 transition-all duration-200 ${railCollapsed ? 'w-[52px]' : 'w-[252px]'}`}>
          <div className="p-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" /> SQL Options
              </span>
            )}
            <button type="button" onClick={() => setRailCollapsed((v) => !v)} className="p-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-slate-500 ml-auto cursor-pointer">
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {!railCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mode</div>
                <button
                  type="button"
                  onClick={() => setMinified(false)}
                  className={`w-full px-3 py-2 rounded-lg font-bold flex items-center gap-2 cursor-pointer ${!minified ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'bg-[#F8FAFC] dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'}`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Beautify SQL
                </button>
                <button
                  type="button"
                  onClick={() => setMinified(true)}
                  className={`w-full px-3 py-2 rounded-lg font-bold flex items-center gap-2 cursor-pointer ${minified ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'bg-[#F8FAFC] dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'}`}
                >
                  <Minimize2 className="w-3.5 h-3.5" /> Minify (Single Line)
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Formatting</div>
                <label className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between cursor-pointer font-semibold">
                  <span>Uppercase Keywords</span>
                  <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-[#2563EB]" />
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[2, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setIndentSize(n)}
                      className={`py-1.5 rounded-lg font-semibold border cursor-pointer ${indentSize === n ? 'bg-[#EFF6FF] dark:bg-blue-600/20 border-[#2563EB]/40 text-[#2563EB]' : 'bg-[#F8FAFC] dark:bg-slate-800/60 border-[#E5E7EB] dark:border-slate-700'}`}
                    >
                      {n} Spaces
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sample</div>
                <button
                  type="button"
                  onClick={() => {
                    setInput(SAMPLE_SQL);
                    showToast('Loaded sample query');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 font-semibold cursor-pointer hover:border-[#2563EB]"
                >
                  Load JOIN + GROUP BY Sample
                </button>
              </div>
            </div>
          )}
        </aside>

        <main className="flex-1 flex flex-col overflow-hidden p-3 sm:p-4 gap-3 min-w-0">
          {toastMsg && (
            <div className="fixed top-20 right-6 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </div>
          )}

          {hints.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1 shrink-0">
              <div className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Optimizer Hints
              </div>
              {hints.map((h) => (
                <p key={h} className="text-[11px] text-amber-800 dark:text-amber-200">• {h}</p>
              ))}
            </div>
          )}

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 min-h-0">
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm flex flex-col overflow-hidden min-h-0">
              <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Raw SQL Query</span>
                <span className="text-[11px] font-mono text-slate-400">{input.length} chars</span>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
                placeholder="Paste your SQL query here..."
                className="flex-1 w-full p-4 bg-transparent font-mono text-[13px] leading-relaxed outline-none resize-none"
              />
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm flex flex-col overflow-hidden min-h-0">
              <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Formatted SQL Output</span>
                <span className="text-[11px] font-mono text-slate-400">{output.split('\n').filter(Boolean).length} lines</span>
              </div>
              <textarea
                value={output}
                readOnly
                spellCheck={false}
                placeholder="Formatted SQL will appear live here..."
                className="flex-1 w-full p-4 bg-transparent font-mono text-[13px] leading-relaxed text-emerald-700 dark:text-emerald-300 outline-none resize-none"
              />
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
