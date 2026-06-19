import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ClipboardList, Search, Eye, Filter, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { AuditLog, AuditCategory } from '../types';

interface AuditViewProps {
  logs: AuditLog[];
}

export default function AuditView({ logs }: AuditViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

   const filtered = logs
     .filter((log) => {
       if (!log) return false;
       const matchesSearch =
         (log?.userName || '').toLowerCase().includes(search.toLowerCase()) ||
         (log?.userEmail || '').toLowerCase().includes(search.toLowerCase()) ||
         (log?.action || '').toLowerCase().includes(search.toLowerCase()) ||
         (log?.details || '').toLowerCase().includes(search.toLowerCase());
 
       const matchesCat = categoryFilter === 'all' || log?.category === categoryFilter;
 
       return matchesSearch && matchesCat;
     })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-anora-pink dark:text-white">
            Trilha de Auditoria (Logs)
          </h1>
          <p className="text-xs text-slate-500">
            Histórico completo e imutável de modificações, acessorios fiscais, atribuições, entradas, saídas e movimentações do sistema Anora Inventory.
          </p>
        </div>
      </div>

      {/* Control Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 text-xs font-semibold">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquise por usuário penal, email, detalhes ou ação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:text-white font-semibold"
            />
          </div>

          {/* Filter Toggle Button and Popover */}
          <div className="relative">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2.5 rounded-lg border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                categoryFilter !== 'all'
                  ? 'bg-anora-navy text-white border-anora-navy dark:bg-anora-gold dark:text-slate-950 dark:border-anora-gold font-extrabold shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
              title="Filtrar dados"
              aria-label="Filtrar dados"
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {categoryFilter !== 'all' && (
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              )}
            </button>

            {/* Dropdown Popover */}
            <AnimatePresence>
              {showFilters && (
                <>
                  {/* Invisible backdrop to detect clicks outside on the whole screen */}
                  <div
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setShowFilters(false)}
                  />

                  {/* Popover Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xl z-50 flex flex-col gap-4 text-xs font-semibold"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-slate-900 dark:text-white font-bold uppercase tracking-wider text-[10px]">
                        Filtros de Auditoria
                      </span>
                      {categoryFilter !== 'all' && (
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('all');
                          }}
                          className="text-[10px] text-rose-500 hover:text-rose-600 underline uppercase tracking-wider font-extrabold cursor-pointer"
                        >
                          Limpar tudo
                        </button>
                      )}
                    </div>

                    {/* Category Filter */}
                    <div className="space-y-1.5 pb-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        Categoria do Log
                      </label>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white text-xs font-semibold focus:ring-1 focus:ring-anora-gold focus:border-anora-gold transition"
                      >
                        <option value="all">Categoria: Todas</option>
                        <option value="Entradas">Entradas</option>
                        <option value="Saídas">Saídas</option>
                        <option value="Edições">Edições</option>
                        <option value="Exclusões">Exclusões</option>
                        <option value="Entregas">Entregas</option>
                        <option value="Devoluções">Devoluções</option>
                      </select>
                    </div>

                    {/* Apply Button */}
                    <button
                      type="button"
                      onClick={() => setShowFilters(false)}
                      className="w-full py-2 px-4 text-xs font-semibold uppercase tracking-wider text-white bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 rounded-lg transition shadow-md cursor-pointer text-center mt-1"
                    >
                      Aplicar filtros
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Audit table layout */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs select-none">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-550 dark:text-slate-400 font-black uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="p-4">Estampa Temporal</th>
                <th className="p-4">Operador</th>
                <th className="p-4">Estação IP</th>
                <th className="p-4">Categoria</th>
                <th className="p-4">Operação Efetuada</th>
                <th className="p-4">Especificações detalhadas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 font-bold text-slate-800 dark:text-slate-200">
              {filtered.length > 0 ? (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 text-slate-700 dark:text-slate-350">
                    <td className="p-4 font-mono text-[11px] text-slate-550 dark:text-slate-400 font-bold shrink-0">
                      {new Date(log.timestamp).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="p-4 text-slate-900 dark:text-white">
                      <p className="font-extrabold">{log.userName}</p>
                      <p className="text-[10px] text-slate-550 dark:text-slate-400 font-semibold">{log.userEmail}</p>
                    </td>
                    <td className="p-4 font-mono text-slate-650 dark:text-slate-400 text-[10px] font-bold">{log.ip || '127.0.0.1'}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          log.category === 'Entradas'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700'
                            : log.category === 'Saídas'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700'
                            : log.category === 'Entregas'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700'
                            : log.category === 'Devoluções'
                            ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {log.category}
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-950 dark:text-slate-150">{log.action}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400 text-[11px] font-sans text-left leading-relaxed max-w-xs break-words font-medium">
                      {log.details}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <ShieldCheck className="w-12 h-12 stroke-1 text-slate-300 mx-auto mb-3 animate-pulse" />
                    <span className="text-sm font-medium">Nenhum evento auditável correspondente encontrado.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
