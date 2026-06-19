import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FileText, Download, Printer, Filter, Database, Users, Landmark, FileSpreadsheet } from 'lucide-react';
import { Product, Asset, Employee, Delivery } from '../types';

interface ReportViewProps {
  products: Product[];
  assets: Asset[];
  employees: Employee[];
  deliveries: Delivery[];
}

type ReportType = 'stock' | 'asset' | 'employee' | 'terms';

export default function ReportView({ products, assets, employees, deliveries }: ReportViewProps) {
  const [selectedReport, setSelectedReport] = useState<ReportType>('stock');

  // CSV Generator utility
  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compile Stock Report CSV
  const handleExportStockCSV = () => {
    let csv = 'Identificador,Codigo Interno,Produto,Categoria,Setor,Quantidade Atual,Estoque Minimo,Situacao,Fornecedor,Espaco\n';
    products.forEach((p) => {
      const status = p.quantity < p.minStock ? 'ABAIXO DO MINIMO' : 'NORMAL';
      csv += `"${p.id}","${p.code}","${p.name}","${p.category}","${p.sector}",${p.quantity},${p.minStock},"${status}","${p.supplier}","${p.location}"\n`;
    });
    downloadCSV(csv, 'anora_relatorio_estoque.csv');
  };

  // Compile Asset Report CSV
  const handleExportAssetCSV = () => {
    let csv = 'Numero Patrimonio,Numero de Serie,Equipamento,Categoria,Marca,Modelo,Status,Colaborador,Setor,Valor dS Aquisição\n';
    assets.forEach((a) => {
      csv += `"${a.assetNumber}","${a.serialNumber}","${a.name}","${a.category}","${a.brand}","${a.model}","${a.status}","${a.employeeName || 'Sem atribuicao'}","${a.sector}",${a.acquisitionValue}\n`;
    });
    downloadCSV(csv, 'anora_relatorio_patrimonio.csv');
  };

  // Compile Employee Inventory CSV
  const handleExportEmployeeCSV = () => {
    let csv = 'Identificador Colaborador,Nome Completo,E-mail Corporativo,CPF,Cargo,Departamento,Situacao,Equipamentos Atribuidos\n';
    employees.forEach((emp) => {
      const items = assets.filter((a) => a.employeeId === emp.id).map((a) => a.name).join(' | ');
      csv += `"${emp.id}","${emp.name}","${emp.email}","${emp.cpf}","${emp.role}","${emp.department}","${emp.status}","${items}"\n`;
    });
    downloadCSV(csv, 'anora_equipamentos_por_colaborador.csv');
  };

  // Compile Terms Handover CSV
  const handleExportTermsCSV = () => {
    let csv = 'ID Termo,Nome Colaborador,Departamento,Equipamento,Patrimonio,S/N,Data Entrega,Emitido Por,Situacao\n';
    deliveries.forEach((d) => {
      csv += `"${d.id}","${d.employeeName}","${d.employeeDepartment}","${d.equipmentName}","${d.assetNumber}","${d.serialNumber}","${new Date(d.deliveryDate).toLocaleDateString()}","${d.responsibleUser}","${d.status}"\n`;
    });
    downloadCSV(csv, 'anora_relatorio_termos_entregas.csv');
  };

  const handleExportCSV = () => {
    if (selectedReport === 'stock') handleExportStockCSV();
    if (selectedReport === 'asset') handleExportAssetCSV();
    if (selectedReport === 'employee') handleExportEmployeeCSV();
    if (selectedReport === 'terms') handleExportTermsCSV();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-display font-bold text-anora-pink dark:text-white">
            Relatórios e Consolidação
          </h1>
          <p className="text-xs text-slate-500">
            Geração de auditorias em PDF, inventários estáticos e exportação para planilhas integradas do Anora Spaces.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border dark:bg-slate-900 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Planilha (Excel / CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-black hover:bg-opacity-80 text-white rounded-lg transition"
          >
            <Printer className="w-4 h-4" />
            PDF / Imprimir Relatório
          </button>
        </div>
      </div>

      {/* Sheet Category selection tab row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 no-print">
        <button
          onClick={() => setSelectedReport('stock')}
          className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-center select-none ${
            selectedReport === 'stock'
              ? 'border-anora-gold bg-anora-gold/5 text-slate-900 dark:text-amber-400 font-bold'
              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Database className="w-5 h-5 shrink-0" />
          <span className="text-xs">Estoque de Insumos</span>
        </button>

        <button
          onClick={() => setSelectedReport('asset')}
          className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-center select-none ${
            selectedReport === 'asset'
              ? 'border-anora-gold bg-anora-gold/5 text-slate-900 dark:text-amber-400 font-bold'
              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Landmark className="w-5 h-5 shrink-0" />
          <span className="text-xs">Patrimônio Geral</span>
        </button>

        <button
          onClick={() => setSelectedReport('employee')}
          className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-center select-none ${
            selectedReport === 'employee'
              ? 'border-anora-gold bg-anora-gold/5 text-slate-900 dark:text-amber-400 font-bold'
              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Users className="w-5 h-5 shrink-0" />
          <span className="text-xs">Equipamento p/ Colaborador</span>
        </button>

        <button
          onClick={() => setSelectedReport('terms')}
          className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-center select-none ${
            selectedReport === 'terms'
              ? 'border-anora-gold bg-anora-gold/5 text-slate-900 dark:text-amber-400 font-bold'
              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-5 h-5 shrink-0" />
          <span className="text-xs">Controle de Termos Emitidos</span>
        </button>
      </div>

      {/* Report Workspace Visual Sheet preview */}
      <div id="print-area-report" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs select-none">
        
        {/* Printable Header Banner */}
        <div className="hidden print:block border-b-2 border-black pb-4 mb-6 text-center text-black">
          <h2 className="text-xl font-sans font-black uppercase text-black">Relatório Consolidado - Anora Inventory</h2>
          <p className="text-xs uppercase font-mono mt-1">EMISSÃO EM: {new Date().toLocaleDateString('pt-BR')}</p>
        </div>

        {selectedReport === 'stock' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Relatório de Estoque (Insumos)</h3>
              <span className="text-xs font-mono text-slate-400">Total: {products.length} itens cadastrados</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 py-2 border-b border-slate-100 dark:border-slate-850">
                    <th className="p-3">Código</th>
                    <th className="p-3">Nome do Item</th>
                    <th className="p-3">Categoria</th>
                    <th className="p-3">Setor</th>
                    <th className="p-3 text-center">Mínimo Alvo</th>
                    <th className="p-3 text-center">Quantidade Real</th>
                    <th className="p-3">Situação Crítica</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {products.map((p) => {
                    const isBelow = p.quantity < p.minStock;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/20">
                        <td className="p-3 font-mono font-bold text-slate-905">{p.code}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{p.name}</td>
                        <td className="p-3">{p.category}</td>
                        <td className="p-3 font-mono">{p.sector}</td>
                        <td className="p-3 text-center">{p.minStock}</td>
                        <td className="p-3 text-center font-bold">{p.quantity}</td>
                        <td className="p-3">
                          {isBelow ? (
                            <span className="text-rose-600 font-bold uppercase tracking-wider text-[9px]">Abaixo do Mínimo</span>
                          ) : (
                            <span className="text-emerald-600 font-bold uppercase tracking-wider text-[9px]">Normal / OK</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedReport === 'asset' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Relatório de Equipamentos Patrimoniais</h3>
              <span className="text-xs font-mono text-slate-400">Total: {assets.length} ativos rastreáveis</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 py-2 border-b border-slate-100 dark:border-slate-850">
                    <th className="p-3">Tombamento</th>
                    <th className="p-3">Série (S/N)</th>
                    <th className="p-3">Nome Dispositivo</th>
                    <th className="p-3">Marca / Modelo</th>
                    <th className="p-3">Status Físico</th>
                    <th className="p-3">Colaborador Alocado</th>
                    <th className="p-3">Valor Compra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {assets.map((a) => (
                    <tr key={a.assetNumber} className="hover:bg-slate-50/20">
                      <td className="p-3 font-mono font-bold text-anora-gold">{a.assetNumber}</td>
                      <td className="p-3 font-mono font-medium text-slate-400">{a.serialNumber}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-slate-150">{a.name}</td>
                      <td className="p-3">{a.brand} ({a.model})</td>
                      <td className="p-3 uppercase font-semibold text-[9px]">{a.status}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{a.employeeName || '-'}</td>
                      <td className="p-3 font-mono">R$ {a.acquisitionValue.toLocaleString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedReport === 'employee' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Fiscais de Equipamentos por Colaborador</h3>
              <span className="text-xs font-mono text-slate-400">Filtro: Ativos na Corporação</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 py-2 border-b border-slate-100 dark:border-slate-850">
                    <th className="p-3">Nome Completo</th>
                    <th className="p-3">E-mail Corporativo</th>
                    <th className="p-3">Departamento</th>
                    <th className="p-3">Cargo Executivo</th>
                    <th className="p-3">Situação</th>
                    <th className="p-3">Dispositivos Vinculados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {employees.map((emp) => {
                    const owned = assets.filter((a) => a.employeeId === emp.id);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/20">
                        <td className="p-3 font-bold text-slate-900 dark:text-white">{emp.name}</td>
                        <td className="p-3 font-mono text-slate-400">{emp.email}</td>
                        <td className="p-3 font-mono font-semibold">{emp.department}</td>
                        <td className="p-3">{emp.role}</td>
                        <td className="p-3 uppercase font-extrabold text-[8px]">{emp.status}</td>
                        <td className="p-3">
                          {owned.length > 0 ? (
                            <div className="flex flex-col gap-1">
                              {owned.map((o) => (
                                <span key={o.assetNumber} className="text-[10px] text-slate-800 dark:text-slate-200">
                                  • <span className="font-mono font-bold text-anora-gold">{o.assetNumber}</span> - {o.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Nenhum</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedReport === 'terms' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Relatório de Termos Emitting</h3>
              <span className="text-xs font-mono text-slate-400">Total: {deliveries.length} termos de responsabilidade</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 py-2 border-b border-slate-100 dark:border-slate-850">
                    <th className="p-3">ID Termo</th>
                    <th className="p-3">Colaborador Responsável</th>
                    <th className="p-3">Equipamento Fornecido</th>
                    <th className="p-3">Código Tombamento</th>
                    <th className="p-3">Série (S/N)</th>
                    <th className="p-3">Data Outorga</th>
                    <th className="p-3">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {deliveries.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/20">
                      <td className="p-3 font-mono text-slate-400 uppercase">#{d.id.slice(-6)}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{d.employeeName}</td>
                      <td className="p-3">{d.equipmentName}</td>
                      <td className="p-3 font-mono text-anora-gold font-bold">{d.assetNumber}</td>
                      <td className="p-3 font-mono text-slate-400">{d.serialNumber}</td>
                      <td className="p-3 font-mono">{new Date(d.deliveryDate).toLocaleDateString()}</td>
                      <td className="p-3">
                        <span
                          className={`inline-block text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            d.status === 'Emitido'
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-amber-50 text-amber-600'
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
