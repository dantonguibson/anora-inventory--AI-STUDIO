import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Plus,
  ArrowDownCircle,
  ArrowUpCircle,
  SlidersHorizontal,
  FolderMinus,
  AlertTriangle,
  History,
  Trash2,
  Edit2,
  Calendar,
  X,
  Boxes,
  Download,
} from 'lucide-react';
import { Product, Sector, UserRole } from '../types';

interface StockViewProps {
  products: Product[];
  role: UserRole;
  onAddProduct: (prod: Omit<Product, 'id'>) => Promise<void>;
  onEditProduct: (id: string, updated: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onRegisterMovement: (productId: string, type: 'entrada' | 'saída' | 'ajuste', qty: number, notes: string) => Promise<void>;
}

export default function StockView({
  products,
  role,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onRegisterMovement,
}: StockViewProps) {
  const isReadOnly = role !== 'Administrador de TI';

  // State
  const [search, setSearch] = useState('');
  const [filterSector, setFilterSector] = useState<string>('all');
  const [filterBelowMin, setFilterBelowMin] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Modal States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [movementProduct, setMovementProduct] = useState<{ product: Product; type: 'entrada' | 'saída' | 'ajuste' } | null>(null);

  // Custom Delete and Notification States
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form Fields for Add/Edit
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [sector, setSector] = useState<Sector>('Suporte');
  const [quantity, setQuantity] = useState(0);
  const [minStock, setMinStock] = useState(0);
  const [supplier, setSupplier] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  // Form Field for Movement
  const [mQty, setMQty] = useState(1);
  const [mNotes, setMNotes] = useState('');

  // Filtering
  const filtered = products.filter((prod) => {
    if (!prod) return false;
    const matchesSearch =
      (prod?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (prod?.code || '').toLowerCase().includes(search.toLowerCase()) ||
      (prod?.category || '').toLowerCase().includes(search.toLowerCase());

    const matchesSector = filterSector === 'all' || prod?.sector === filterSector;
    const matchesMin = !filterBelowMin || (prod?.quantity ?? 0) < (prod?.minStock ?? 0);

    return matchesSearch && matchesSector && matchesMin;
  });

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      alert('Nenhum dado para exportar.');
      return;
    }

    const headers = [
      'Código Coringa',
      'Nome do Item',
      'Categoria',
      'Setor Relacionado',
      'Quantidade em Estoque',
      'Estoque Mínimo',
      'Fornecedor',
      'Localização Física',
      'Observações gerais'
    ];

    const rows = filtered.map((prod) => [
      prod?.code || '',
      prod?.name || '',
      prod?.category || '',
      prod?.sector || '',
      prod?.quantity ?? 0,
      prod?.minStock ?? 0,
      prod?.supplier || '',
      prod?.location || '',
      prod?.notes || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        row
          .map((value) => {
            const stringValue = String(value).replace(/"/g, '""');
            return `"${stringValue}"`;
          })
          .join(',')
      )
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `estoque_insumos_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenAdd = () => {
    setCode(`EST-0${products.length + 101}`);
    setName('');
    setCategory('');
    setSector('Suporte');
    setQuantity(5);
    setMinStock(2);
    setSupplier('');
    setLocation('');
    setNotes('');
    setIsAddOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setCode(p.code);
    setName(p.name);
    setCategory(p.category);
    setSector(p.sector);
    setQuantity(p.quantity);
    setMinStock(p.minStock);
    setSupplier(p.supplier);
    setLocation(p.location);
    setNotes(p.notes);
  };

  const handleOpenMovement = (p: Product, type: 'entrada' | 'saída' | 'ajuste') => {
    setMovementProduct({ product: p, type });
    setMQty(type === 'ajuste' ? p.quantity : 1);
    setMNotes('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;

    if (!code.trim() || !name.trim() || !category.trim()) {
      setNotification({ type: 'error', message: 'Preencha todos os campos obrigatórios.' });
      return;
    }

    setIsSaving(true);
    try {
      if (editingProduct) {
        // Edit Action
        await onEditProduct(editingProduct.id, {
          code: code.trim(),
          name: name.trim(),
          category: category.trim(),
          sector,
          quantity: Number(quantity),
          minStock: Number(minStock),
          supplier: supplier.trim(),
          location: location.trim(),
          notes: notes.trim(),
        });
        setEditingProduct(null);
        setNotification({ type: 'success', message: 'Produto atualizado com sucesso.' });
      } else {
        // Add Action
        await onAddProduct({
          code: code.trim(),
          name: name.trim(),
          category: category.trim(),
          sector,
          quantity: Number(quantity),
          minStock: Number(minStock),
          supplier: supplier.trim(),
          location: location.trim(),
          createdAt: new Date().toISOString(),
          notes: notes.trim(),
        });
        setIsAddOpen(false);
        setNotification({ type: 'success', message: 'Produto cadastrado com sucesso.' });
      }
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Ocorreu um erro ao salvar o produto.' });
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

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !movementProduct || isSaving) return;

    setIsSaving(true);
    try {
      const { product, type } = movementProduct;
      let finalQty = Number(mQty);
      if (type === 'ajuste') {
        const diff = finalQty - product.quantity;
        // Adjust implies moving the delta
        await onRegisterMovement(product.id, 'ajuste', finalQty, mNotes || 'Ajuste geral de inventário');
      } else {
        await onRegisterMovement(product.id, type, finalQty, mNotes || `Movimento de ${type}`);
      }
      setMovementProduct(null);
      setNotification({ type: 'success', message: 'Movimentação realizada com sucesso.' });
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Falha ao registrar movimentação.' });
    } finally {
      setIsSaving(false);
      // Auto-dismiss after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message.includes('Movimentação') || prev.message.includes('Falha') ? null : prev);
        });
      }, 4000);
    }
  };

  const handleDelete = (id: string) => {
    if (isReadOnly) return;
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setProductToDelete(prod);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteProduct(productToDelete.id);
      setNotification({ type: 'success', message: 'Item excluído com sucesso.' });
    } catch (err) {
      console.error(err);
      setNotification({ type: 'error', message: 'Falha ao excluir o item do estoque.' });
    } finally {
      setIsDeleting(false);
      setProductToDelete(null);
      // Auto-dismiss the toast after 4 seconds
      setTimeout(() => {
        setNotification((prev) => {
          if (!prev || typeof prev.message !== 'string') return prev;
          return (prev.message === 'Item excluído com sucesso.' || prev.message === 'Falha ao excluir o item do estoque.' ? null : prev);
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
            Módulo de Estoque
          </h1>
          <p className="text-xs text-slate-500">
            Gerenciamento geral de mercadorias, insumos, contagem e balanço físico de itens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg transition shrink-0 shadow-sm cursor-pointer"
            title="Exportar dados filtrados para CSV"
            aria-label="Exportar para CSV"
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Exportar CSV
          </button>

          {!isReadOnly && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white rounded-lg transition shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Produto
            </button>
          )}
        </div>
      </div>

      {/* Control Bar: Filters & Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 text-xs">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquise por código interno, nome ou categoria..."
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
                filterSector !== 'all' || filterBelowMin
                  ? 'bg-anora-navy text-white border-anora-navy dark:bg-anora-gold dark:text-slate-950 dark:border-anora-gold font-extrabold shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
              title="Filtrar dados"
              aria-label="Filtrar dados"
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {(filterSector !== 'all' || filterBelowMin) && (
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
                        Filtros de Estoque
                      </span>
                      {(filterSector !== 'all' || filterBelowMin) && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterSector('all');
                            setFilterBelowMin(false);
                          }}
                          className="text-[10px] text-rose-500 hover:text-rose-600 underline uppercase tracking-wider font-extrabold cursor-pointer"
                        >
                          Limpar tudo
                        </button>
                      )}
                    </div>

                    {/* Sector Filter */}
                    <div className="space-y-1.5">
                      <label className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                        Setor Relacionado
                      </label>
                      <select
                        value={filterSector}
                        onChange={(e) => setFilterSector(e.target.value)}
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

                    {/* Below Minimum Filter */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <label className="flex items-start gap-2.5 cursor-pointer text-slate-600 dark:text-slate-400 select-none">
                        <input
                          type="checkbox"
                          checked={filterBelowMin}
                          onChange={(e) => setFilterBelowMin(e.target.checked)}
                          className="accent-anora-gold w-4 h-4 rounded-md border-slate-300 focus:ring-anora-gold mt-0.5 cursor-pointer"
                        />
                        <div className="space-y-0.5">
                          <span className="flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            Abaixo do mínimo
                          </span>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                            Exibir apenas necessidades de compra
                          </p>
                        </div>
                      </label>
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

      {/* Products list Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl">
            <Boxes className="w-12 h-12 stroke-1 text-slate-300 mx-auto mb-3" />
            <span className="text-sm font-medium block font-bold text-slate-700 dark:text-slate-300">O estoque de TI está vazio.</span>
            <span className="text-xs text-slate-500 mt-1 block">Não há nenhum item ou insumo cadastrado no momento.</span>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((prod) => (
            <motion.div
              key={prod.id}
              layout
              className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition-colors ${
                prod.quantity < prod.minStock
                  ? 'border-rose-200 bg-rose-50/15 dark:border-rose-950'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                {/* Product Metadata Badge */}
                <div className="flex justify-between items-start gap-2">
                  <span className="font-mono text-[10px] font-black text-slate-550 dark:text-slate-400 uppercase tracking-widest font-bold">
                    {prod?.code}
                  </span>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      prod?.sector === 'Segurança' ? 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400' :
                      prod?.sector === 'Infraestrutura' ? 'bg-blue-50 dark:bg-blue-950/45 text-blue-700 dark:text-blue-400' :
                      prod?.sector === 'Desenvolvimento' ? 'bg-purple-50 dark:bg-purple-950/45 text-purple-700 dark:text-purple-400' :
                      prod?.sector === 'Sistemas' ? 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400' :
                      'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {prod?.sector}
                  </span>
                </div>

                {/* Title & Category */}
                <h3 className="font-display font-black text-slate-950 dark:text-white text-base mt-2.5">
                  {prod?.name}
                </h3>
                <span className="inline-block text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 px-2 py-0.5 rounded-md font-bold mt-1">
                  {prod?.category}
                </span>

                {/* Details list */}
                <div className="space-y-1.5 mt-4 text-xs font-bold text-slate-650 dark:text-slate-350">
                  <div className="flex justify-between border-b border-dashed border-slate-200 dark:border-slate-800 pb-1">
                    <span>Localização:</span>
                    <span className="text-slate-900 dark:text-white font-extrabold">{prod?.location || 'Sem local'}</span>
                  </div>
                  <div className="flex justify-between border-b border-dashed border-slate-200 dark:border-slate-800 pb-1">
                    <span>Fornecedor:</span>
                    <span className="text-slate-900 dark:text-white font-extrabold">{prod?.supplier || 'N/A'}</span>
                  </div>
                  {prod?.notes && (
                    <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 italic font-sans truncate font-semibold">
                      &ldquo;{prod?.notes}&rdquo;
                    </div>
                  )}
                </div>
              </div>

              {/* Inventory Management Actions Bottom Section */}
              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-[10px] text-slate-550 dark:text-slate-440 uppercase tracking-wider block font-bold">
                      Qtd Atual / Mínimo
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span
                        className={`text-xl font-bold font-display ${
                          prod.quantity < prod.minStock ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {prod.quantity}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400 font-bold">/ {prod.minStock} un</span>
                    </div>
                  </div>

                  {/* System operations triggers */}
                  {!isReadOnly && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenMovement(prod, 'entrada')}
                        title="Registrar Entrada"
                        className="p-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg transition"
                      >
                        <ArrowUpCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleOpenMovement(prod, 'saída')}
                        title="Registrar Saída"
                        disabled={prod.quantity <= 0}
                        className={`p-1.5 rounded-lg transition ${
                          prod.quantity <= 0
                            ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                            : 'hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        <ArrowDownCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleOpenMovement(prod, 'ajuste')}
                        title="Ajuste de Estoque"
                        className="p-1.5 hover:bg-amber-50 dark:hover:bg-amber-950/20 text-amber-600 dark:text-amber-400 rounded-lg transition"
                      >
                        <History className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Edit / Delete Buttons */}
                {!isReadOnly && (
                  <div className="flex gap-2 justify-end text-[10px] uppercase font-bold tracking-wider">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="flex items-center gap-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition px-2 py-1 rounded"
                    >
                      <Edit2 className="w-3 h-3" />
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(prod.id)}
                      className="flex items-center gap-1 text-rose-500 hover:text-rose-700 transition px-2 py-1 rounded"
                    >
                      <Trash2 className="w-3 h-3" />
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl">
            <Boxes className="w-12 h-12 stroke-1 text-slate-300 mx-auto mb-3" />
            <span className="text-sm font-medium">Nenhum produto correspondente encontrado.</span>
          </div>
        )}
      </div>

      {/* 1. Modal for Add/Edit Product */}
      {(isAddOpen || editingProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden mt-12 mb-12 border border-slate-100 dark:border-slate-800">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-display font-bold text-slate-900 dark:text-white">
                {editingProduct ? 'Editar Produto' : 'Cadastrar Novo Item de Estoque'}
              </h3>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsAddOpen(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Código Interno</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Setor Vinculado</label>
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
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Nome do Produto</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mouse Bluetooth recarregável"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Categoria</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Periféricos"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Qtd Inicial</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    disabled={!!editingProduct} // Qtd can only be changed via movement in edit context for audit consistency
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white disabled:bg-slate-50 dark:disabled:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5 font-bold text-rose-500">Mínimo Alerta</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Fornecedor</label>
                  <input
                    type="text"
                    placeholder="Ex: Dell SA"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Localização Física</label>
                  <input
                    type="text"
                    placeholder="Ex: Armário C, Gaveta 3"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Observações Adicionais</label>
                <textarea
                  placeholder="Escreva detalhes técnicos, restrições ou justificativas..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white h-20 resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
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
                    'Salvar Produto'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal for Stock Movements (Entrada / Saída / Ajuste) */}
      {movementProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-anora-gold" />
                <h3 className="font-display font-bold text-slate-900 dark:text-white capitalize">
                  Lançar {movementProduct.type} de Estoque
                </h3>
              </div>
              <button
                onClick={() => setMovementProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMovement} className="p-6 space-y-4 text-xs font-semibold">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Produto</span>
                <p className="text-sm text-slate-900 dark:text-white font-bold">{movementProduct.product.name}</p>
                <p className="text-[10px] text-slate-400">
                  Saldo Atual: <span className="font-bold underline text-slate-600 dark:text-white">{movementProduct.product.quantity}</span> unidades
                </p>
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">
                  {movementProduct.type === 'ajuste' ? 'Nova Quantidade Absoluta' : 'Quantidade para Movimentação'}
                </label>
                <input
                  type="number"
                  min={movementProduct.type === 'ajuste' ? '0' : '1'}
                  max={movementProduct.type === 'saída' ? String(movementProduct.product.quantity) : undefined}
                  required
                  value={mQty}
                  onChange={(e) => setMQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white text-base font-bold text-center"
                />
                {movementProduct.type === 'saída' && mQty > movementProduct.product.quantity && (
                  <p className="text-[10px] text-rose-500 mt-1">Quantidade maior do que a disponível em estoque!</p>
                )}
              </div>

              <div>
                <label className="block text-slate-500 uppercase tracking-wider mb-1.5">Justificativa do Movimento</label>
                <textarea
                  required
                  placeholder="Ex: Recebimento de novos mouses do fabricante / Saída para setup de novo colaborador / Ajuste por inventário mensal"
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 dark:bg-slate-950 dark:text-white h-24 resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMovementProduct(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving || (movementProduct.type === 'saída' && mQty > movementProduct.product.quantity)}
                  className="px-5 py-2 rounded-lg bg-anora-navy hover:bg-opacity-90 dark:bg-anora-gold dark:text-slate-950 text-white font-semibold flex items-center gap-2 disabled:opacity-55"
                >
                  {isSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Lançando...
                    </>
                  ) : (
                    'Confirmar Lançamento'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Safe Centralized Delete Confirmation Modal */}
      <AnimatePresence>
        {productToDelete && (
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
                  Tem certeza que deseja excluir este item?
                </h3>
                <p className="text-xs text-slate-550 dark:text-slate-400">
                  O produto <span className="font-bold text-slate-800 dark:text-slate-200">{productToDelete.name}</span> (Código: {productToDelete.code}) será permanentemente removido do estoque. Essa ação não pode ser desfeita.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setProductToDelete(null)}
                  className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 transition duration-150 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition duration-150 shadow-md disabled:bg-rose-800 disabled:opacity-50 flex items-center justify-center gap-1.5"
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
          >
            {notification.type === 'success' ? (
              <div className="w-5 h-5 rounded-full flex items-center justify-center bg-emerald-500">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-450 shrink-0" />
            )}
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
