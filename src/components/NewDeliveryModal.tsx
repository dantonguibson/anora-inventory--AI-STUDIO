import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, User, Laptop, Info, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { Asset, Employee, Delivery, Sector } from '../types';

interface NewDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: Asset[];
  employees: Employee[];
  currentUserEmail: string;
  onEmitDelivery: (delivery: Omit<Delivery, 'id'>) => Promise<void>;
  onAddEmployee: (emp: Employee) => Promise<void>;
}

export default function NewDeliveryModal({
  isOpen,
  onClose,
  assets,
  employees,
  currentUserEmail,
  onEmitDelivery,
  onAddEmployee,
}: NewDeliveryModalProps) {
  // Navigation / Selection Type
  const [empSelectionType, setEmpSelectionType] = useState<'existente' | 'novo'>('existente');

  // Available Assets (in stock)
  const availableAssets = assets.filter((a) => a.status === 'Estoque');

  // Fields
  const [selectedAssetNum, setSelectedAssetNum] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');

  // Manual asset entry / overrides
  const [equipmentName, setEquipmentName] = useState('');
  const [assetNumber, setAssetNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');

  // Collaborator Create Fields
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpCpf, setNewEmpCpf] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('');
  const [newEmpDept, setNewEmpDept] = useState<Sector>('Suporte');

  // General fields
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [observations, setObservations] = useState('');
  const [collaboratorDept, setCollaboratorDept] = useState<Sector>('Suporte');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorStr, setErrorStr] = useState<string | null>(null);

  // Auto-fill asset tracking
  useEffect(() => {
    if (selectedAssetNum) {
      const selectedAsset = assets.find((a) => a.assetNumber === selectedAssetNum);
      if (selectedAsset) {
        setEquipmentName(selectedAsset.name);
        setAssetNumber(selectedAsset.assetNumber);
        setSerialNumber(selectedAsset.serialNumber);
      }
    } else {
      setEquipmentName('');
      setAssetNumber('');
      setSerialNumber('');
    }
  }, [selectedAssetNum, assets]);

  // Auto-fill collaborator sector tracking
  useEffect(() => {
    if (empSelectionType === 'existente' && selectedEmpId) {
      const emp = employees.find((e) => e.id === selectedEmpId);
      if (emp) {
        setCollaboratorDept(emp.department);
      }
    } else if (empSelectionType === 'novo') {
      setCollaboratorDept(newEmpDept);
    }
  }, [selectedEmpId, empSelectionType, newEmpDept, employees]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorStr(null);

    try {
      // 1. Asset Validation
      if (!assetNumber.trim()) {
        throw new Error('Por favor, informe ou selecione o número de patrimônio.');
      }

      // Check if selected or manually input asset is already in use
      const existingAsset = assets.find(
        (a) => a.assetNumber.toLowerCase() === assetNumber.toLowerCase().trim()
      );

      if (existingAsset && existingAsset.status !== 'Estoque') {
        throw new Error(
          `O equipamento patrimônio "${existingAsset.assetNumber}" não está disponível no estoque (Status atual: ${existingAsset.status}).`
        );
      }

      // 2. Collaborator details resolval
      let finalEmpId = '';
      let finalEmpName = '';
      let finalEmpRole = '';
      let finalEmpDept: Sector = 'Suporte';

      if (empSelectionType === 'novo') {
        if (!newEmpName.trim()) throw new Error('O nome do colaborador é obrigatório.');
        if (!newEmpCpf.trim()) throw new Error('O CPF do colaborador é obrigatório.');
        if (!newEmpEmail.trim()) throw new Error('O e-mail do colaborador é obrigatório.');
        if (!newEmpRole.trim()) throw new Error('O cargo do colaborador é obrigatório.');

        finalEmpId = `emp_${Date.now()}`;
        finalEmpName = newEmpName.trim();
        finalEmpRole = newEmpRole.trim();
        finalEmpDept = newEmpDept;

        // Register the new employee in Firestore
        const empObject: Employee = {
          id: finalEmpId,
          name: finalEmpName,
          cpf: newEmpCpf.trim(),
          email: newEmpEmail.trim(),
          role: finalEmpRole,
          department: finalEmpDept,
          admissionDate: new Date().toISOString().split('T')[0],
          status: 'Ativo',
        };

        await onAddEmployee(empObject);
      } else {
        if (!selectedEmpId) {
          throw new Error('Selecione um colaborador responsável.');
        }
        const emp = employees.find((e) => e.id === selectedEmpId);
        if (!emp) {
          throw new Error('Colaborador selecionado não foi encontrado.');
        }
        finalEmpId = emp.id;
        finalEmpName = emp.name;
        finalEmpRole = emp.role;
        finalEmpDept = collaboratorDept; // Keep track of potentially modified or selected sector
      }

      // 3. Assemble document text
      const documentText = `Declaro que recebi os equipamentos descritos acima e me responsabilizo por sua correta utilização e conservação durante o período em que estiverem sob minha responsabilidade. Setor designado: ${finalEmpDept}.`;

      // 4. Send Omit<Delivery, 'id'> payload
      const deliveryPayload: Omit<Delivery, 'id'> = {
        employeeId: finalEmpId,
        employeeName: finalEmpName,
        employeeRole: finalEmpRole,
        employeeDepartment: finalEmpDept,
        equipmentName: equipmentName || `Equipamento Patrimônio ${assetNumber}`,
        assetNumber: assetNumber.toUpperCase().trim(),
        serialNumber: serialNumber.trim() || 'N/S Não informado',
        deliveryDate: new Date(deliveryDate).toISOString(),
        responsibleUser: currentUserEmail || 'Administrador de TI',
        observations: observations.trim(),
        text: documentText,
        collaboratorSignature: '', // Empty path for digital fallback, can be signed from Term view
        tiSignature: '',
        status: 'Pendente', // Ready for digital signature inside Handovers list
        handoverType: 'digital',
      };

      await onEmitDelivery(deliveryPayload);
      setSuccess(true);

      // Auto clear and close after visual confirmation delay
      setTimeout(() => {
        handleReset();
        onClose();
      }, 2000);
    } catch (err: any) {
      console.error(err);
      setErrorStr(err.message || 'Erro inesperado ao registrar a entrega.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setEmpSelectionType('existente');
    setSelectedAssetNum('');
    setSelectedEmpId('');
    setEquipmentName('');
    setAssetNumber('');
    setSerialNumber('');
    setNewEmpName('');
    setNewEmpCpf('');
    setNewEmpEmail('');
    setNewEmpRole('');
    setNewEmpDept('Suporte');
    setDeliveryDate(new Date().toISOString().split('T')[0]);
    setObservations('');
    setCollaboratorDept('Suporte');
    setSuccess(false);
    setErrorStr(null);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800"
        >
          {/* Header */}
          <div className="bg-slate-50 dark:bg-slate-950 p-5 border-b border-slate-150 dark:border-slate-800/60 flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-pink-50 dark:bg-pink-950 text-anora-pink">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-slate-900 dark:text-white text-base">
                  Nova Entrega de Equipamento
                </h3>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                  Atribuir patrimônio das coleções Anora Spaces
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                handleReset();
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success screen overlay */}
          {success ? (
            <div className="p-10 text-center flex flex-col items-center justify-center min-h-[350px] space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 animate-bounce" />
              <h4 className="font-display font-extrabold text-slate-900 dark:text-white text-lg">
                Entrega Registrada com Sucesso!
              </h4>
              <p className="text-xs text-slate-550 dark:text-slate-450 max-w-sm">
                O termo de responsabilidade foi emitido no painel de Termos e o status do equipamento patrimonial foi atualizado para <strong>Em uso</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-semibold overflow-y-auto max-h-[75vh]">
              {/* Error Callout */}
              {errorStr && (
                <div className="flex gap-2 p-3.5 bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400 rounded-xl border border-rose-100 dark:border-rose-900">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold">Ocorreu um erro no processo</h5>
                    <p className="text-[11px] mt-0.5 leading-relaxed font-semibold">{errorStr}</p>
                  </div>
                </div>
              )}

              {/* SECTION 1: EQUIPAMENTO */}
              <div className="space-y-3 bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                <h4 className="text-slate-900 dark:text-white font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5 mb-1.5">
                  <Laptop className="w-3.5 h-3.5 text-slate-450" />
                  1. Equipamento do Estoque
                </h4>

                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1">Selecionar Ativo Disponível</label>
                  <select
                    value={selectedAssetNum}
                    onChange={(e) => setSelectedAssetNum(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                  >
                    <option value="">Selecione um equipamento em estoque...</option>
                    {availableAssets.map((ast) => (
                      <option key={ast.assetNumber} value={ast.assetNumber}>
                        [{ast.assetNumber}] {ast.name} ({ast.model} - S/N: {ast.serialNumber})
                      </option>
                    ))}
                  </select>
                  {availableAssets.length === 0 && (
                    <div className="flex gap-1.5 items-center text-rose-500 font-bold mt-1 bg-rose-50 dark:bg-rose-955 p-1 px-2 rounded-md text-[10px]">
                      <Info className="w-3 h-3 shrink-0" />
                      Não há equipamentos livres no estoque atualmente. Cadastre ou receba-os primeiro.
                    </div>
                  )}
                </div>

                {/* Confirming Fields */}
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <label className="block text-slate-500 uppercase tracking-wider mb-1">Nome do Equipamento</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Notebook Avell A70"
                      value={equipmentName}
                      onChange={(e) => setEquipmentName(e.target.value)}
                      disabled={!!selectedAssetNum}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white disabled:bg-slate-50 dark:disabled:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 uppercase tracking-wider mb-1">Nº Patrimônio (ID)</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: PAT-123"
                      value={assetNumber}
                      onChange={(e) => setAssetNumber(e.target.value)}
                      disabled={!!selectedAssetNum}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white disabled:bg-slate-50 dark:disabled:bg-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1">Nº de Série</label>
                  <input
                    type="text"
                    placeholder="Ex: SN-92837482"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    disabled={!!selectedAssetNum}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white disabled:bg-slate-50 dark:disabled:bg-slate-900"
                  />
                </div>
              </div>

              {/* SECTION 2: COLABORADOR RESPONSÁVEL */}
              <div className="space-y-3 bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="text-slate-900 dark:text-white font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-450" />
                    2. Colaborador Responsável
                  </h4>

                  {/* Toggle Selector */}
                  <div className="flex bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[9px] font-black tracking-wider uppercase">
                    <button
                      type="button"
                      onClick={() => setEmpSelectionType('existente')}
                      className={`px-2.5 py-1 rounded-md transition ${
                        empSelectionType === 'existente'
                          ? 'bg-anora-navy text-white dark:bg-anora-gold dark:text-slate-950 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
                      }`}
                    >
                      Selecionar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmpSelectionType('novo')}
                      className={`px-2.5 py-1 rounded-md transition ${
                        empSelectionType === 'novo'
                          ? 'bg-anora-navy text-white dark:bg-anora-gold dark:text-slate-950 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-350'
                      }`}
                    >
                      Cadastrar Novo
                    </button>
                  </div>
                </div>

                {empSelectionType === 'existente' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-slate-500 uppercase tracking-wider mb-1">Selecionar Colaborador Ativo</label>
                      <select
                        value={selectedEmpId}
                        onChange={(e) => setSelectedEmpId(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                      >
                        <option value="">Selecione um funcionário cadastrado...</option>
                        {employees
                          .filter((e) => e.status === 'Ativo')
                          .map((emp) => (
                            <option key={emp.id} value={emp.id}>
                              {emp.name} ({emp.role} - {emp.department})
                            </option>
                          ))}
                      </select>
                    </div>

                    {selectedEmpId && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 uppercase tracking-wider mb-1">Setor do Colaborador</label>
                          <select
                            value={collaboratorDept}
                            onChange={(e) => setCollaboratorDept(e.target.value as Sector)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                          >
                            <option value="Infraestrutura">Infraestrutura</option>
                            <option value="Desenvolvimento">Desenvolvimento</option>
                            <option value="Suporte">Suporte</option>
                            <option value="Sistemas">Sistemas</option>
                            <option value="Segurança">Segurança</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-slate-500 uppercase tracking-wider mb-1">Nome Completo</label>
                      <input
                        type="text"
                        placeholder="Ex: João da Silva"
                        value={newEmpName}
                        onChange={(e) => setNewEmpName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 uppercase tracking-wider mb-1">CPF</label>
                        <input
                          type="text"
                          placeholder="Ex: 123.456.789-00"
                          value={newEmpCpf}
                          onChange={(e) => setNewEmpCpf(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 uppercase tracking-wider mb-1">E-mail Corporativo</label>
                        <input
                          type="email"
                          placeholder="Ex: joao@anoraspaces.com"
                          value={newEmpEmail}
                          onChange={(e) => setNewEmpEmail(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 uppercase tracking-wider mb-1">Cargo / Função</label>
                        <input
                          type="text"
                          placeholder="Ex: Engenheiro de Rede"
                          value={newEmpRole}
                          onChange={(e) => setNewEmpRole(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 uppercase tracking-wider mb-1">Setor principal</label>
                        <select
                          value={newEmpDept}
                          onChange={(e) => setNewEmpDept(e.target.value as Sector)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                        >
                          <option value="Infraestrutura">Infraestrutura</option>
                          <option value="Desenvolvimento">Desenvolvimento</option>
                          <option value="Suporte">Suporte</option>
                          <option value="Sistemas">Sistemas</option>
                          <option value="Segurança">Segurança</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 3: ENTREGA METADATA */}
              <div className="space-y-3 bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                <h4 className="text-slate-900 dark:text-white font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-450" />
                  3. Detalhes do Termo
                </h4>

                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1">Data de Entrega</label>
                  <input
                    type="date"
                    required
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1">Observações / Notas do Administrador</label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Equipamento entregue com case protetora e carregador original..."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-white dark:bg-slate-950 dark:text-white text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Confirm Bottom controls */}
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    handleReset();
                    onClose();
                  }}
                  className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl transition font-extrabold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-anora-navy hover:bg-opacity-95 dark:bg-anora-gold dark:text-slate-950 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-200 border-t-transparent animate-spin"></div>
                      Registrando...
                    </>
                  ) : (
                    'Confirmar Entrega'
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
