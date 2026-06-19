import React, { useState } from 'react';
import { QrCode, Camera, ScanLine, X, Search, AlertCircle, CopyCheck } from 'lucide-react';
import { Asset } from '../types';

interface QrScannerProps {
  onScanSuccess: (assetNumber: string) => void;
  onClose: () => void;
  assetsList: Asset[];
}

export default function QrScanner({ onScanSuccess, onClose, assetsList }: QrScannerProps) {
  const [method, setMethod] = useState<'camera' | 'search'>('camera');
  const [searchQuery, setSearchQuery] = useState('');
  const [scanning, setScanning] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');

  const filteredAssets = assetsList.filter(
    (a) => {
      if (!a) return false;
      return (
        (a?.assetNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a?.serialNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
  );

  const handleScanSimulated = (assetNumber: string) => {
    setScanning(false);
    setSuccessMsg(`Qr Code de patrimônio escaneado com sucesso: ${assetNumber}`);
    setTimeout(() => {
      onScanSuccess(assetNumber);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-anora-gold" />
            <h3 className="font-display font-semibold text-slate-900 dark:text-white">
              Leitor de QR Code
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-905">
          <button
            onClick={() => setMethod('camera')}
            className={`flex-1 py-3 text-center text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
              method === 'camera'
                ? 'border-anora-gold text-anora-gold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Instante / Câmera
          </button>
          <button
            onClick={() => setMethod('search')}
            className={`flex-1 py-3 text-center text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
              method === 'search'
                ? 'border-anora-gold text-anora-gold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Digitação Manual / Busca
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6">
          {method === 'camera' ? (
            <div className="flex flex-col items-center justify-center">
              {scanning ? (
                <>
                  {/* Camera Simulator Display */}
                  <div className="relative w-60 h-60 border-2 border-slate-300 dark:border-slate-700 rounded-xl bg-slate-950 flex flex-col items-center justify-center overflow-hidden mb-4 shadow-inner">
                    {/* Camera simulation visual indicators */}
                    <div className="absolute top-2 left-2 right-2 flex justify-between text-[10px] text-emerald-400 font-mono">
                      <span>FPS: 30</span>
                      <span>AUTO-FOCUS ON</span>
                    </div>

                    {/* Scanner overlay corners */}
                    <div className="absolute -top-[2px] -left-[2px] w-6 h-6 border-t-4 border-l-4 border-anora-gold rounded-tl-md"></div>
                    <div className="absolute -top-[2px] -right-[2px] w-6 h-6 border-t-4 border-r-4 border-anora-gold rounded-tr-md"></div>
                    <div className="absolute -bottom-[2px] -left-[2px] w-6 h-6 border-b-4 border-l-4 border-anora-gold rounded-bl-md"></div>
                    <div className="absolute -bottom-[2px] -right-[2px] w-6 h-6 border-b-4 border-r-4 border-anora-gold rounded-br-md"></div>

                    {/* Flying red laser beam anim */}
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-red-500 shadow-[0_0_10px_red] animate-bounce"></div>

                    <Camera className="w-12 h-12 text-slate-600 animate-pulse" />
                    <span className="text-xs text-slate-400 mt-2 font-mono">Simulando câmera...</span>

                    {/* Custom asset scanner shortcut trigger to let user scan instantly */}
                    <div className="absolute bottom-4 left-2 right-2 text-center">
                      <p className="text-[10px] text-slate-500 mb-1.5">Aponte e clique para escanear:</p>
                      <div className="flex flex-wrap gap-1 justify-center max-h-16 overflow-y-auto">
                        {assetsList.slice(0, 4).map((ast) => (
                          <button
                            key={ast.assetNumber}
                            onClick={() => handleScanSimulated(ast.assetNumber)}
                            className="px-1.5 py-0.5 text-[9px] font-mono font-medium rounded-sm border border-slate-700 hover:border-anora-gold text-slate-300 hover:text-white bg-slate-900 transition-colors"
                          >
                            {ast.assetNumber}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-2">
                    <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    A câmera simula a detecção em tempo real de etiquetas patrimoniais Anora Spaces. Clique no código desejado acima para escanear de imediato.
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center animate-fade-in">
                  <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-4">
                    <CopyCheck className="w-8 h-8 font-bold" />
                  </div>
                  <h4 className="font-display font-bold text-slate-950 dark:text-white mb-2">
                    Escaner Concluído!
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                    {successMsg}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute top-3 left-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquise por Nº Patrimônio, Série ou Equipamento..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-1 focus:ring-anora-gold focus:border-anora-gold dark:bg-slate-950 dark:text-white bg-white"
                />
              </div>

              <div className="max-h-64 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 select-none">
                {filteredAssets.length > 0 ? (
                  filteredAssets.map((asset) => (
                    <div
                      key={asset.assetNumber}
                      onClick={() => handleScanSimulated(asset.assetNumber)}
                      className="flex items-center justify-between p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-anora-gold">
                            {asset.assetNumber}
                          </span>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-sm font-mono leading-none">
                            S/N: {asset.serialNumber}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                          {asset.name}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="inline-block text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {asset.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-slate-400 dark:text-slate-600 text-xs">
                    Nenhum patrimônio cadastrado ou encontrado.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
