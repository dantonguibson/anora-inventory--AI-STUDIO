import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  RotateCcw,
  Plus,
  Search,
  CheckCircle,
  FileText,
  AlertTriangle,
  X,
  User,
  Activity,
  Boxes,
} from 'lucide-react';
import { ReturnRecord, ReturnCondition, Asset, UserRole } from '../types';

interface ReturnViewProps {
  returns: ReturnRecord[];
  assets: Asset[];
  role: UserRole;
  currentUserEmail: string;
  onRegisterReturn: (record: Omit<ReturnRecord, 'id'>) => Promise<void>;
}

export default function ReturnView({
  returns,
  assets,
  role,
  currentUserEmail,
  onRegisterReturn,
}: ReturnViewProps) {
  const isReadOnly = role !== 'Administrador de TI';

  // State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Form states
  const [assetNumber, setAssetNumber] = useState('');
  const [condition, setCondition] = useState<ReturnCondition>('Perfeito estado');
  const [observations, setObservations] = useState('');

  // Filter returns
  const filtered = returns.filter(
    (r) => {
      if (!r) return false;
      return (
        (r?.assetNumber || '').toLowerCase().includes(search.toLowerCase()) ||
        (r?.assetName || '').toLowerCase().includes(search.toLowerCase()) ||
        (r?.employeeName || '').toLowerCase().includes(search.toLowerCase())
      );
    }
  );

  // Get assets currently checked-out (which can render a return)
  const outstandingAssets = assets.filter((a) => a.status === 'Em uso');

  const handleOpenAdd = () => {
    setAssetNumber('');
    setCondition('Perfeito estado');
    setObservations('');
    setIsAddOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    const assetObj = assets.find((a) => a.assetNumber === assetNumber);
    if (!assetObj) {
      alert('Selecione primeiro um patrimônio válido!');
      return;
    }

    const payload: Omit<ReturnRecord, 'id'> = {
      assetNumber,
      assetName: assetObj.name,
      employeeName: assetObj.employeeName || 'Sem Colaborador',
      returnDate: new Date().toISOString(),
      condition,
      observations,
      responsibleUser: currentUserEmail || 'Administrador TI',
    };

    try {
      await onRegisterReturn(payload);
      setIsAddOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-anora-pink dark:text-white">
            Devoluções de Equipamentos
          </h1>
          <p className="text-xs text-slate-500">
            Registro de devolução física de ativos de colaboradores, vistoria técnica inicial de desgaste e atualização instantânea de estoque.
          </p>
        </div>

        {!isReadOnly && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white rounded-lg transition shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Registrar Devolução
          </button>
        )}
      </div>

      {/* Control Box: Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs font-semibold">
        <input
          type="text"
          placeholder="Pesquise devoluções por tombamento, nome, colaborador..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-3 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:text-white font-semibold"
        />
      </div>

      {/* Returns Table layout */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs select-none">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-550 dark:text-slate-400 font-black uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="p-4">Data Devolução</th>
                <th className="p-4">Tombamento / Série</th>
                <th className="p-4">Equipamento</th>
                <th className="p-4">Origem Colaborador</th>
                <th className="p-4">Vistoria de Estado</th>
                <th className="p-4">Fiscais de Devolução</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 font-bold text-slate-800 dark:text-slate-200">
              {filtered.length > 0 ? (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 text-slate-700 dark:text-slate-300">
                    <td className="p-4 font-mono text-[11px] text-slate-550 dark:text-slate-400 font-bold">
                      {new Date(r.returnDate).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-4 text-slate-950 dark:text-white">
                      <span className="font-mono font-bold text-anora-gold">{r.assetNumber}</span>
                    </td>
                    <td className="p-4 font-bold text-slate-900 dark:text-slate-100">
                      {r.assetName}
                    </td>
                    <td className="p-4 font-bold">{r.employeeName}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          r.condition === 'Perfeito estado'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700'
                            : r.condition === 'Pequenos danos'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700'
                            : r.condition === 'Necessita manutenção'
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700'
                        }`}
                      >
                        {r.condition}
                      </span>
                      {r.observations && (
                        <p className="text-[10px] text-slate-500 font-sans italic mt-1 max-w-[180px] truncate" title={r.observations}>
                          &ldquo;{r.observations}&rdquo;
                        </p>
                      )}
                    </td>
                    <td className="p-4 text-slate-550 dark:text-slate-450 font-bold text-[10px]">
                      {r.responsibleUser.split('@')[0]}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <RotateCcw className="w-12 h-12 stroke-1 text-slate-300 mx-auto mb-3" />
                    <span className="text-sm font-medium">Nenhuma devolução registrada no sistema.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registrar Devolução Modal Form */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-8001">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-anora-gold" />
                <h3 className="font-display font-bold text-slate-900 dark:text-white">
                  Registrar Devolução Física
                </h3>
              </div>
              <button
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">1. Escolha Equipamento Atribuído (Atualmente Em Uso/Reservado)</label>
                <select
                  required
                  value={assetNumber}
                  onChange={(e) => setAssetNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Selecione o patrimônio...</option>
                  {outstandingAssets.map((ast) => (
                    <option key={ast.assetNumber} value={ast.assetNumber}>
                      [{ast.assetNumber}] {ast.name} (Atribuído: {ast.employeeName})
                    </option>
                  ))}
                </select>
                {outstandingAssets.length === 0 && (
                  <p className="text-[10px] text-emerald-600 font-bold mt-1">Nenhum equipamento corporativo necessita devolução no momento (tudo limpo).</p>
                )}
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">2. Vistoria: Estado Condicional de Entrada</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ReturnCondition)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-850 p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white font-bold"
                >
                  <option value="Perfeito estado">Perfeito estado (Retorna ao estoque)</option>
                  <option value="Pequenos danos">Pequenos danos (Retorna ao estoque)</option>
                  <option value="Necessita manutenção">Necessita manutenção (Retorna ao conserto/manutenção)</option>
                  <option value="Inutilizado">Inutilizado (Danificado crônico / Descarte)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">3. Observações da Vistoria Técnica</label>
                <textarea
                  required
                  placeholder="Ex: Teclas funcionando perfeitamente. Apresenta marcas normais de uso na carcaça. Carregador e cabo entregues íntegros."
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white h-24 resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={outstandingAssets.length === 0}
                  className="px-5 py-2 rounded-lg bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white font-semibold shadow-md disabled:opacity-50"
                >
                  Finalizar Recebimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
