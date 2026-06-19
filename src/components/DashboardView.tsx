import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Package,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  History,
  TrendingUp,
  Boxes,
} from 'lucide-react';
import { Product, Asset, StockMovement, Delivery } from '../types';

interface DashboardViewProps {
  products: Product[];
  assets: Asset[];
  movements: StockMovement[];
  deliveries: Delivery[];
  onNavigate: (tab: string) => void;
  darkMode?: boolean;
}

export default function DashboardView({
  products,
  assets,
  movements,
  deliveries,
  onNavigate,
  darkMode = false,
}: DashboardViewProps) {
  // 1. Calculations
  const totalProductsRegistered = products.length;
  const totalAssets = assets.length;

  const assetsInUse = assets.filter((a) => a.status === 'Em uso').length;
  const assetsInStock = assets.filter((a) => a.status === 'Estoque').length;
  const itemsBelowMinStock = products.filter((p) => p.quantity < p.minStock);

  // 2. Charts Data
  // Assets per sector chart
  const sectors = ['Infraestrutura', 'Desenvolvimento', 'Suporte', 'Sistemas', 'Segurança'];
  const assetsBySector = sectors.map((sec) => {
    return {
      name: sec,
      Ativos: assets.filter((a) => a.sector === sec).length,
      Estoques: products.filter((p) => p.sector === sec).reduce((sum, p) => sum + p.quantity, 0),
    };
  });

  // Assets category chart
  const assetCategoriesCount: { [key: string]: number } = {};
  assets.forEach((ast) => {
    assetCategoriesCount[ast.category] = (assetCategoriesCount[ast.category] || 0) + 1;
  });

  const assetsByCategoryData = Object.keys(assetCategoriesCount).map((cat) => ({
    name: cat,
    val: assetCategoriesCount[cat],
  }));

  const COLORS = darkMode
    ? ['#ec4899', '#c5a880', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#a78bfa', '#ec4899', '#818cf8']
    : ['#0e1e38', '#c5a880', '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

  // Latest movements
  const latestMovements = [...movements]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Latest terms generated
  const latestTerms = [...deliveries]
    .sort((a, b) => new Date(b.deliveryDate).getTime() - new Date(a.deliveryDate).getTime())
    .slice(0, 5);

  // Motion variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Top Welcome Title Banner */}
      <div id="dashboard-header" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-anora-pink dark:text-white tracking-tight">
            Dashboard de TI
          </h1>
          <p className="text-sm text-slate-650 dark:text-slate-400 mt-1 font-semibold">
            Visão geral em tempo real de ativos, insumos críticos, infraestrutura e termos de responsabilidade.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onNavigate('stock')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Boxes className="w-4 h-4" />
            Ver Estoque
          </button>
          <button
            onClick={() => onNavigate('new-delivery')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white rounded-lg transition"
          >
            <ClipboardList className="w-4 h-4" />
            Nova Entrega
          </button>
        </div>
      </div>

      {/* Primary KPI Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1 */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Produtos Estoque
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
              {totalProductsRegistered}
            </h3>
            <p className="text-xs text-slate-650 dark:text-slate-400 mt-1 font-semibold">Categorias cadastradas</p>
          </div>
        </motion.div>

        {/* KPI 2 */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Patrimônios Ativos
            </span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
              {totalAssets}
            </h3>
            <p className="text-xs text-slate-650 dark:text-slate-400 mt-1 font-semibold">Dispositivos rastreáveis</p>
          </div>
        </motion.div>

        {/* KPI 3 */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Em Uso
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
              {assetsInUse}
            </h3>
            <p className="text-xs text-slate-650 dark:text-slate-400 mt-1 font-semibold">Equipados com colaboradores</p>
          </div>
        </motion.div>

        {/* KPI 4 */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Disponível Estoque
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-display">
              {assetsInStock}
            </h3>
            <p className="text-xs text-slate-650 dark:text-slate-400 mt-1 font-semibold">Equipamentos em estoque</p>
          </div>
        </motion.div>

        {/* KPI 5 */}
        <motion.div
          variants={itemVariants}
          className={`bg-white dark:bg-slate-900 p-5 rounded-2xl border shadow-xs flex flex-col justify-between transition-colors ${
            itemsBelowMinStock.length > 0
              ? 'border-rose-200 bg-rose-50/15 dark:border-rose-950/50 dark:bg-rose-950/5'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Crítico / Estoque Mín
            </span>
            <div
              className={`p-2 rounded-xl ${
                itemsBelowMinStock.length > 0
                  ? 'bg-rose-105 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-400'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3
              className={`text-2xl font-bold font-display ${
                itemsBelowMinStock.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {itemsBelowMinStock.length}
            </h3>
            <p className="text-xs text-slate-650 dark:text-slate-400 mt-1 font-semibold">Insumos abaixo do limite</p>
          </div>
        </motion.div>
      </div>

      {/* Two Columns for Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-anora-gold" />
                <h3 className="font-display font-bold text-anora-pink dark:text-white text-base">
                  Distribuição por Setor
                </h3>
              </div>
            </div>
            
            {/* Custom Legend */}
            <div className="flex flex-wrap items-center gap-4 text-[10px] sm:text-xs font-semibold mb-4 justify-end">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded bg-anora-navy dark:bg-anora-pink shrink-0" />
                <span className="text-slate-650 dark:text-slate-450">Patrimônios Físicos</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded bg-anora-gold shrink-0" />
                <span className="text-slate-650 dark:text-slate-450">Soma Qtd Produtos</span>
              </div>
            </div>
          </div>

          <div className="h-68 w-full flex items-end justify-between gap-1 sm:gap-4 relative border-b border-l border-slate-200 dark:border-slate-800 pl-2 pb-1 text-xs">
            {/* Y-Axis Grid Lines & Scales */}
            {(() => {
              const maxSectorVal = Math.max(
                1,
                ...assetsBySector.map((s) => Math.max(s.Ativos, s.Estoques))
              );
              const gridScales = [0, 0.25, 0.5, 0.75, 1];
              
              return (
                <>
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pr-2">
                    {gridScales.map((ratio, idx) => (
                      <div key={idx} className="w-full border-t border-slate-100 dark:border-slate-800/40 relative">
                        <span className="absolute -left-9 -translate-y-1/2 text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500">
                          {Math.round(maxSectorVal * (1 - ratio))}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Columns Section */}
                  <div className="w-full h-full flex items-end justify-around pt-5 pb-1 z-10 relative">
                    {assetsBySector.map((sec) => {
                      const scaleAtivos = (sec.Ativos / maxSectorVal) * 100;
                      const scaleEstoques = (sec.Estoques / maxSectorVal) * 100;
                      
                      return (
                        <div key={sec.name} className="flex flex-col items-center justify-end h-full flex-1 max-w-[65px] group">
                          {/* Bars Container */}
                          <div className="flex items-end gap-1 sm:gap-2 h-full w-full justify-center pb-1">
                            {/* Bar 1: Ativos */}
                            <div className="relative w-2 sm:w-3.5 group/bar flex justify-center">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${scaleAtivos}%` }}
                                transition={{ duration: 0.8, ease: 'easeOut' }}
                                className="w-full rounded-t-xs sm:rounded-t bg-anora-navy dark:bg-anora-pink min-h-[1px]"
                              />
                              {/* Tooltip on individual bar hover */}
                              <div className="absolute bottom-full mb-1.5 opacity-0 group-hover/bar:opacity-100 pointer-events-none transition-opacity bg-slate-900 dark:bg-slate-800 text-white text-[9px] py-1 px-1.5 rounded font-mono font-black z-50 shadow-lg">
                                {sec.Ativos}
                              </div>
                            </div>
                            
                            {/* Bar 2: Estoques */}
                            <div className="relative w-2 sm:w-3.5 group/bar flex justify-center">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${scaleEstoques}%` }}
                                transition={{ duration: 0.8, ease: 'easeOut' }}
                                className="w-full rounded-t-xs sm:rounded-t bg-anora-gold min-h-[1px]"
                              />
                              {/* Tooltip on individual bar hover */}
                              <div className="absolute bottom-full mb-1.5 opacity-0 group-hover/bar:opacity-100 pointer-events-none transition-opacity bg-slate-900 dark:bg-slate-800 text-white text-[9px] py-1 px-1.5 rounded font-mono font-black z-50 shadow-lg">
                                {sec.Estoques}
                              </div>
                            </div>
                          </div>
                          
                          {/* Label under chart */}
                          <span className="text-[9px] font-sans font-bold text-slate-550 dark:text-slate-500 mt-2 truncate w-full text-center">
                            {sec.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs"
        >
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-anora-accent" />
            <h3 className="font-display font-bold text-anora-pink dark:text-white text-base">
              Patrimônio por Categoria
            </h3>
          </div>
          <div className="h-72 w-full flex items-center justify-center">
            {assetsByCategoryData.length > 0 ? (
              (() => {
                const totalPieVal = assetsByCategoryData.reduce((sum, item) => sum + item.val, 0);
                return (
                  <div className="w-full h-full flex flex-col sm:flex-row items-center justify-between">
                    <div className="w-full sm:w-1/2 flex items-center justify-center h-60">
                      <svg width="180" height="180" viewBox="0 0 200 200" className="max-w-full drop-shadow-xs">
                        {/* Background Circle */}
                        <circle cx="100" cy="100" r="70" fill="transparent" stroke={darkMode ? '#1e293b' : '#f1f5f9'} strokeWidth="18" />
                        
                        {(() => {
                          let accumulatedOffset = 0;
                          const radius = 70;
                          const circumference = 2 * Math.PI * radius; // ~439.82
                          
                          return assetsByCategoryData.map((item, index) => {
                            const percentage = item.val / totalPieVal;
                            const strokeDashoffset = circumference - (percentage * circumference);
                            const rotation = (accumulatedOffset / totalPieVal) * 360 - 90;
                            accumulatedOffset += item.val;
                            
                            return (
                              <circle
                                key={item.name}
                                cx="100"
                                cy="100"
                                r={radius}
                                fill="transparent"
                                stroke={COLORS[index % COLORS.length]}
                                strokeWidth="18"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                transform={`rotate(${rotation} 100 100)`}
                                className="transition-all duration-300 ease-out hover:stroke-[22] cursor-pointer"
                              />
                            );
                          });
                        })()}
                        
                        {/* Hole Text Label */}
                        <text x="100" y="96" textAnchor="middle" className="font-display font-black text-xl fill-slate-900 dark:fill-white">
                          {totalPieVal}
                        </text>
                        <text x="100" y="114" textAnchor="middle" className="font-sans font-bold text-[9px] uppercase tracking-wider fill-slate-400 dark:fill-slate-500">
                          Patrimônios
                        </text>
                      </svg>
                    </div>
                    <div className="w-full sm:w-1/2 max-h-60 overflow-y-auto space-y-1 sm:pl-4">
                      {assetsByCategoryData.map((item, index) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          ></div>
                          <span className="font-black text-slate-700 dark:text-slate-300 truncate max-w-28">
                            {item.name}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100 ml-auto bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono">
                            {item.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            ) : (
              <p className="text-slate-550 dark:text-slate-500 text-xs font-semibold">Nenhum patrimônio cadastrado.</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Dynamic Activity Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latest movements */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-slate-700 dark:text-slate-400" />
              <h3 className="font-display font-extrabold text-anora-pink dark:text-white text-base">
                Últimas Movimentações
              </h3>
            </div>
            <button
              onClick={() => onNavigate('Auditoria')}
              className="text-xs text-anora-gold hover:underline font-bold"
            >
              Ver Tudo
            </button>
          </div>

          <div className="space-y-3.5">
            {latestMovements.length > 0 ? (
              latestMovements.map((move) => (
                <div
                  key={move.id}
                  className="flex items-start justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800/80 hover:scale-[1.01] transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`font-mono text-[9px] uppercase font-bold px-2 py-1 rounded-md shrink-0 border mt-0.5 ${
                        move.type === 'entrada'
                          ? 'bg-emerald-50 dark:bg-emerald-950/25 text-emerald-600 border-emerald-100 dark:border-emerald-950/50'
                          : move.type === 'saída'
                          ? 'bg-rose-50 dark:bg-rose-950/25 text-rose-600 border-rose-100 dark:border-rose-950/50'
                          : 'bg-amber-50 dark:bg-amber-950/25 text-amber-600 border-amber-100 dark:border-amber-950/50'
                      }`}
                    >
                      {move.type}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {move.productName}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 font-medium">
                        Qtd: <span className="font-bold text-slate-800 dark:text-slate-300">{move.quantity}</span> • Por {move.userName}
                      </p>
                      {move.notes && (
                        <p className="text-[10px] text-slate-550 dark:text-slate-500 italic mt-1 font-sans font-medium">
                          &ldquo;{move.notes}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-550 dark:text-slate-400 shrink-0 select-none font-bold">
                    {new Date(move.date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-xs text-slate-550 dark:text-slate-500 font-bold">Nenhuma movimentação de estoque registrada.</p>
            )}
          </div>
        </motion.div>

        {/* Latest Terms */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-slate-700 dark:text-slate-400" />
              <h3 className="font-display font-extrabold text-anora-pink dark:text-white text-base">
                Últimos Termos Gerados
              </h3>
            </div>
            <button
              onClick={() => onNavigate('Entregas')}
              className="text-xs text-anora-gold hover:underline font-bold"
            >
              Ver Todos
            </button>
          </div>

          <div className="space-y-3.5">
            {latestTerms.length > 0 ? (
              latestTerms.map((term) => (
                <div
                  key={term.id}
                  className="flex items-start justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800/80 hover:scale-[1.01] transition-all"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-black text-slate-900 dark:text-slate-100">
                        {term.employeeName}
                      </p>
                      <span
                        className={`text-[9px] font-sans font-bold px-2 py-0.5 rounded-full ${
                          term.status === 'Emitido'
                            ? 'bg-emerald-55 dark:bg-emerald-950/30 text-emerald-650 dark:text-emerald-400'
                            : 'bg-amber-55 dark:bg-amber-950/30 text-amber-650 dark:text-amber-400'
                        }`}
                      >
                        {term.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-semibold">
                      {term.equipmentName} • Patrimônio:{' '}
                      <span className="font-mono text-anora-gold font-bold">{term.assetNumber}</span>
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-550 dark:text-slate-400 shrink-0 select-none font-bold">
                    {new Date(term.deliveryDate).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                    })}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-xs text-slate-550 dark:text-slate-500 font-bold">Nenhum termo de entrega emitido.</p>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
