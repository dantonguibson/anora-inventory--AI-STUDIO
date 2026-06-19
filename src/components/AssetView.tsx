import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Plus,
  QrCode,
  Tag,
  SlidersHorizontal,
  DollarSign,
  User,
  Trash2,
  Edit2,
  Printer,
  UploadCloud,
  X,
  UserCheck,
  Building,
  Eye,
  Camera,
  Layers,
  FileCheck,
  ImageIcon,
} from 'lucide-react';
import { Asset, AssetCategory, AssetStatus, Sector, UserRole } from '../types';
import QrScanner from './QrScanner';

interface AssetViewProps {
  assets: Asset[];
  role: UserRole;
  onAddAsset: (asset: Asset) => Promise<void>;
  onEditAsset: (assetNumber: string, updated: Partial<Asset>) => Promise<void>;
  onDeleteAsset: (assetNumber: string) => Promise<void>;
}

export default function AssetView({
  assets,
  role,
  onAddAsset,
  onEditAsset,
  onDeleteAsset,
}: AssetViewProps) {
  const isReadOnly = role !== 'Administrador de TI';

  // Search & Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Scanner States
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [highlightedAssetNum, setHighlightedAssetNum] = useState<string | null>(null);

  // Print Tag States
  const [printAsset, setPrintAsset] = useState<Asset | null>(null);

  // Add / Edit Modal States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Delete States
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form States
  const [assetNumber, setAssetNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('Notebooks');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [acquisitionDate, setAcquisitionDate] = useState('');
  const [acquisitionValue, setAcquisitionValue] = useState(0);
  const [status, setStatus] = useState<AssetStatus>('Estoque');
  const [employeeId, setEmployeeId] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [sector, setSector] = useState<Sector>('Suporte');
  const [notes, setNotes] = useState('');

  // Storage simulation
  const [invoiceBase64, setInvoiceBase64] = useState<string>('');
  const [imagePayload64, setImagePayload64] = useState<string>('');

  const [invoiceDragActive, setInvoiceDragActive] = useState(false);
  const [imageDragActive, setImageDragActive] = useState(false);

  // File Ref Inputs
  const invoiceInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Filters calculation
  const filtered = assets.filter((ast) => {
    if (!ast) return false;
    const matchesSearch =
      (ast?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (ast?.assetNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (ast?.serialNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (ast?.employeeName || '').toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || ast?.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || ast?.category === categoryFilter;
    const matchesSector = sectorFilter === 'all' || ast?.sector === sectorFilter;

    return matchesSearch && matchesStatus && matchesCategory && matchesSector;
  });

  // Base64 Reader
  const handleFileRead = (file: File, type: 'invoice' | 'image') => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const b64 = e.target?.result as string;
      if (type === 'invoice') setInvoiceBase64(b64);
      if (type === 'image') setImagePayload64(b64);
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = (e: React.DragEvent, type: 'invoice' | 'image') => {
    e.preventDefault();
    if (type === 'invoice') setInvoiceDragActive(true);
    if (type === 'image') setImageDragActive(true);
  };

  const onDragLeave = (e: React.DragEvent, type: 'invoice' | 'image') => {
    e.preventDefault();
    if (type === 'invoice') setInvoiceDragActive(false);
    if (type === 'image') setImageDragActive(false);
  };

  const onDrop = (e: React.DragEvent, type: 'invoice' | 'image') => {
    e.preventDefault();
    if (type === 'invoice') setInvoiceDragActive(false);
    if (type === 'image') setImageDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileRead(e.dataTransfer.files[0], type);
    }
  };

  const triggerOpenAdd = () => {
    // Generate consecutive PAT number
    const nextNum = `PAT-0${assets.length + 101}`;
    setAssetNumber(nextNum);
    setSerialNumber('');
    setName('');
    setCategory('Notebooks');
    setBrand('');
    setModel('');
    setAcquisitionDate(new Date().toISOString().split('T')[0]);
    setAcquisitionValue(0);
    setStatus('Estoque');
    setEmployeeId('');
    setEmployeeName('');
    setSector('Suporte');
    setNotes('');
    setInvoiceBase64('');
    setImagePayload64('');
    setIsAddOpen(true);
  };

  const triggerOpenEdit = (a: Asset) => {
    setEditingAsset(a);
    setAssetNumber(a.assetNumber);
    setSerialNumber(a.serialNumber);
    setName(a.name);
    setCategory(a.category);
    setBrand(a.brand);
    setModel(a.model);
    setAcquisitionDate(a.acquisitionDate || '');
    setAcquisitionValue(a.acquisitionValue || 0);
    setStatus(a.status);
    setEmployeeId(a.employeeId || '');
    setEmployeeName(a.employeeName || '');
    setSector(a.sector);
    setNotes(a.notes || '');
    setInvoiceBase64(a.invoiceUrl || '');
    setImagePayload64(a.imageUrl || '');
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;

    // Basic fields validation
    if (!assetNumber.trim() || !name.trim() || !brand.trim() || !model.trim()) {
      setNotification({ type: 'error', message: 'Preencha todos os campos obrigatórios.' });
      return;
    }

    setIsSaving(true);
    const payload: Asset = {
      assetNumber: assetNumber.trim(),
      serialNumber: serialNumber.trim(),
      name: name.trim(),
      category,
      brand: brand.trim(),
      model: model.trim(),
      acquisitionDate,
      acquisitionValue: Number(acquisitionValue),
      status,
      employeeId: status === 'Em uso' || status === 'Reservado' ? employeeId : '',
      employeeName: status === 'Em uso' || status === 'Reservado' ? employeeName : '',
      sector,
      notes,
      invoiceUrl: invoiceBase64 || undefined,
      imageUrl: imagePayload64 || undefined,
    };

    try {
      if (editingAsset) {
        await onEditAsset(editingAsset.assetNumber, payload);
        setEditingAsset(null);
        setNotification({ type: 'success', message: 'Patrimônio atualizado com sucesso.' });
      } else {
        await onAddAsset(payload);
        setIsAddOpen(false);
        setNotification({ type: 'success', message: 'Patrimônio cadastrado com sucesso.' });
      }
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Ocorreu um erro ao salvar o patrimônio.' });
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

  const handleDelete = (num: string) => {
    if (isReadOnly) return;
    const ast = assets.find((a) => a.assetNumber === num);
    if (ast) {
      setAssetToDelete(ast);
    }
  };

  const handleConfirmDelete = async () => {
    if (!assetToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteAsset(assetToDelete.assetNumber);
      setNotification({ type: 'success', message: 'Ativo patrimonial excluído com sucesso.' });
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Falha ao excluir o ativo patrimonial.' });
    } finally {
      setIsDeleting(false);
      setAssetToDelete(null);
      // Auto-dismiss the toast after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message === 'Ativo patrimonial excluído com sucesso.' || prev.message === 'Falha ao excluir o ativo patrimonial.' ? null : prev);
        });
      }, 4000);
    }
  };

  // QR Code scan result handler
  const handleScanSuccess = (scannedAssetNum: string) => {
    setSearch(scannedAssetNum);
    setHighlightedAssetNum(scannedAssetNum);
    // Remove highlight after 4s
    setTimeout(() => {
      setHighlightedAssetNum(null);
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-anora-pink dark:text-white">
            Módulo de Patrimônio
          </h1>
          <p className="text-xs text-slate-500">
            Inventário de ativos corporativos imobilizados: rastreamento, termos vinculados, etiquetas e auditoria física.
          </p>
        </div>

        <div className="flex gap-2">
          {/* QR Scan Trigger Button */}
          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg transition"
          >
            <Camera className="w-4 h-4" />
            Escanear QR
          </button>

          {!isReadOnly && (
            <button
              onClick={triggerOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white rounded-lg transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Patrimônio
            </button>
          )}
        </div>
      </div>

      {/* Access Scan View Layer overlay */}
      {isScannerOpen && (
        <QrScanner
          assetsList={assets}
          onScanSuccess={handleScanSuccess}
          onClose={() => setIsScannerOpen(false)}
        />
      )}

      {/* Control Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 text-xs font-semibold">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquise por tombamento, modelo, serial, dependente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:text-white"
            />
          </div>

          {/* Filter Toggle Button and Popover */}
          <div className="relative">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2.5 rounded-lg border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                statusFilter !== 'all' || categoryFilter !== 'all' || sectorFilter !== 'all'
                  ? 'bg-anora-navy text-white border-anora-navy dark:bg-anora-gold dark:text-slate-950 dark:border-anora-gold font-extrabold shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
              title="Filtrar dados"
              aria-label="Filtrar dados"
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {(statusFilter !== 'all' || categoryFilter !== 'all' || sectorFilter !== 'all') && (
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
                        Filtros de Patrimônio
                      </span>
                      {(statusFilter !== 'all' || categoryFilter !== 'all' || sectorFilter !== 'all') && (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusFilter('all');
                            setCategoryFilter('all');
                            setSectorFilter('all');
                          }}
                          className="text-[10px] text-rose-500 hover:text-rose-600 underline uppercase tracking-wider font-extrabold cursor-pointer"
                        >
                          Limpar tudo
                        </button>
                      )}
                    </div>

                    {/* Status Filter */}
                    <div className="space-y-1.5">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        Status do Patrimônio
                      </label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white text-xs font-semibold focus:ring-1 focus:ring-anora-gold focus:border-anora-gold transition"
                      >
                        <option value="all">Todos Status</option>
                        <option value="Estoque">Estoque</option>
                        <option value="Em uso">Em uso</option>
                        <option value="Manutenção">Manutenção</option>
                        <option value="Baixado">Baixado</option>
                      </select>
                    </div>

                    {/* Category Filter */}
                    <div className="space-y-1.5">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        Categoria do Item
                      </label>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white text-xs font-semibold focus:ring-1 focus:ring-anora-gold focus:border-anora-gold transition"
                      >
                        <option value="all">Todas Categorias</option>
                        <option value="Hardware">Hardware</option>
                        <option value="Periféricos">Periféricos</option>
                        <option value="Rede">Rede</option>
                        <option value="Telefonia">Telefonia</option>
                        <option value="Equipamentos de Infraestrutura">Equipamentos de Infraestrutura</option>
                        <option value="Licenças de Software">Licenças de Software</option>
                        <option value="Consumíveis de TI">Consumíveis de TI</option>
                        <option value="Segurança da Informação">Segurança da Informação</option>
                        <option value="Notebooks">Notebooks</option>
                        <option value="Monitores">Monitores</option>
                        <option value="Impressoras">Impressoras</option>
                        <option value="Acessórios">Acessórios</option>
                      </select>
                    </div>

                    {/* Sector Filter */}
                    <div className="space-y-1.5 pb-2">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        Setor do Ativo
                      </label>
                      <select
                        value={sectorFilter}
                        onChange={(e) => setSectorFilter(e.target.value)}
                        className="w-full border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-950 dark:text-white text-xs font-semibold focus:ring-1 focus:ring-anora-gold focus:border-anora-gold transition"
                      >
                        <option value="all">Todos Setores</option>
                        <option value="Infraestrutura">Infraestrutura</option>
                        <option value="Desenvolvimento">Desenvolvimento</option>
                        <option value="Suporte">Suporte</option>
                        <option value="Sistemas">Sistemas</option>
                        <option value="Segurança">Segurança</option>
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

      {/* Grid of items */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length > 0 ? (
          filtered.map((ast) => {
            const isScannedHighlight = highlightedAssetNum === ast.assetNumber;
            return (
              <motion.div
                key={ast.assetNumber}
                layout
                className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-300 shadow-xs flex flex-col justify-between overflow-hidden relative ${
                  isScannedHighlight
                    ? 'ring-4 ring-anora-gold border-anora-gold scale-102 bg-amber-50/5'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Physical Photo Top Banner if available */}
                {ast.imageUrl ? (
                  <div className="h-32 w-full overflow-hidden bg-slate-100 dark:bg-slate-950 flex items-center justify-center relative border-b border-slate-200 dark:border-slate-800/50">
                    <img
                      src={ast.imageUrl}
                      alt={ast.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/50 text-[10px] text-white backdrop-blur-md rounded font-mono font-medium">
                      Foto Ativo
                    </div>
                  </div>
                ) : (
                  <div className="h-4 bg-slate-50 dark:bg-slate-950"></div>
                )}

                {/* Body Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Identification Headers */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-anora-gold bg-amber-500/10 px-2 py-0.5 rounded-md">
                          {ast.assetNumber}
                        </span>
                        <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-400 font-bold px-1.5 py-0.5 rounded">
                          S/N: {ast.serialNumber}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          ast.status === 'Estoque'
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400'
                            : ast.status === 'Em uso'
                            ? 'bg-blue-50 dark:bg-blue-950/45 text-blue-700 dark:text-blue-400'
                            : ast.status === 'Manutenção'
                            ? 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400'
                            : 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {ast.status}
                      </span>
                    </div>

                    {/* Main Specs */}
                    <div className="mt-3">
                      <h3 className="font-display font-black text-slate-950 dark:text-white text-base leading-tight">
                        {ast.name}
                      </h3>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider font-extrabold">
                        {ast.brand} • {ast.model}
                      </p>
                    </div>

                    {/* Detail Table */}
                    <div className="space-y-1.5 mt-4 text-xs font-bold text-slate-650 dark:text-slate-350">
                      <div className="flex justify-between border-b border-dashed border-slate-205 border-slate-200 dark:border-slate-800 pb-1">
                        <span className="flex items-center gap-1 font-bold">
                          <Building className="w-3.5 h-3.5 text-slate-500 shrink-0" /> Setor:
                        </span>
                        <span className="text-slate-900 dark:text-white font-extrabold">{ast.sector}</span>
                      </div>
                      {ast.employeeName ? (
                        <div className="flex justify-between border-b border-dashed border-slate-202 border-slate-200 dark:border-slate-800 pb-1">
                          <span className="flex items-center gap-1 text-slate-705 dark:text-slate-300 font-extrabold">
                            <UserCheck className="w-3.5 h-3.5 text-slate-550 shrink-0" /> Atribuído:
                          </span>
                          <span className="text-slate-900 dark:text-white truncate max-w-[120px] font-black">
                            {ast.employeeName}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-between border-b border-dashed border-slate-200 dark:border-slate-800 pb-1">
                          <span className="flex items-center gap-1 font-bold">
                            <User className="w-3.5 h-3.5 text-slate-505 shrink-0" /> Responsável:
                          </span>
                          <span className="text-slate-500 dark:text-slate-505 italic font-mono font-bold">- Sem Alocação -</span>
                        </div>
                      )}
                      <div className="flex justify-between border-b border-dashed border-slate-200 dark:border-slate-800 pb-1">
                        <span className="flex items-center gap-1 font-bold">
                          <DollarSign className="w-3.5 h-3.5 text-slate-505 shrink-0" /> Aquisição:
                        </span>
                        <span className="text-slate-900 dark:text-white font-extrabold">
                          R$ {ast.acquisitionValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Attachment indicator & Action tools */}
                  <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      {ast.invoiceUrl ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-extrabold select-none">
                          <FileCheck className="w-3 h-3" /> Nota Fiscal OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-550 font-bold dark:text-slate-400">
                          Sem Nota PDF
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Thermal tag print simulation trigger */}
                      <button
                        onClick={() => setPrintAsset(ast)}
                        title="Imprimir Etiqueta Patrimonial"
                        className="p-1.5 text-slate-505 hover:text-anora-gold hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition"
                      >
                        <Printer className="w-4 h-4" />
                      </button>

                      {!isReadOnly && (
                        <>
                          <button
                            onClick={() => triggerOpenEdit(ast)}
                            title="Editar Patrimônio"
                            className="p-1.5 text-slate-505 hover:text-anora-gold hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(ast.assetNumber)}
                            title="Remover Ativo"
                            className="p-1.5 text-slate-505 hover:text-rose-650 hover:bg-rose-50 dark:hover:bg-rose-950/25 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-550 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <Layers className="w-12 h-12 stroke-1 text-slate-350 mx-auto mb-3" />
            <span className="text-sm font-bold">Nenhum equipamento patrimonial encontrado.</span>
          </div>
        )}
      </div>

      {/* 1. Thermal Printing Label Generator Preview Modal */}
      {printAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden p-6 border border-slate-100 flex flex-col items-center">
            <div className="w-full flex justify-between items-center pb-4 border-b">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Visualização de Etiqueta</span>
              <button
                onClick={() => setPrintAsset(null)}
                className="p-1 rounded-sm text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated exact tag design */}
            <div
              id="thermal-label"
              className="my-8 p-4 border-2 border-black w-64 bg-white text-black font-mono flex flex-col items-center justify-center text-center select-none shadow-sm"
            >
              <div className="font-bold text-xs uppercase tracking-[0.15em] border-b pb-1 w-full border-black">
                ANORA SPACES INC
              </div>

              {/* Pseudo QR code block */}
              <div className="my-3 p-1.5 border border-black bg-white inline-block">
                <svg className="w-24 h-24" viewBox="0 0 100 100" fill="currentColor">
                  {/* Dynamic generative black and white grid representing actual data */}
                  <rect x="0" y="0" width="10" height="10" />
                  <rect x="25" y="0" width="10" height="10" />
                  <rect x="80" y="0" width="20" height="20" />
                  <rect x="0" y="25" width="15" height="15" />
                  <rect x="40" y="30" width="20" height="10" />
                  <rect x="70" y="25" width="10" height="15" />
                  <rect x="0" y="80" width="20" height="20" />
                  <rect x="35" y="80" width="25" height="10" />
                  <rect x="80" y="80" width="20" height="20" />
                  <rect x="50" y="50" width="10" height="10" />
                  <rect x="15" y="60" width="10" height="10" />
                  {/* Text PAT embedding */}
                  <text x="50" y="55" fontSize="8" fill="white" textAnchor="middle" fontWeight="bold">PAT</text>
                </svg>
              </div>

              <div className="font-sans font-extrabold text-base tracking-wider text-black">
                {printAsset.assetNumber}
              </div>
              <div className="text-[10px] text-slate-800 leading-tight truncate max-w-full font-bold">
                {printAsset.name}
              </div>
              <div className="text-[8px] text-slate-500 font-mono mt-0.5 select-all">
                S/N: {printAsset.serialNumber}
              </div>
              <div className="text-[8px] bg-slate-100 text-slate-800 font-sans px-2 py-0.5 rounded-full mt-1.5 font-semibold">
                SETOR: {printAsset.sector}
              </div>
            </div>

            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => setPrintAsset(null)}
                className="flex-1 py-2 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg transition"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 text-xs font-semibold bg-black text-white hover:bg-opacity-90 rounded-lg transition flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Imprimir Etiqueta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Add / Edit Asset Modal */}
      {(isAddOpen || editingAsset) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden mt-8 mb-8 border border-slate-100 dark:border-slate-800">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-display font-bold text-slate-900 dark:text-white">
                {editingAsset ? 'Editar Cadastro Patrimonial' : 'Cadastrar Equipamento Ativo'}
              </h3>
              <button
                onClick={() => {
                  setEditingAsset(null);
                  setIsAddOpen(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="p-6 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Número de Tombamento (Patrimônio)</label>
                  <input
                    type="text"
                    required
                    value={assetNumber}
                    onChange={(e) => setAssetNumber(e.target.value)}
                    disabled={!!editingAsset} // Immutable key
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white disabled:bg-slate-55 disabled:bg-slate-100 dark:disabled:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Número de Série (S/N)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: C02F23DFMD6M"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Nome do Equipamento</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: MacBook Pro M2 Max"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AssetCategory)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Hardware">Hardware</option>
                    <option value="Periféricos">Periféricos</option>
                    <option value="Rede">Rede</option>
                    <option value="Telefonia">Telefonia</option>
                    <option value="Equipamentos de Infraestrutura">Equipamentos de Infraestrutura</option>
                    <option value="Licenças de Software">Licenças de Software</option>
                    <option value="Consumíveis de TI">Consumíveis de TI</option>
                    <option value="Segurança da Informação">Segurança da Informação</option>
                    <option value="Notebooks">Notebooks</option>
                    <option value="Monitores">Monitores</option>
                    <option value="Impressoras">Impressoras</option>
                    <option value="Acessórios">Acessórios</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Marca</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Apple"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Modelo</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Macbook Pro 16 polegadas"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Data Aquisição</label>
                  <input
                    type="date"
                    required
                    value={acquisitionDate}
                    onChange={(e) => setAcquisitionDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Valor (R$)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Ex: 8500"
                    value={acquisitionValue}
                    onChange={(e) => setAcquisitionValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Status Corrente</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AssetStatus)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Estoque">Estoque</option>
                    <option value="Em uso">Em uso</option>
                    <option value="Manutenção">Manutenção</option>
                    <option value="Baixado">Baixado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Setor de Alocação</label>
                  <select
                    value={sector}
                    onChange={(e) => setSector(e.target.value as Sector)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Infraestrutura">Infraestrutura</option>
                    <option value="Desenvolvimento">Desenvolvimento</option>
                    <option value="Suporte">Suporte</option>
                    <option value="Sistemas">Sistemas</option>
                    <option value="Segurança">Segurança</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Nome Dependente (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Se allocated: Nome Colaborador"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    disabled={status !== 'Em uso'}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white disabled:bg-slate-50 dark:disabled:bg-slate-900"
                  />
                </div>
              </div>

              {/* Extras: Drag & Drop Files Upload Simulation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Invoice PDF file */}
                <div>
                  <span className="block text-slate-500 uppercase tracking-wider mb-1.5">Faturamento / Nota Fiscal</span>
                  <div
                    onDragOver={(e) => onDragOver(e, 'invoice')}
                    onDragLeave={(e) => onDragLeave(e, 'invoice')}
                    onDrop={(e) => onDrop(e, 'invoice')}
                    onClick={() => invoiceInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                      invoiceDragActive
                        ? 'border-anora-gold bg-anora-gold/5'
                        : invoiceBase64
                        ? 'border-emerald-300 bg-emerald-500/5'
                        : 'border-slate-200 dark:border-slate-800 hover:border-anora-gold'
                    }`}
                  >
                    <input
                      type="file"
                      ref={invoiceInputRef}
                      className="hidden"
                      accept=".pdf,image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileRead(e.target.files[0], 'invoice');
                        }
                      }}
                    />
                    {invoiceBase64 ? (
                      <div className="flex flex-col items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <FileCheck className="w-8 h-8" />
                        <span className="text-[10px] font-bold">Nota Fiscal vinculada!</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInvoiceBase64('');
                          }}
                          className="text-[9px] text-rose-500 underline font-medium"
                        >
                          Remover Nota
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-400">
                        <UploadCloud className="w-8 h-8" />
                        <span className="text-[10px] font-medium leading-relaxed">
                          Arraste o arquivo da Nota Fiscal aqui ou clique para selecionar
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Photo of equipment */}
                <div>
                  <span className="block text-slate-500 uppercase tracking-wider mb-1.5">Foto do Equipamento</span>
                  <div
                    onDragOver={(e) => onDragOver(e, 'image')}
                    onDragLeave={(e) => onDragLeave(e, 'image')}
                    onDrop={(e) => onDrop(e, 'image')}
                    onClick={() => imageInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                      imageDragActive
                        ? 'border-anora-gold bg-anora-gold/5'
                        : imagePayload64
                        ? 'border-emerald-300 bg-emerald-500/5'
                        : 'border-slate-200 dark:border-slate-800 hover:border-anora-gold'
                    }`}
                  >
                    <input
                      type="file"
                      ref={imageInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileRead(e.target.files[0], 'image');
                        }
                      }}
                    />
                    {imagePayload64 ? (
                      <div className="flex flex-col items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <ImageIcon className="w-8 h-8" />
                        <span className="text-[10px] font-bold">Foto anexada!</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setImagePayload64('');
                          }}
                          className="text-[9px] text-rose-500 underline font-medium"
                        >
                          Remover Imagem
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-400">
                        <UploadCloud className="w-8 h-8" />
                        <span className="text-[10px] font-medium leading-relaxed">
                          Arraste a foto do dispositivo aqui ou clique para selecionar
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Anotações da Vida Útil</label>
                <textarea
                  placeholder="Informe observações de danos, histórico técnico anterior ou garantia estendida..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white h-20 resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAsset(null);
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
                    'Salvar Patrimônio'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Safe Centralized Delete Confirmation Modal */}
      <AnimatePresence>
        {assetToDelete && (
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
                  O ativo patrimonial <span className="font-bold text-slate-800 dark:text-slate-200">{assetToDelete.name}</span> (Tombamento: {assetToDelete.assetNumber}) será permanentemente removido. Essa ação não pode ser desfeita.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setAssetToDelete(null)}
                  className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 transition duration-150 disabled:opacity-50"
                  id="btn_cancel_del_asset"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition duration-150 shadow-md disabled:bg-rose-800 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  id="btn_confirm_del_asset"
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
            id="toast_notification_asset"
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
