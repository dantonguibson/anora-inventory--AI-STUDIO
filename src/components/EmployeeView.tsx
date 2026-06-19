import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Search,
  Plus,
  User,
  Laptop,
  History,
  Trash2,
  Edit2,
  X,
  Calendar,
  Building,
  Mail,
  Fingerprint,
  RotateCcw,
  CheckCircle,
} from 'lucide-react';
import { Employee, Asset, Delivery, ReturnRecord, Sector, UserRole } from '../types';

interface EmployeeViewProps {
  employees: Employee[];
  assets: Asset[];
  deliveries: Delivery[];
  returns: ReturnRecord[];
  role: UserRole;
  onAddEmployee: (emp: Employee) => Promise<void>;
  onEditEmployee: (id: string, updated: Partial<Employee>) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
}

export default function EmployeeView({
  employees,
  assets,
  deliveries,
  returns,
  role,
  onAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
}: EmployeeViewProps) {
  const isReadOnly = role !== 'Administrador de TI';

  // Search
  const [search, setSearch] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(employees[0]?.id || null);

  // Form states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);

  // Delete States
  const [empToDelete, setEmpToDelete] = useState<Employee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [department, setDepartment] = useState<Sector>('Suporte');
  const [admissionDate, setAdmissionDate] = useState('');
  const [status, setStatus] = useState<'Ativo' | 'Afastado' | 'Rescindido'>('Ativo');

  // Filtering list
  const filtered = employees.filter(
    (emp) => {
      if (!emp) return false;
      return (
        (emp?.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (emp?.cpf || '').includes(search) ||
        (emp?.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (emp?.role || '').toLowerCase().includes(search.toLowerCase())
      );
    }
  );

  // Selected collaborator profile elements
  const activeEmp = employees.find((e) => e.id === selectedEmpId) || employees[0] || null;

  // Linked Assets
  const linkedAssets = activeEmp ? assets.filter((a) => a.employeeId === activeEmp.id) : [];

  // Handover deliveries history
  const empDeliveries = activeEmp ? deliveries.filter((d) => d.employeeId === activeEmp.id) : [];

  // Returns history
  const empReturns = activeEmp ? returns.filter((r) => r.employeeName === activeEmp.name) : [];

  const triggerOpenAdd = () => {
    setId(`emp_${employees.length + 101}`);
    setName('');
    setCpf('');
    setEmail('');
    setEmpRole('');
    setDepartment('Suporte');
    setAdmissionDate(new Date().toISOString().split('T')[0]);
    setStatus('Ativo');
    setIsAddOpen(true);
  };

  const triggerOpenEdit = (e: Employee) => {
    setEditingEmp(e);
    setId(e.id);
    setName(e.name);
    setCpf(e.cpf);
    setEmail(e.email);
    setEmpRole(e.role);
    setDepartment(e.department);
    setAdmissionDate(e.admissionDate || '');
    setStatus(e.status);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;

    if (!id.trim() || !name.trim() || !email.trim()) {
      setNotification({ type: 'error', message: 'Preencha todos os campos obrigatórios.' });
      return;
    }

    setIsSaving(true);
    const payload: Employee = {
      id: id.trim(),
      name: name.trim(),
      cpf: cpf.trim(),
      email: email.trim(),
      role: empRole.trim(),
      department,
      admissionDate,
      status,
    };

    try {
      if (editingEmp) {
        await onEditEmployee(editingEmp.id, payload);
        setEditingEmp(null);
        setNotification({ type: 'success', message: 'Colaborador atualizado com sucesso.' });
      } else {
        await onAddEmployee(payload);
        setSelectedEmpId(payload.id);
        setIsAddOpen(false);
        setNotification({ type: 'success', message: 'Colaborador cadastrado com sucesso.' });
      }
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Ocorreu um erro ao salvar o colaborador.' });
    } finally {
      setIsSaving(false);
      // Auto-dismiss the toast after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message.includes('sucesso') || prev.message.includes('erro') ? null : prev);
        });
      }, 4000);
    }
  };

  const handleDelete = (empId: string) => {
    if (isReadOnly) return;
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setEmpToDelete(emp);
    }
  };

  const handleConfirmDelete = async () => {
    if (!empToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteEmployee(empToDelete.id);
      setNotification({ type: 'success', message: 'Colaborador excluído com sucesso.' });
      if (selectedEmpId === empToDelete.id) {
        setSelectedEmpId(employees.find((e) => e.id !== empToDelete.id)?.id || null);
      }
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Falha ao excluir o colaborador.' });
    } finally {
      setIsDeleting(false);
      setEmpToDelete(null);
      // Auto-dismiss the toast after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message === 'Colaborador excluído com sucesso.' || prev.message === 'Falha ao excluir o colaborador.' ? null : prev);
        });
      }, 4000);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* LEFT COLUMN: List of employees */}
      <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col h-[750px]">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-anora-gold" />
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
              Colaboradores
            </h3>
          </div>

          {!isReadOnly && (
            <button
              onClick={triggerOpenAdd}
              className="p-1.5 bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white rounded-lg transition"
              title="Adicionar colaborador"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Pesquise por nome, e-mail, cpf..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8.5 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:bg-slate-950 dark:text-white"
          />
        </div>

        {/* List items */}
        <div className="flex-1 overflow-y-auto space-y-2 select-none pr-1">
          {filtered.length > 0 ? (
            filtered.map((emp) => {
              const isSelected = activeEmp?.id === emp.id;
              return (
                <div
                  key={emp.id}
                  onClick={() => setSelectedEmpId(emp.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    isSelected
                      ? 'border-anora-gold dark:border-anora-gold bg-slate-50 dark:bg-slate-850/60'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className={`text-xs font-black leading-tight truncate ${isSelected ? 'text-slate-950 dark:text-white' : 'text-slate-850 dark:text-slate-200'}`}>
                      {emp.name}
                    </p>
                    <p className="text-[10px] text-slate-550 dark:text-slate-400 font-bold mt-1 truncate">
                      {emp.role} • <span className="font-mono">{emp.department}</span>
                    </p>
                  </div>

                  <span
                    className={`text-[8px] font-sans font-black px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                      emp.status === 'Ativo'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700'
                        : emp.status === 'Afastado'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700'
                    }`}
                  >
                    {emp.status}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-slate-500 text-xs font-semibold">Nenhum colaborador encontrado.</div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Interactive Detail Workspace */}
      <div className="lg:col-span-2 space-y-6">
        {activeEmp ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs h-[750px] overflow-y-auto flex flex-col justify-between">
            {/* Profile banner block */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-slate-100 dark:bg-slate-850 text-slate-700 dark:text-slate-300 rounded-full flex items-center justify-center font-display font-black text-xl border">
                    {activeEmp.name.split(' ').slice(0, 2).map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-extrabold text-slate-950 dark:text-white leading-snug">
                      {activeEmp.name}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 font-bold">
                      {activeEmp.role}
                    </p>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => triggerOpenEdit(activeEmp)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border text-slate-700 dark:text-slate-450 hover:bg-slate-50 transition border-slate-200"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(activeEmp.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                )}
              </div>

              {/* Personal specs list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-slate-200 dark:border-slate-800 text-xs">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-slate-500" />
                    <div>
                      <span className="text-[10px] text-slate-550 dark:text-slate-400 block font-black uppercase">E-mail Corporativo</span>
                      <span className="font-bold text-slate-850 dark:text-slate-200">{activeEmp.email}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Fingerprint className="w-4 h-4 text-slate-500" />
                    <div>
                      <span className="text-[10px] text-slate-550 dark:text-slate-400 block font-black uppercase">Registro CPF</span>
                      <span className="font-bold font-mono text-slate-850 dark:text-slate-200">{activeEmp.cpf}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Building className="w-4 h-4 text-slate-400" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Departamento</span>
                      <span className="font-bold text-slate-850 dark:text-slate-200">{activeEmp.department}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Data de Admissão</span>
                      <span className="font-bold text-slate-850 dark:text-slate-200">
                        {new Date(activeEmp.admissionDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Connected Active Equipment segment */}
              <div className="py-6">
                <div className="flex items-center gap-1.5 mb-3.5">
                  <Laptop className="w-4.5 h-4.5 text-anora-gold" />
                  <h4 className="font-display font-extrabold text-[#0e1e38] dark:text-white text-sm">
                    Equipamentos Vinculados no Momento
                  </h4>
                  <span className="ml-[6px] text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 font-bold font-mono rounded-full leading-none">
                    {linkedAssets.length}
                  </span>
                </div>

                {linkedAssets.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {linkedAssets.map((asset) => (
                      <div
                        key={asset.assetNumber}
                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                      >
                        <div>
                          <span className="font-mono text-[9px] font-bold text-anora-gold">
                            {asset.assetNumber}
                          </span>
                          <h5 className="font-display font-bold text-[13px] text-slate-900 dark:text-slate-100 leading-tight mt-1 truncate">
                            {asset.name}
                          </h5>
                          <p className="text-[9px] text-slate-400 leading-none mt-0.5">S/N: {asset.serialNumber}</p>
                        </div>
                        <span className="inline-block self-end text-[8px] font-bold tracking-wider px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 rounded-full uppercase mt-2 text-[8px]">
                          {asset.category}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Nenhum equipamento corporativo atualmente sob responsabilidade desse colaborador.</p>
                )}
              </div>
            </div>

            {/* Downward History Feeds tabs */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-5 grid grid-cols-2 gap-4 h-48 overflow-y-auto">
              {/* Deliveries columns */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <History className="w-4 h-4 text-slate-400" />
                  <h5 className="font-display font-bold text-slate-900 dark:text-white text-xs">Histórico de Entregas</h5>
                </div>
                {empDeliveries.length > 0 ? (
                  <div className="space-y-1.5">
                    {empDeliveries.map((d) => (
                      <div key={d.id} className="text-[10px] p-2 bg-slate-50 dark:bg-slate-950 rounded border text-slate-600 dark:text-slate-400">
                        <p className="font-bold text-slate-850 dark:text-slate-200 truncate">{d.equipmentName}</p>
                        <p className="flex justify-between items-center text-[8px] text-slate-400 mt-1">
                          <span>{new Date(d.deliveryDate).toLocaleDateString('pt-BR')}</span>
                          <span className="font-bold font-mono text-anora-gold">{d.assetNumber}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">Sem termos emitidos.</span>
                )}
              </div>

              {/* Returns columns */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <RotateCcw className="w-4 h-4 text-slate-400" />
                  <h5 className="font-display font-bold text-slate-900 dark:text-white text-xs">Histórico de Devoluções</h5>
                </div>
                {empReturns.length > 0 ? (
                  <div className="space-y-1.5">
                    {empReturns.map((r) => (
                      <div key={r.id} className="text-[10px] p-2 bg-slate-50 dark:bg-slate-950 rounded border text-slate-600 dark:text-slate-400">
                        <p className="font-bold text-slate-850 dark:text-slate-200 truncate">{r.assetName}</p>
                        <p className="flex justify-between items-center text-[8px] text-slate-400 mt-1">
                          <span>{new Date(r.returnDate).toLocaleDateString('pt-BR')}</span>
                          <span className="font-semibold text-rose-500 font-mono italic">{r.condition}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">Sem devoluções anteriores.</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-[750px] bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center border border-slate-100 dark:border-slate-800 rounded-2xl select-none">
            <Users className="w-16 h-16 stroke-1 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-400">Nenhum colaborador cadastrado no sistema</p>
          </div>
        )}
      </div>

      {/* 4. Edit or Add Collaborator Modal Form */}
      {(isAddOpen || editingEmp) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-display font-bold text-slate-900 dark:text-white">
                {editingEmp ? 'Editar Cadastro de Colaborador' : 'Cadastrar Colaborador Anora Spaces'}
              </h3>
              <button
                onClick={() => {
                  setEditingEmp(null);
                  setIsAddOpen(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Identificador do Servidor ID</label>
                  <input
                    type="text"
                    required
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    disabled={!!editingEmp}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5 font-bold text-rose-500">Documento CPF</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 000.000.000-00"
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rodrigo de Alencar Silveira"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">E-mail Corporativo</label>
                <input
                  type="email"
                  required
                  placeholder="Ex: rodrigo.silveira@anoraspaces.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Cargo / Atividade</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Desenvolvedor Senior"
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Departamento</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Sector)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white font-mono"
                  >
                    <option value="Infraestrutura">Infraestrutura</option>
                    <option value="Desenvolvimento">Desenvolvimento</option>
                    <option value="Suporte">Suporte</option>
                    <option value="Sistemas">Sistemas</option>
                    <option value="Segurança">Segurança</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Data Admissão</label>
                  <input
                    type="date"
                    required
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Situação Profissional</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Afastado">Afastado</option>
                    <option value="Rescindido">Rescindido</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEmp(null);
                    setIsAddOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white font-semibold flex items-center gap-2 disabled:opacity-55"
                >
                  {isSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    'Salvar Colaborador'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Safe Centralized Delete Confirmation Modal */}
      <AnimatePresence>
        {empToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center space-y-5"
            >
              {/* Danger/Trash Visual Header */}
              <div className="mx-auto w-12 h-12 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-450 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 animate-pulse" />
              </div>

              {/* Text content */}
              <div className="space-y-2">
                <h3 className="text-base font-display font-bold text-slate-950 dark:text-white">
                  Tem certeza que deseja excluir este registro?
                </h3>
                <p className="text-xs text-slate-550 dark:text-slate-400">
                  O colaborador <span className="font-bold text-slate-800 dark:text-slate-200">{empToDelete.name}</span> (E-mail: {empToDelete.email}) será permanentemente removido do sistema. Essa ação não pode ser desfeita.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setEmpToDelete(null)}
                  className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 transition duration-150 disabled:opacity-50"
                  id="btn_cancel_del_emp"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition duration-150 shadow-md disabled:bg-rose-800 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  id="btn_confirm_del_emp"
                >
                  {isDeleting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Removendo...
                    </>
                  ) : (
                    'Excluir'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Success / Error Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border text-xs font-semibold ${
              notification.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-200'
            }`}
            id="toast_notification_emp"
          >
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="p-1 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-lg"
              title="Fechar notificação"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
