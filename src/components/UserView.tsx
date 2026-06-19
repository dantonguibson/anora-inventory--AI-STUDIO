import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserCheck, Search, Edit2, ShieldAlert, X, Shield, ToggleLeft } from 'lucide-react';
import { UserProfile, UserRole } from '../types';

interface UserViewProps {
  users: UserProfile[];
  role: UserRole;
  onUpdateUserRole: (uid: string, newRole: UserRole, status: 'Ativo' | 'Inativo') => Promise<void>;
}

export default function UserView({ users, role, onUpdateUserRole }: UserViewProps) {
  const isAdmin = role === 'Administrador de TI';

  const [search, setSearch] = useState('');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  // Form states
  const [uRole, setURole] = useState<UserRole>('Administrador de TI');
  const [uStatus, setUStatus] = useState<'Ativo' | 'Inativo'>('Ativo');

  const filtered = users.filter(
    (u) => {
      if (!u) return false;
      return (
        (u?.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (u?.email || '').toLowerCase().includes(search.toLowerCase())
      );
    }
  );

  const handleOpenEdit = (user: UserProfile) => {
    if (!isAdmin) return;
    setEditingUser(user);
    setURole(user.role);
    setUStatus(user.status);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !editingUser) return;

    try {
      await onUpdateUserRole(editingUser.uid, uRole, uStatus);
      setEditingUser(null);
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
            Controle de Acesso de Operadores
          </h1>
          <p className="text-xs text-slate-500">
            Administração de operadores, atribuição de políticas de privilégios (JWT) e governança de segurança do ecossistema.
          </p>
        </div>
      </div>

      {/* Warning Box if not admin */}
      {!isAdmin && (
        <div className="p-4 bg-amber-500/5 border border-amber-200/50 rounded-xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-slate-650 dark:text-slate-400">
            <span className="font-bold text-amber-600 block">Modo de Consulta Restrito</span>
            Apenas usuários com a credencial de <strong className="text-slate-900 dark:text-white">Administrador</strong> possuem autorização regulamentar para readequar atribuições de permissão, redefinir papéis ou bloquear acessos.
          </div>
        </div>
      )}

      {/* Search filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
        <input
          type="text"
          placeholder="Pesquise operadores por nome oficial ou e-mail corporativo cadastrado..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-3 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:text-white"
        />
      </div>

      {/* Operators list grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs select-none">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <th className="p-4">Credencial Oficial</th>
                <th className="p-4">E-mail de Login</th>
                <th className="p-4">Data Registro</th>
                <th className="p-4">Privilégio Nível</th>
                <th className="p-4">Status Conta</th>
                {isAdmin && <th className="p-4 text-right">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
              {filtered.length > 0 ? (
                filtered.map((user) => (
                  <tr key={user.uid} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 text-slate-700 dark:text-slate-350">
                    <td className="p-4 font-bold text-slate-900 dark:text-white">
                      {user.name}
                    </td>
                    <td className="p-4 font-mono text-slate-400">{user.email}</td>
                    <td className="p-4 text-slate-400">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-BR') : 'Abaixo do histórico'}
                    </td>
                    <td className="p-4 text-slate-900 dark:text-white font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-anora-gold" />
                        {user.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-block text-[9px] font-bold px-2.5 py-0.5 rounded-full ${
                          user.status === 'Ativo'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleOpenEdit(user)}
                          className="text-xs text-anora-gold font-bold hover:underline inline-flex items-center gap-1.5"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Readequar Role
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <UserCheck className="w-12 h-12 stroke-1 text-slate-300 mx-auto mb-3" />
                    <span className="text-sm font-medium">Nenhum operador registrado no sistema.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Role Overlay Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-display font-bold text-slate-900 dark:text-white">
                Definir Credencial
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-semibold">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Operador</span>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{editingUser.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">{editingUser.email}</p>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Privilégio Regulamentar</label>
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white font-bold"
                >
                  <option value="Administrador de TI">Administrador de TI (Acesso total)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Estado do Registro</label>
                <select
                  value={uStatus}
                  onChange={(e) => setUStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-955 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Ativo">Ativo (Acesso autorizado completo)</option>
                  <option value="Inativo">Inativo (Bloqueio completo de login)</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-850">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white font-semibold shadow-md"
                >
                  Readequar Nível
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
