import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileCheck,
  Plus,
  Printer,
  X,
  User,
  Laptop,
  ClipboardList,
  CheckCircle,
  Eye,
  Settings,
  AlertTriangle,
  PenTool,
  Trash2,
  Calendar,
  Upload,
  Download,
} from 'lucide-react';
import { Delivery, Employee, Asset, UserRole } from '../types';

interface DeliveryViewProps {
  deliveries: Delivery[];
  employees: Employee[];
  assets: Asset[];
  role: UserRole;
  currentUserEmail: string;
  onEmitDelivery: (delivery: Omit<Delivery, 'id'>) => Promise<void>;
  onDeleteDelivery: (id: string) => Promise<void>;
}

export default function DeliveryView({
  deliveries,
  employees,
  assets,
  role,
  currentUserEmail,
  onEmitDelivery,
  onDeleteDelivery,
}: DeliveryViewProps) {
  const isReadOnly = role !== 'Administrador de TI';

  // State
  const [activeTab, setActiveTab] = useState<'list' | 'emit'>('list');
  const [search, setSearch] = useState('');
  const [viewingTerm, setViewingTerm] = useState<Delivery | null>(null);

  // Delete States
  const [deliveryToDelete, setDeliveryToDelete] = useState<Delivery | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form emission states
  const [handoverType, setHandoverType] = useState<'digital' | 'uploaded'>('digital');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; base64: string } | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [selectedAssetNum, setSelectedAssetNum] = useState('');
  const [notes, setNotes] = useState('');

  // Signature drawing pad states & refs
  const canvasEmpRef = useRef<HTMLCanvasElement>(null);
  const canvasTiRef = useRef<HTMLCanvasElement>(null);

  const [empSigned, setEmpSigned] = useState(false);
  const [tiSigned, setTiSigned] = useState(false);

  // Filter lists
  const filteredDeliveries = deliveries.filter(
    (del) => {
      if (!del) return false;
      return (
        (del?.employeeName || '').toLowerCase().includes(search.toLowerCase()) ||
        (del?.assetNumber || '').toLowerCase().includes(search.toLowerCase()) ||
        (del?.equipmentName || '').toLowerCase().includes(search.toLowerCase())
      );
    }
  );

  // Get assets currently in stock to assign (available for handover)
  const availableAssets = assets.filter((a) => a.status === 'Estoque');

  // Interactive signature boards init
  const setupCanvas = (canvas: HTMLCanvasElement | null, onSignChange: (signed: boolean) => void) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#0e1e38';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    let drawing = false;

    const startDraw = (e: MouseEvent | TouchEvent) => {
      drawing = true;
      ctx.beginPath();
      const pos = getMousePos(canvas, e);
      ctx.moveTo(pos.x, pos.y);
    };

    const draw = (e: MouseEvent | TouchEvent) => {
      if (!drawing) return;
      e.preventDefault();
      const pos = getMousePos(canvas, e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      onSignChange(true);
    };

    const endDraw = () => {
      drawing = false;
    };

    const getMousePos = (c: HTMLCanvasElement, evt: MouseEvent | TouchEvent) => {
      const rect = c.getBoundingClientRect();
      const clientX = 'touches' in evt ? evt.touches[0].clientX : evt.clientX;
      const clientY = 'touches' in evt ? evt.touches[0].clientY : evt.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', endDraw);

    canvas.addEventListener('touchstart', startDraw);
    canvas.addEventListener('touchmove', draw);
    canvas.addEventListener('touchend', endDraw);
  };

  const clearCanvas = (canvasRef: React.RefObject<HTMLCanvasElement | null>, onSignChange: (signed: boolean) => void) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onSignChange(false);
    }
  };

  // Trigger signature pad binding upon switching to "emit term" form
  useEffect(() => {
    if (activeTab === 'emit') {
      // Small timeout to let elements mount
      const t = setTimeout(() => {
        setupCanvas(canvasEmpRef.current, setEmpSigned);
        setupCanvas(canvasTiRef.current, setTiSigned);
      }, 300);
      return () => clearTimeout(t);
    }
  }, [activeTab]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Arquivo muito grande! O limite é de 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedFile({
          name: file.name,
          base64: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleEmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    const empObj = employees.find((x) => x.id === selectedEmpId);
    const assetObj = assets.find((a) => a.assetNumber === selectedAssetNum);

    if (!empObj || !assetObj) {
      alert('Selecione primeiro um colaborador e um patrimônio válido!');
      return;
    }

    if (handoverType === 'uploaded' && !uploadedFile) {
      alert('Faça o upload do termo pronto antes de continuar!');
      return;
    }

    // Capture Canvas Drawings as base64 URLs
    const empSigUrl = handoverType === 'digital' && empSigned ? canvasEmpRef.current?.toDataURL() : undefined;
    const tiSigUrl = handoverType === 'digital' && tiSigned ? canvasTiRef.current?.toDataURL() : undefined;

    const documentText = handoverType === 'uploaded'
      ? `Este termo de responsabilidade foi assinado manualmente, digitalizado e carregado no sistema pelo arquivo: ${uploadedFile?.name}.`
      : `Declaro que recebi os equipamentos descritos acima e me responsabilizo por sua correta utilização e conservação durante o período em que estiverem sob minha responsabilidade.`;

    const payload: Omit<Delivery, 'id'> = {
      employeeId: empObj.id,
      employeeName: empObj.name,
      employeeRole: empObj.role,
      employeeDepartment: empObj.department,
      equipmentName: assetObj.name,
      assetNumber: assetObj.assetNumber,
      serialNumber: assetObj.serialNumber,
      deliveryDate: new Date().toISOString(),
      responsibleUser: currentUserEmail || 'Administrador TI',
      observations: notes,
      text: documentText,
      collaboratorSignature: empSigUrl,
      tiSignature: tiSigUrl,
      status: handoverType === 'uploaded' || (empSigned && tiSigned) ? 'Emitido' : 'Pendente',
      uploadedFileBase64: uploadedFile?.base64,
      uploadedFileName: uploadedFile?.name,
      handoverType,
    };

    try {
      await onEmitDelivery(payload);
      setActiveTab('list');
      // Reset variables
      setSelectedEmpId('');
      setSelectedAssetNum('');
      setNotes('');
      setEmpSigned(false);
      setTiSigned(false);
      setUploadedFile(null);
      setHandoverType('digital');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = (id: string) => {
    if (isReadOnly) return;
    const term = deliveries.find((d) => d.id === id);
    if (term) {
      setDeliveryToDelete(term);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deliveryToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteDelivery(deliveryToDelete.id);
      setNotification({ type: 'success', message: 'Termo de responsabilidade excluído com sucesso.' });
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Falha ao excluir o termo de responsabilidade.' });
    } finally {
      setIsDeleting(false);
      setDeliveryToDelete(null);
      // Auto-dismiss the toast after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message === 'Termo de responsabilidade excluído com sucesso.' || prev.message === 'Falha ao excluir o termo de responsabilidade.' ? null : prev);
        });
      }, 4000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-anora-pink dark:text-white">
            Termos de Entrega (Handovers)
          </h1>
          <p className="text-xs text-slate-500">
            Criação de termos de responsabilidade individuais de equipamentos para colaboradores com coleta de assinatura eletrônica.
          </p>
        </div>

        {/* Tab Controls to toggle state */}
        <div className="flex border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white text-xs shrink-0 select-none">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 font-semibold transition ${
              activeTab === 'list'
                ? 'bg-anora-navy text-white dark:bg-anora-gold dark:text-slate-950 font-extrabold'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            Listagem de Termos
          </button>
          {!isReadOnly && (
            <button
              onClick={() => setActiveTab('emit')}
              className={`px-4 py-2 font-semibold transition flex items-center gap-1 ${
                activeTab === 'emit'
                  ? 'bg-anora-navy text-white dark:bg-anora-gold dark:text-slate-950 font-extrabold'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Emitir Novo Termo
            </button>
          )}
        </div>
      </div>

      {activeTab === 'list' ? (
        <div className="space-y-4">
          {/* List Search bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
            <input
              type="text"
              placeholder="Pesquise termos por colaborador, patrimônio, modelo ou série..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:text-white font-semibold"
            />
          </div>

          {/* List display */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDeliveries.length > 0 ? (
              filteredDeliveries.map((term) => (
                <div
                  key={term.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-mono text-[10px] font-black text-slate-550 dark:text-slate-400 uppercase tracking-widest">
                        TERMO: #{term.id.slice(-6).toUpperCase()}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          term.status === 'Emitido'
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {term.status}
                      </span>
                    </div>

                    <h3 className="font-display font-black text-slate-950 dark:text-white text-base mt-2.5">
                      {term.employeeName}
                    </h3>
                    <p className="text-[10px] text-slate-600 dark:text-slate-400 uppercase tracking-wider font-extrabold">
                      {term.employeeRole} • {term.employeeDepartment}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {term.handoverType === 'uploaded' ? '📁 Termo Pronto' : '✍️ Termo Digital'}
                      </span>
                    </div>

                    <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 space-y-1">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-200 truncate">
                        {term.equipmentName}
                      </p>
                      <p className="text-[10px] text-slate-550 dark:text-slate-400 font-mono font-semibold">
                        Patrimônio: <span className="text-anora-gold font-bold">{term.assetNumber}</span>
                      </p>
                      <p className="text-[10px] text-slate-550 dark:text-slate-400 font-mono font-semibold">
                        S/C: {term.serialNumber}
                      </p>
                    </div>

                    <p className="text-[10px] text-slate-550 dark:text-slate-400 mt-3 flex items-center gap-1 font-bold">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Entregue em: {new Date(term.deliveryDate).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                    <span className="text-[10px] text-slate-550 dark:text-slate-450 font-bold">
                      Emitido por: {term.responsibleUser.split('@')[0]}
                    </span>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setViewingTerm(term)}
                        title="Visualizar Documento Termo"
                        className="p-1 px-2 hover:bg-slate-105 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-350 bg-slate-100 rounded transition font-black tracking-wider text-[10px] uppercase flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Visualizar
                      </button>
                      {!isReadOnly && (
                        <button
                          onClick={() => handleDelete(term.id)}
                          title="Excluir Termo"
                          className="p-1 text-slate-500 hover:text-rose-600 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-slate-550 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <ClipboardList className="w-12 h-12 stroke-1 text-slate-350 mx-auto mb-3" />
                <span className="text-sm font-bold">Nenhum termo de entrega encontrado.</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Emit Form */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs max-w-3xl mx-auto"
        >
          <h2 className="text-base font-display font-bold text-[#0e1e38] dark:text-white mb-4">
            Gerador Automático de Termo de Responsabilidade
          </h2>

          <form onSubmit={handleEmit} className="space-y-6 text-xs font-semibold select-none">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">1. Selecionar Colaborador Beneficiário</label>
                <select
                  required
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Selecione o colaborador...</option>
                  {employees
                    .filter((e) => e.status === 'Ativo')
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">
                  2. Atribuir Equipamento (Apenas Disponíveis em Estoque)
                </label>
                <select
                  required
                  value={selectedAssetNum}
                  onChange={(e) => setSelectedAssetNum(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Selecione o patrimônio...</option>
                  {availableAssets.map((ast) => (
                    <option key={ast.assetNumber} value={ast.assetNumber}>
                      [{ast.assetNumber}] {ast.name} (S/N: {ast.serialNumber})
                    </option>
                  ))}
                </select>
                {availableAssets.length === 0 && (
                  <p className="text-[10px] text-rose-500 font-bold mt-1">Alerta: Nenhum patrimônio de TI/Atendimento livre no estoque!</p>
                )}
              </div>
            </div>

            {/* Forma de Emissão Selection */}
            <div>
              <label className="block text-slate-500 uppercase tracking-wider mb-2">3. Forma de Emissão do Termo</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => setHandoverType('digital')}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border ${
                    handoverType === 'digital'
                      ? 'bg-anora-navy text-white border-anora-navy dark:bg-anora-gold dark:text-slate-950 dark:border-anora-gold font-extrabold shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <PenTool className="w-4 h-4" />
                  Gerador Automático (Assinatura Digital)
                </button>
                <button
                  type="button"
                  onClick={() => setHandoverType('uploaded')}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border ${
                    handoverType === 'uploaded'
                      ? 'bg-anora-navy text-white border-anora-navy dark:bg-anora-gold dark:text-slate-950 dark:border-anora-gold font-extrabold shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  Upload de Termo Pronto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-500 uppercase tracking-wider mb-1.5">4. Observações Complementares do Handover</label>
              <textarea
                placeholder="Ex redigido: Equipamento fornecido com carregador USB-C original 96W, adaptador HDMI e case protetor cinza."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white h-20 resize-none"
              />
            </div>

            {handoverType === 'digital' ? (
              <>
                {/* Electronic signatures board dual canvases */}
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 bg-slate-50 dark:bg-slate-950 space-y-4">
                  <span className="block text-slate-500 uppercase tracking-wider font-bold">5. Coleta de Assinatura Eletrônica (Desenhar no Quadro)</span>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Beneficiary canvas */}
                    <div className="flex flex-col items-center">
                      <span className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-bold">Assinatura do Colaborador</span>
                      <div className="relative border-2 border-slate-200 dark:border-slate-800 rounded-lg bg-white overflow-hidden shadow-inner">
                        <canvas
                          ref={canvasEmpRef}
                          width={280}
                          height={120}
                          className="cursor-crosshair block"
                        />
                        <button
                          type="button"
                          onClick={() => clearCanvas(canvasEmpRef, setEmpSigned)}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-100 text-[9px] hover:bg-slate-200 text-slate-600 font-bold uppercase"
                        >
                          Limpar
                        </button>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-1 italic">Mouse ou Touchpad</span>
                    </div>

                    {/* Agent canvas */}
                    <div className="flex flex-col items-center">
                      <span className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-bold">Assinatura de Entrega (TI / Admin)</span>
                      <div className="relative border-2 border-slate-200 dark:border-slate-800 rounded-lg bg-white overflow-hidden shadow-inner">
                        <canvas
                          ref={canvasTiRef}
                          width={280}
                          height={120}
                          className="cursor-crosshair block"
                        />
                        <button
                          type="button"
                          onClick={() => clearCanvas(canvasTiRef, setTiSigned)}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-100 text-[9px] hover:bg-slate-200 text-slate-600 font-bold uppercase"
                        >
                          Limpar
                        </button>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-1 italic">Mouse ou Touchpad</span>
                    </div>
                  </div>
                </div>

                {/* Standard clause warning box */}
                <div className="p-4 bg-amber-500/5 border border-amber-200/50 rounded-xl">
                  <span className="text-[10px] block text-amber-600 font-bold uppercase tracking-wider mb-1">Cláusula de Responsabilidade Civil</span>
                  <p className="text-[11px] leading-relaxed text-slate-505 dark:text-slate-400 italic">
                    &ldquo;Declaro que recebi os equipamentos descritos acima e me responsabilizo por sua correta utilização e conservação durante o período em que estiverem sob minha responsabilidade.&rdquo;
                  </p>
                </div>
              </>
            ) : (
              /* Custom file upload interface */
              <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-5 bg-slate-50 dark:bg-slate-950 space-y-4">
                <span className="block text-slate-500 uppercase tracking-wider font-bold">5. Anexar Arquivo de Termo Pronto</span>
                
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-center space-y-3 cursor-pointer hover:border-anora-gold transition relative">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <Upload className="w-10 h-10 text-slate-400 dark:text-slate-600 animate-pulse" />
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">Arraste ou clique para selecionar o Termo Assinado</p>
                    <p className="text-[10px] text-slate-500 mt-1">Formatos aceitos: Imagens (PNG, JPG) ou PDF de até 5MB</p>
                  </div>
                </div>

                {uploadedFile && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 rounded-lg flex items-center justify-between gap-2 text-[11px] text-emerald-800 dark:text-emerald-350 font-bold">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">Termo Carregado: {uploadedFile.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="text-xs text-rose-500 hover:underline px-2"
                    >
                      Remover
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                Voltar à Lista
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-lg bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white font-semibold shadow-md"
              >
                Emitir Documento & Alocar Ativo
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* 3. Responsibility Term Document detailed viewing overlay (A4 Print layout representation) */}
      {viewingTerm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col justify-between my-8 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 p-8 relative">
            
            {/* Action Bar inside document overlay */}
            <div className="absolute top-4 right-4 flex gap-1.5 no-print">
              <button
                onClick={() => window.print()}
                className="p-1 px-2.5 bg-black dark:bg-slate-800 text-white hover:bg-opacity-80 rounded-lg text-[10px] uppercase font-bold tracking-wider flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Imprimir / PDF
              </button>
              <button
                onClick={() => setViewingTerm(null)}
                className="p-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Legal A4 Document representation standard print style */}
            <div id="print-area-term" className="space-y-6 pt-6 print:pt-0 font-serif">
              <div className="text-center pb-4 border-b-2 border-black dark:border-slate-700">
                <h2 className="text-xl font-sans font-black uppercase tracking-wider text-black dark:text-white">
                  Anora Spaces Inc
                </h2>
                <p className="text-[10px] font-sans text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">
                  Termo de Responsabilidade e Outorga de Equipamentos
                </p>
                <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500 mt-2">
                  Documento Ref: #{viewingTerm.id.toUpperCase()}
                </p>
              </div>

              {/* Beneficiary list */}
              <div className="space-y-2 border-b dark:border-slate-800 pb-4 text-xs font-sans">
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">1. Dados do Colaborador Beneficiário</span>
                <div className="grid grid-cols-2 gap-2 text-black dark:text-slate-200 font-semibold">
                  <p>Nome Completo: <span className="font-bold">{viewingTerm.employeeName}</span></p>
                  <p>Cargo: <span>{viewingTerm.employeeRole}</span></p>
                  <p>Departamento: <span>{viewingTerm.employeeDepartment}</span></p>
                  <p>CPF / ID: <span className="font-mono">{viewingTerm.employeeId}</span></p>
                </div>
              </div>

              {/* Equip List */}
              <div className="space-y-2 border-b dark:border-slate-800 pb-4 text-xs font-sans">
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">2. Descrição dos Equipamentos Entregues</span>
                <div className="grid grid-cols-2 gap-2 text-black dark:text-slate-200 font-semibold">
                  <p className="col-span-2">Equipamento: <span className="font-bold">{viewingTerm.equipmentName}</span></p>
                  <p>Nº de Tombamento (Patrimônio): <span className="font-mono text-anora-gold font-bold">{viewingTerm.assetNumber}</span></p>
                  <p>Série (S/N): <span className="font-mono">{viewingTerm.serialNumber}</span></p>
                  {viewingTerm.observations && (
                    <p className="col-span-2 text-slate-600 dark:text-slate-350 font-sans text-[11px] italic mt-1 bg-slate-50 dark:bg-slate-950/40 p-2 rounded">
                      Notas de Entrega: &ldquo;{viewingTerm.observations}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              {/* Conditional based on handoverType (digital vs uploaded) */}
              {viewingTerm.handoverType === 'uploaded' ? (
                <div className="space-y-4 font-sans text-xs pt-4 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider block">3. Documento Assinado (Anexo Digitalizado)</span>
                  <div className="p-5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-center flex flex-col items-center justify-center space-y-3 no-print">
                    <FileCheck className="w-10 h-10 text-anora-pink shrink-0" />
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Este termo de entrega foi importado via arquivo pronto assinado.</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Nome do arquivo: {viewingTerm.uploadedFileName || 'termo_assinado.pdf'}</p>
                    </div>
                    {viewingTerm.uploadedFileBase64 && (
                      <a
                         href={viewingTerm.uploadedFileBase64}
                         download={viewingTerm.uploadedFileName || 'termo_entrega.pdf'}
                         className="px-5 py-2.5 bg-black dark:bg-slate-800 hover:bg-opacity-80 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition"
                      >
                        <Download className="w-4 h-4" /> Baixar Termo Anexo
                      </a>
                    )}
                  </div>
                  
                  {viewingTerm.uploadedFileBase64?.startsWith('data:image/') && (
                    <div className="mt-4 print:mt-12 text-center">
                      <span className="text-[9px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-2 text-left">Pré-visualização do Documento Anexo:</span>
                      <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-2 bg-slate-50 dark:bg-slate-950/40 inline-block max-w-full">
                        <img
                          src={viewingTerm.uploadedFileBase64}
                          alt="Termo Digitalizado"
                          className="max-h-[350px] mx-auto rounded object-contain border dark:border-slate-700"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Legal Text Clause standard */}
                  <div className="space-y-3 font-sans leading-relaxed text-xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider block">3. Declaração do Compromisso e Guarda do Bem</span>
                    <p className="text-black dark:text-slate-100 text-justify leading-relaxed">
                      Declaro que recebi os equipamentos descritos acima e me responsabilizo por sua correta utilização e conservação durante o período em que estiverem sob minha responsabilidade, comprometendo-me a zelar pela integridade física do bem e devolvê-lo nas mesmas condições à área de Tecnologia da Informação sob rescisão ou requisição de auditoria.
                    </p>
                  </div>

                  {/* Date & Signatures */}
                  <div className="pt-8 text-xs font-sans">
                    <p className="text-right text-slate-600 dark:text-slate-350 mb-12">
                      São Paulo, {new Date(viewingTerm.deliveryDate).toLocaleDateString('pt-BR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}.
                    </p>

                    <div className="grid grid-cols-2 gap-12 text-center pt-4">
                      {/* Employee canvas output */}
                      <div className="flex flex-col items-center">
                        <div className="border-b border-black dark:border-slate-700 w-48 h-12 flex justify-center items-center overflow-hidden">
                          {viewingTerm.collaboratorSignature ? (
                            <img src={viewingTerm.collaboratorSignature} alt="Assinatura colaborador" className="max-h-12 max-w-44 object-contain dark:invert" />
                          ) : (
                            <span className="text-[9px] text-slate-400 italic">Pendente de assinatura</span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-350 mt-2">{viewingTerm.employeeName}</span>
                        <span className="text-[8px] text-slate-400">CPF: {viewingTerm.employeeId}</span>
                      </div>

                      {/* TI canvas output */}
                      <div className="flex flex-col items-center">
                        <div className="border-b border-black dark:border-slate-700 w-48 h-12 flex justify-center items-center overflow-hidden">
                          {viewingTerm.tiSignature ? (
                            <img src={viewingTerm.tiSignature} alt="Assinatura TI" className="max-h-12 max-w-44 object-contain dark:invert" />
                          ) : (
                            <span className="text-[9px] text-slate-400 italic">Pendente de assinatura</span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-350 mt-2">Tecnologia da Informação</span>
                        <span className="text-[8px] text-slate-400">Responsável: {viewingTerm.responsibleUser.split('@')[0]}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Safe Centralized Delete Confirmation Modal */}
      <AnimatePresence>
        {deliveryToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center space-y-5 shadow-rose-500/5"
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
                  O termo de responsabilidade de <span className="font-bold text-slate-800 dark:text-slate-200">{deliveryToDelete.employeeName}</span> para o ativo <span className="font-semibold text-anora-gold">{deliveryToDelete.assetNumber} ({deliveryToDelete.equipmentName})</span> será permanentemente removido, retornando o ativo ao estoque.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeliveryToDelete(null)}
                  className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 transition duration-150 disabled:opacity-50"
                  id="btn_cancel_del_delivery"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition duration-150 shadow-md disabled:bg-rose-800 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  id="btn_confirm_del_delivery"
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
            id="toast_notification_delivery"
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
