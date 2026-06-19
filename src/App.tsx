import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  Product,
  Asset,
  Employee,
  Delivery,
  ReturnRecord,
  AuditLog,
  UserProfile,
  UserRole,
} from './types';
import { 
  isDatabaseEmpty, 
  seedDatabase, 
  resetAndSeedDatabase,
  INITIAL_PRODUCTS, 
  INITIAL_ASSETS, 
  INITIAL_EMPLOYEES, 
  INITIAL_AUDIT, 
  INITIAL_MOVEMENTS 
} from './utils/seeder';

// Core views
import Logo from './components/Logo';
import DashboardView from './components/DashboardView';
import StockView from './components/StockView';
import AssetView from './components/AssetView';
import DeliveryView from './components/DeliveryView';
import ReturnView from './components/ReturnView';
import AuditView from './components/AuditView';
import UserView from './components/UserView';
import NewDeliveryModal from './components/NewDeliveryModal';

import {
  LayoutDashboard,
  Boxes,
  FileText,
  RotateCcw,
  ShieldCheck,
  LogOut,
  Moon,
  Sun,
  Laptop,
  ArrowLeftRight,
  ShieldAlert,
  HelpCircle,
  Download,
  MonitorDown,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleDatabaseError(error: unknown, operationType: OperationType, path: string | null) {
  console.error(`Erro de Banco de Dados [${operationType}] em '${path}':`, error);
}

// Helper to remove any undefined properties recursively to prevent setDoc/updateDoc failures in Firestore
export function cleanPayload<T extends object>(obj: T): T {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  const result: any = Array.isArray(obj) ? [] : {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value !== null && typeof value === 'object') {
        result[key] = cleanPayload(value);
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

export default function App() {
  // Local storage constants for transparent fallback persistence of Supabase collections
  const LOCAL_STORAGE_PRODUCTS = 'anora_products_ti_v1';
  const LOCAL_STORAGE_ASSETS = 'anora_assets_ti_v1';
  const LOCAL_STORAGE_EMPLOYEES = 'anora_employees_ti_v1';
  const LOCAL_STORAGE_DELIVERIES = 'anora_deliveries_ti_v1';
  const LOCAL_STORAGE_RETURNS = 'anora_returns_ti_v1';
  const LOCAL_STORAGE_AUDIT = 'anora_audit_logs_ti_v1';
  const LOCAL_STORAGE_MOVEMENTS = 'anora_movements_ti_v1';
  const LOCAL_STORAGE_USERS = 'anora_users_ti_v1';

  // Global success/error notification feedback
  const [globalNotification, setGlobalNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setGlobalNotification({ message, type });
    setTimeout(() => {
      setGlobalNotification((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('anora-theme');
      if (saved !== null) {
        return saved === 'dark';
      }
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return false;
    } catch {
      return false;
    }
  });

  // Auth States
  const [user, setUser] = useState<any>({
    uid: 'local-admin-bypass',
    email: 'sistema@anoraspaces.com',
    displayName: 'Operador',
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>({
    uid: 'local-admin-bypass',
    email: 'sistema@anoraspaces.com',
    name: 'Operador',
    role: 'Administrador de TI',
    status: 'Ativo',
    createdAt: new Date().toISOString(),
  });
  const [loading, setLoading] = useState<boolean>(false);

  // Database States
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [assets, setAssets] = useState<Asset[]>(INITIAL_ASSETS);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([
    {
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      name: 'Operador',
      role: 'Administrador de TI',
      status: 'Ativo',
      createdAt: new Date().toISOString(),
    }
  ]);
  const [movements, setMovements] = useState<any[]>(INITIAL_MOVEMENTS);

  // Navigation state
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isNewDeliveryModalOpen, setIsNewDeliveryModalOpen] = useState<boolean>(false);

  // Sidebar state with localstorage persistence
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('anora-sidebar-collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Mobile drawer state
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);

  // Save sidebar preference
  useEffect(() => {
    try {
      localStorage.setItem('anora-sidebar-collapsed', String(isSidebarCollapsed));
    } catch (e) {
      console.error(e);
    }
  }, [isSidebarCollapsed]);

  // Collapse automatically on tablet (768px <= width < 1024px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auth Form parameters
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');

  // Auto Seeding modal indicator
  const [isSeeding, setIsSeeding] = useState<boolean>(false);

  const fetchSupabaseData = async () => {
    if (!isSupabaseConfigured()) {
      try {
        const localProds = localStorage.getItem(LOCAL_STORAGE_PRODUCTS);
        if (localProds) {
          setProducts(JSON.parse(localProds));
        } else {
          localStorage.setItem(LOCAL_STORAGE_PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
          setProducts(INITIAL_PRODUCTS);
        }

        const localAssets = localStorage.getItem(LOCAL_STORAGE_ASSETS);
        if (localAssets) {
          setAssets(JSON.parse(localAssets));
        } else {
          localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(INITIAL_ASSETS));
          setAssets(INITIAL_ASSETS);
        }

        const localEmployees = localStorage.getItem(LOCAL_STORAGE_EMPLOYEES);
        if (localEmployees) {
          setEmployees(JSON.parse(localEmployees));
        } else {
          localStorage.setItem(LOCAL_STORAGE_EMPLOYEES, JSON.stringify(INITIAL_EMPLOYEES));
          setEmployees(INITIAL_EMPLOYEES);
        }

        const localDels = localStorage.getItem(LOCAL_STORAGE_DELIVERIES);
        if (localDels) {
          setDeliveries(JSON.parse(localDels));
        } else {
          localStorage.setItem(LOCAL_STORAGE_DELIVERIES, JSON.stringify([]));
          setDeliveries([]);
        }

        const localReturns = localStorage.getItem(LOCAL_STORAGE_RETURNS);
        if (localReturns) {
          setReturns(JSON.parse(localReturns));
        } else {
          localStorage.setItem(LOCAL_STORAGE_RETURNS, JSON.stringify([]));
          setReturns([]);
        }

        const localAudit = localStorage.getItem(LOCAL_STORAGE_AUDIT);
        if (localAudit) {
          setAuditLogs(JSON.parse(localAudit));
        } else {
          localStorage.setItem(LOCAL_STORAGE_AUDIT, JSON.stringify(INITIAL_AUDIT));
          setAuditLogs(INITIAL_AUDIT);
        }

        const localMovements = localStorage.getItem(LOCAL_STORAGE_MOVEMENTS);
        if (localMovements) {
          setMovements(JSON.parse(localMovements));
        } else {
          localStorage.setItem(LOCAL_STORAGE_MOVEMENTS, JSON.stringify(INITIAL_MOVEMENTS));
          setMovements(INITIAL_MOVEMENTS);
        }

        const localUsers = localStorage.getItem(LOCAL_STORAGE_USERS);
        if (localUsers) {
          setAllUsers(JSON.parse(localUsers));
        } else {
          const initUser = [
            {
              uid: 'local-admin-bypass',
              email: 'sistema@anoraspaces.com',
              name: 'Operador',
              role: 'Administrador de TI' as any,
              status: 'Ativo' as any,
              createdAt: new Date().toISOString(),
            }
          ];
          localStorage.setItem(LOCAL_STORAGE_USERS, JSON.stringify(initUser));
          setAllUsers(initUser);
        }
      } catch (err) {
        console.error('Error reading localStorage fallback:', err);
      }
      return;
    }
    try {
      // 1. Produtos
      const { data: prods, error: errProds } = await supabase.from('produtos').select('*');
      if (errProds) throw errProds;
      if (prods) {
        setProducts(prods.map(p => ({
          id: p.id,
          code: p.code || '',
          name: p.nome,
          category: p.categoria,
          sector: (p.sector || 'Suporte') as any,
          quantity: p.quantidade,
          minStock: p.quantidade_minima,
          supplier: p.supplier || '',
          location: p.localizacao || '',
          createdAt: p.created_at || new Date().toISOString(),
          notes: p.observacoes || ''
        })));
      }

      // 2. Colaboradores
      const { data: emps, error: errEmps } = await supabase.from('colaboradores').select('*');
      if (errEmps) throw errEmps;
      if (emps) {
        setEmployees(emps.map(e => ({
          id: e.id,
          name: e.nome,
          email: e.email,
          cpf: e.id,
          department: (e.departamento || 'Suporte') as any,
          role: e.cargo,
          admissionDate: e.admission_date || '',
          status: (e.status || 'Ativo') as any
        })));
      }

      // 3. Patrimônios
      const { data: asts, error: errAsts } = await supabase.from('patrimonios').select('*');
      if (errAsts) throw errAsts;
      if (asts) {
        setAssets(asts.map(a => ({
          assetNumber: a.numero_patrimonio,
          serialNumber: a.numero_serie,
          name: a.descricao,
          category: (a.categoria || 'Hardware') as any,
          brand: a.marca,
          model: a.modelo,
          status: (a.status || 'Estoque') as any,
          employeeId: a.employee_id || '',
          employeeName: a.employee_name || '',
          sector: (a.sector || 'Suporte') as any,
          notes: a.notes || '',
          acquisitionDate: a.acquisition_date || '',
          acquisitionValue: parseFloat(a.acquisition_value || 0),
          invoiceUrl: a.invoice_url || '',
          imageUrl: a.image_url || '',
          deliveryDate: a.delivery_date || ''
        })));
      }

      // 4. Termos de Entrega / Deliveries
      const { data: dels, error: errDels } = await supabase.from('termos_entrega').select('*');
      if (errDels) throw errDels;
      if (dels) {
        setDeliveries(dels.map(d => ({
          id: d.id,
          employeeId: d.colaborador_id,
          employeeName: d.employee_name,
          employeeRole: d.employee_role,
          employeeDepartment: d.employee_department as any,
          equipmentName: d.equipment_name,
          assetNumber: d.asset_number,
          serialNumber: d.serial_number,
          deliveryDate: d.data_entrega,
          responsibleUser: d.responsible_user,
          observations: d.observacoes || '',
          text: d.text_content || '',
          collaboratorSignature: d.collaborator_signature || '',
          tiSignature: d.ti_signature || '',
          status: d.status as any,
          uploadedFileBase64: d.uploaded_file_base64 || '',
          uploadedFileName: d.uploaded_file_name || '',
          handoverType: d.handover_type as any
        })));
      }

      // 5. Devoluções / Returns
      const { data: rets, error: errRets } = await supabase.from('devolucoes').select('*');
      if (errRets) throw errRets;
      if (rets) {
        setReturns(rets.map(r => ({
          id: r.id,
          assetNumber: r.asset_number,
          assetName: r.asset_name,
          employeeName: r.employee_name,
          returnDate: r.return_date,
          condition: r.condition as any,
          observations: r.observations || '',
          responsibleUser: r.responsible_user
        })));
      }

      // 6. Audit Logs
      const { data: logs, error: errLogs } = await supabase.from('audit_logs').select('*');
      if (errLogs) throw errLogs;
      if (logs) {
        setAuditLogs(logs.map(l => ({
          id: l.id,
          userEmail: l.user_email || '',
          userName: l.user_name || '',
          timestamp: l.timestamp,
          ip: l.ip || '',
          action: l.action,
          category: l.category as any,
          details: l.details || ''
        })));
      }

      // 7. Movements
      const { data: movs, error: errMovs } = await supabase.from('stock_movements').select('*');
      if (errMovs) throw errMovs;
      if (movs) {
        setMovements(movs.map(m => ({
          id: m.id,
          productId: m.product_id,
          productName: m.product_name,
          type: m.type as any,
          quantity: m.quantity,
          date: m.date,
          notes: m.notes || '',
          userName: m.user_name || '',
          userEmail: m.user_email || ''
        })));
      }

      // 8. Users
      const { data: usrs, error: errUsrs } = await supabase.from('users').select('*');
      if (errUsrs) throw errUsrs;
      if (usrs) {
        setAllUsers(usrs.map(u => ({
          uid: u.id,
          email: u.email,
          name: u.name || '',
          role: u.role as any,
          status: u.status as any,
          createdAt: u.created_at
        })));
      }
    } catch (err) {
      console.error('Erro ao recolher dados de Supabase:', err);
    }
  };

  // PWA Installation state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState<boolean>(false);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);

  useEffect(() => {
    // Check if the app is already installed/running in standalone window mode
    const inStandaloneMode = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || 
                             (window.navigator && (window.navigator as any).standalone === true) ||
                             (document.referrer && typeof document.referrer === 'string' && document.referrer.includes('android-app://'));
    setIsStandalone(inStandaloneMode);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
      console.log('beforeinstallprompt triggered. Custom installation button is now active.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
      setIsStandalone(true);
      console.log('Anora Inventory PWA was installed successfully');
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installation prompt decision outcome: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallPrompt(false);
  };

  // Initialize Theme on load
  useEffect(() => {
    try {
      if (darkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('anora-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('anora-theme', 'light');
      }
    } catch (e) {
      console.error(e);
    }
  }, [darkMode]);

  // Handle Firebase auth tracking with background retry and local bypass
  useEffect(() => {
    // Completely bypass login screen and use local Admin profile directly!
    setUser({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      displayName: 'Operador',
    });
    setUserProfile({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      name: 'Operador',
      role: 'Administrador de TI',
      status: 'Ativo',
      createdAt: new Date().toISOString(),
    });
    setLoading(false);
  }, []);

  // Set up Supabase data loading & automatic seeding upon successful authentication
  useEffect(() => {
    if (!user) return;

    const checkAndSeedSupabaseByPass = async () => {
      setIsSeeding(true);
      try {
        const dry = await isDatabaseEmpty();
        if (dry) {
          await resetAndSeedDatabase(user?.email || 'danton@anoraspaces.com');
        }
        await fetchSupabaseData();
      } catch (e) {
        console.error("Erro ao verificar/semear Supabase:", e);
        // Fall back to localStorage loading gracefully if Supabase error is raised or not initialized
        await fetchSupabaseData();
      } finally {
        setIsSeeding(false);
      }
    };
    checkAndSeedSupabaseByPass();
  }, [user]);

  // Auth Handlers
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    // Absolute Local Bypass for all auth attempts
    setUser({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      displayName: 'Operador',
    });
    setUserProfile({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      name: 'Operador',
      role: 'Administrador de TI',
      status: 'Ativo',
      createdAt: new Date().toISOString(),
    });
    setLoading(false);
  };

  const handleDemoAccess = async () => {
    setAuthError('');
    setUser({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      displayName: 'Operador',
    });
    setUserProfile({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      name: 'Operador',
      role: 'Administrador de TI',
      status: 'Ativo',
      createdAt: new Date().toISOString(),
    });
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setUser({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      displayName: 'Operador',
    });
    setUserProfile({
      uid: 'local-admin-bypass',
      email: 'sistema@anoraspaces.com',
      name: 'Operador',
      role: 'Admin',
      status: 'Ativo',
      createdAt: new Date().toISOString(),
    });
    setLoading(false);
  };

  const handleLogout = async () => {
    // Keep user logged in locally since user wants absolute login-free access
    setActiveTab('dashboard');
  };

  // Helper utility to produce imutável system audit trail documents
  const logSystemAudit = async (category: string, action: string, details: string) => {
    const logId = `log_${Date.now()}`;
    const freshLog: AuditLog = {
      id: logId,
      userEmail: userProfile?.email || 'sistema@anoraspaces.com',
      userName: userProfile?.name || 'Sistema',
      timestamp: new Date().toISOString(),
      ip: '187.21.90.104', // Simulated operator IP address
      category: category as any,
      action,
      details,
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('audit_logs').insert({
          id: logId,
          user_email: freshLog.userEmail,
          user_name: freshLog.userName,
          timestamp: freshLog.timestamp,
          ip: freshLog.ip,
          category: freshLog.category,
          action: freshLog.action,
          details: freshLog.details
        });
      } catch (err) {
        console.error('Erro ao salvar log de auditoria no Supabase:', err);
      }
    } else {
      try {
        const localAudit = localStorage.getItem(LOCAL_STORAGE_AUDIT);
        const currentList: AuditLog[] = localAudit ? JSON.parse(localAudit) : INITIAL_AUDIT;
        const updatedList = [freshLog, ...currentList];
        localStorage.setItem(LOCAL_STORAGE_AUDIT, JSON.stringify(updatedList));
        setAuditLogs(updatedList);
      } catch (err) {
        console.warn('Fallback Local storage Log Error:', err);
      }
    }
  };

  // CRUD Actions: 1. Products / Stock
  const handleAddProduct = async (p: Omit<Product, 'id'> & { id?: string }) => {
    // 1. Gerar id automaticamente se não houver um
    const productId = p.id || 'PROD-' + Date.now() + Math.random().toString(36).substring(2, 6).toUpperCase();

    // 4. Garantir que sector nunca seja undefined
    const sectorVal = p.sector || 'Infraestrutura';

    // 2. Criar objeto Product completo antes de salvar
    const completeProduct: Product = {
      id: productId,
      code: (p.code || '').trim(),
      name: (p.name || '').trim(),
      category: (p.category || '').trim(),
      sector: sectorVal,
      quantity: typeof p.quantity === 'number' ? p.quantity : 0,
      minStock: typeof p.minStock === 'number' ? p.minStock : 0,
      supplier: (p.supplier || '').trim(),
      location: (p.location || '').trim(),
      createdAt: p.createdAt || new Date().toISOString(),
      notes: (p.notes || '').trim()
    };

    // 3. Validar todos os campos antes de salvar
    if (!completeProduct.id) {
      throw new Error('Falha na geração do ID do produto.');
    }
    if (!completeProduct.code) {
      throw new Error('O código do produto é obrigatório.');
    }
    if (!completeProduct.name) {
      throw new Error('O nome do produto é obrigatório.');
    }
    if (!completeProduct.category) {
      throw new Error('A categoria do produto é obrigatória.');
    }
    if (!completeProduct.sector) {
      throw new Error('O setor do produto é obrigatório.');
    }

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('produtos').insert({
          id: completeProduct.id,
          code: completeProduct.code,
          nome: completeProduct.name,
          categoria: completeProduct.category,
          sector: completeProduct.sector,
          quantidade: completeProduct.quantity,
          quantidade_minima: completeProduct.minStock,
          supplier: completeProduct.supplier,
          localizacao: completeProduct.location,
          observacoes: completeProduct.notes
        });
        if (error) throw error;
        showToast(`Insumo '${completeProduct.name}' cadastrado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao adicionar produto no Supabase:', err);
        showToast(`Erro ao cadastrar insumo no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const currentList = [...products, completeProduct];
      localStorage.setItem(LOCAL_STORAGE_PRODUCTS, JSON.stringify(currentList));
      setProducts(currentList);
      showToast(`Insumo '${completeProduct.name}' cadastrado localmente!`, 'success');
    }

    await logSystemAudit(
      'Entradas',
      `Cadastro de insumo: ${completeProduct.name}`,
      `Cadastrada quantidade inicial de ${completeProduct.quantity} unidades para o item código ${completeProduct.code} ({Setor: ${completeProduct.sector}})`
    );

    await fetchSupabaseData();
  };

  const handleEditProduct = async (id: string, updated: Partial<Product>) => {
    if (isSupabaseConfigured()) {
      try {
        const payload: any = {};
        if (updated.name !== undefined) payload.nome = updated.name;
        if (updated.category !== undefined) payload.categoria = updated.category;
        if (updated.sector !== undefined) payload.sector = updated.sector;
        if (updated.quantity !== undefined) payload.quantidade = updated.quantity;
        if (updated.minStock !== undefined) payload.quantidade_minima = updated.minStock;
        if (updated.supplier !== undefined) payload.supplier = updated.supplier;
        if (updated.location !== undefined) payload.localizacao = updated.location;
        if (updated.notes !== undefined) payload.observacoes = updated.notes;

        const { error } = await supabase.from('produtos').update(payload).eq('id', id);
        if (error) throw error;
        showToast(`Insumo editado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao editar produto no Supabase:', err);
        showToast(`Erro ao editar insumo no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = products.map((prod) => (prod.id === id ? { ...prod, ...updated } : prod));
      localStorage.setItem(LOCAL_STORAGE_PRODUCTS, JSON.stringify(updatedList));
      setProducts(updatedList);
      showToast(`Insumo atualizado localmente!`, 'success');
    }

    await logSystemAudit(
      'Edições',
      `Edição de insumo: ${updated.name || 'Identificador: ' + id}`,
      `Campos modificados do produto. Quantidade atual: ${updated.quantity}, estoque mínimo: ${updated.minStock}.`
    );

    await fetchSupabaseData();
  };

  const handleRegisterMovement = async (
    productId: string,
    type: 'entrada' | 'saída' | 'ajuste',
    qty: number,
    notes: string
  ) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    let newQty = prod.quantity;
    if (type === 'entrada') newQty += qty;
    if (type === 'saída') newQty = Math.max(0, newQty - qty);
    if (type === 'ajuste') newQty = qty;

    const movId = `mov_${Date.now()}`;
    const movObj = {
      id: movId,
      productId,
      productName: prod.name,
      type,
      quantity: qty,
      date: new Date().toISOString(),
      notes,
      userName: userProfile?.name || 'Sistema',
      userEmail: userProfile?.email || 'sistema@anoraspaces.com',
    };

    if (isSupabaseConfigured()) {
      try {
        const { error: err1 } = await supabase.from('produtos').update({ quantidade: newQty }).eq('id', productId);
        if (err1) throw err1;

        const { error: err2 } = await supabase.from('stock_movements').insert({
          id: movId,
          product_id: productId,
          product_name: prod.name,
          type,
          quantity: qty,
          date: movObj.date,
          notes,
          user_name: movObj.userName,
          user_email: movObj.userEmail
        });
        if (err2) throw err2;
        showToast(`Movimentação de estoque de '${prod.name}' registrada com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao movimentar estoque no Supabase:', err);
        showToast(`Erro ao movimentar estoque no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = products.map((p) => (p.id === productId ? { ...p, quantity: newQty } : p));
      localStorage.setItem(LOCAL_STORAGE_PRODUCTS, JSON.stringify(updatedList));
      setProducts(updatedList);

      try {
        const localMovements = localStorage.getItem(LOCAL_STORAGE_MOVEMENTS);
        const currentMovsList = localMovements ? JSON.parse(localMovements) : INITIAL_MOVEMENTS;
        const movementsList = [...currentMovsList, movObj];
        localStorage.setItem(LOCAL_STORAGE_MOVEMENTS, JSON.stringify(movementsList));
        setMovements(movementsList);
      } catch (e) {
        console.error(e);
      }
      showToast(`Movimentação de estoque registrada localmente!`, 'success');
    }

    await logSystemAudit(
      type === 'entrada' ? 'Entradas' : type === 'saída' ? 'Saídas' : 'Edições',
      `Movimentação de estoque - ${type.toUpperCase()}`,
      `Item: ${prod.name} (Código: ${prod.code}). Quantidade de ${qty} afetada. Nova quantidade do lote: ${newQty}. Observações: ${notes}`
    );

    await fetchSupabaseData();
  };

  const handleDeleteProduct = async (id: string) => {
    const prod = products.find((p) => p.id === id);
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('produtos').delete().eq('id', id);
        if (error) throw error;
        showToast(`Insumo excluído com sucesso do Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao deletar produto no Supabase:', err);
        showToast(`Erro ao excluir insumo do Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = products.filter((p) => p.id !== id);
      localStorage.setItem(LOCAL_STORAGE_PRODUCTS, JSON.stringify(updatedList));
      setProducts(updatedList);
      showToast(`Insumo excluído localmente!`, 'success');
    }

    await logSystemAudit(
      'Exclusões',
      `Exclusão de produto: ${prod?.name || id}`,
      `Produto ${prod?.name} código ${prod?.code} excluído completamente do inventário.`
    );

    await fetchSupabaseData();
  };

  // CRUD Actions: 2. Assets
  const handleAddAsset = async (ast: Asset) => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('patrimonios').insert({
          id: ast.assetNumber,
          numero_patrimonio: ast.assetNumber,
          descricao: ast.name,
          categoria: ast.category,
          marca: ast.brand,
          modelo: ast.model,
          numero_serie: ast.serialNumber,
          status: ast.status,
          responsavel: ast.employeeName || null,
          employee_id: ast.employeeId || null,
          employee_name: ast.employeeName || null,
          sector: ast.sector,
          notes: ast.notes,
          acquisition_date: ast.acquisitionDate,
          acquisition_value: ast.acquisitionValue,
          invoice_url: ast.invoiceUrl || null,
          image_url: ast.imageUrl || null,
          delivery_date: ast.deliveryDate || null
        });
        if (error) throw error;
        showToast(`Patrimônio '${ast.assetNumber}' cadastrado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao adicionar patrimônio no Supabase:', err);
        showToast(`Erro ao cadastrar patrimônio no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = [...assets, ast];
      localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedList));
      setAssets(updatedList);
      showToast(`Patrimônio '${ast.assetNumber}' cadastrado localmente!`, 'success');
    }

    await logSystemAudit(
      'Entradas',
      `Cadastro patrimonial: ${ast.name}`,
      `Dispositivo de tombamento ${ast.assetNumber} cadastrado com valor de R$ ${ast.acquisitionValue}. Status: ${ast.status}.`
    );

    await fetchSupabaseData();
  };

  const handleEditAsset = async (assetNumber: string, updated: Partial<Asset>) => {
    if (isSupabaseConfigured()) {
      try {
        const payload: any = {};
        if (updated.name !== undefined) payload.descricao = updated.name;
        if (updated.category !== undefined) payload.categoria = updated.category;
        if (updated.brand !== undefined) payload.marca = updated.brand;
        if (updated.model !== undefined) payload.modelo = updated.model;
        if (updated.serialNumber !== undefined) payload.numero_serie = updated.serialNumber;
        if (updated.status !== undefined) payload.status = updated.status;
        if (updated.employeeId !== undefined) payload.employee_id = updated.employeeId;
        if (updated.employeeName !== undefined) {
          payload.employee_name = updated.employeeName;
          payload.responsavel = updated.employeeName;
        }
        if (updated.sector !== undefined) payload.sector = updated.sector;
        if (updated.notes !== undefined) payload.notes = updated.notes;
        if (updated.acquisitionDate !== undefined) payload.acquisition_date = updated.acquisitionDate;
        if (updated.acquisitionValue !== undefined) payload.acquisition_value = updated.acquisitionValue;
        if (updated.invoiceUrl !== undefined) payload.invoice_url = updated.invoiceUrl;
        if (updated.imageUrl !== undefined) payload.image_url = updated.imageUrl;
        if (updated.deliveryDate !== undefined) payload.delivery_date = updated.deliveryDate;

        const { error } = await supabase.from('patrimonios').update(payload).eq('id', assetNumber);
        if (error) throw error;
        showToast(`Patrimônio '${assetNumber}' atualizado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao editar patrimônio no Supabase:', err);
        showToast(`Erro ao editar patrimônio no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = assets.map((ast) => (ast.assetNumber === assetNumber ? { ...ast, ...updated } : ast));
      localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedList));
      setAssets(updatedList);
      showToast(`Patrimônio atualizado localmente!`, 'success');
    }

    await logSystemAudit(
      'Edições',
      `Edição de patrimônio: ${updated.name || assetNumber}`,
      `Dados do patrimônio faturado de tombamento ${assetNumber} recalibrados. Status atual: ${updated.status}.`
    );

    await fetchSupabaseData();
  };

  const handleDeleteAsset = async (assetNumber: string) => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('patrimonios').delete().eq('id', assetNumber);
        if (error) throw error;
        showToast(`Patrimônio '${assetNumber}' removido com sucesso do Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao deletar patrimônio no Supabase:', err);
        showToast(`Erro ao excluir patrimônio do Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = assets.filter((ast) => ast.assetNumber !== assetNumber);
      localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedList));
      setAssets(updatedList);
      showToast(`Patrimônio de tombamento excluído localmente!`, 'success');
    }

    await logSystemAudit(
      'Exclusões',
      `Remoção de patrimônio: ${assetNumber}`,
      `Patrimônio imobilizado sob tombamento ${assetNumber} removido de modo definitivo.`
    );

    if (isSupabaseConfigured()) {
      await fetchSupabaseData();
    }
  };

  // CRUD Actions: 3. Employees
  const handleAddEmployee = async (emp: Employee) => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('colaboradores').insert({
          id: emp.id,
          nome: emp.name,
          email: emp.email,
          departamento: emp.department,
          cargo: emp.role,
          admission_date: emp.admissionDate,
          status: emp.status
        });
        if (error) throw error;
        showToast(`Colaborador '${emp.name}' cadastrado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao cadastrar funcionário no Supabase:', err);
        showToast(`Erro ao cadastrar colaborador no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = [...employees, emp];
      localStorage.setItem(LOCAL_STORAGE_EMPLOYEES, JSON.stringify(updatedList));
      setEmployees(updatedList);
      showToast(`Colaborador '${emp.name}' cadastrado localmente!`, 'success');
    }

    await logSystemAudit(
      'Edições',
      `Cadastro colaborador: ${emp.name}`,
      `Colaborador ${emp.name} ({CPF: ${emp.cpf}}) registrado na área ${emp.department}.`
    );

    await fetchSupabaseData();
  };

  const handleEditEmployee = async (id: string, updated: Partial<Employee>) => {
    if (isSupabaseConfigured()) {
      try {
        const payload: any = {};
        if (updated.name !== undefined) payload.nome = updated.name;
        if (updated.email !== undefined) payload.email = updated.email;
        if (updated.department !== undefined) payload.departamento = updated.department;
        if (updated.role !== undefined) payload.cargo = updated.role;
        if (updated.admissionDate !== undefined) payload.admission_date = updated.admissionDate;
        if (updated.status !== undefined) payload.status = updated.status;

        const { error } = await supabase.from('colaboradores').update(payload).eq('id', id);
        if (error) throw error;
        showToast(`Colaborador '${updated.name || id}' atualizado com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao editar funcionário no Supabase:', err);
        showToast(`Erro ao editar colaborador no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = employees.map((emp) => (emp.id === id ? { ...emp, ...updated } : emp));
      localStorage.setItem(LOCAL_STORAGE_EMPLOYEES, JSON.stringify(updatedList));
      setEmployees(updatedList);
      showToast(`Colaborador atualizado localmente!`, 'success');
    }

    await logSystemAudit(
      'Edições',
      `Edição de colaborador: ${updated.name || id}`,
      `Histórico do colaborador atualizado. Situação atual: ${updated.status}.`
    );

    await fetchSupabaseData();
  };

  const handleDeleteEmployee = async (id: string) => {
    const emp = employees.find((e) => e.id === id);
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('colaboradores').delete().eq('id', id);
        if (error) throw error;
        showToast(`Colaborador '${emp?.name || id}' excluído com sucesso do Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao deletar funcionário no Supabase:', err);
        showToast(`Erro ao excluir colaborador do Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedList = employees.filter((e) => e.id !== id);
      localStorage.setItem(LOCAL_STORAGE_EMPLOYEES, JSON.stringify(updatedList));
      setEmployees(updatedList);
      showToast(`Colaborador excluído localmente!`, 'success');
    }

    await logSystemAudit(
      'Exclusões',
      `Remoção de colaborador: ${emp?.name || id}`,
      `Ficha do funcionário ${emp?.name} deletada.`
    );

    await fetchSupabaseData();
  };

  // Term Delivery emit handler
  const handleEmitDelivery = async (d: Omit<Delivery, 'id'>) => {
    const docId = `del_${Date.now()}`;
    const payload: Delivery = { ...d, id: docId };

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('termos_entrega').insert({
          id: docId,
          colaborador_id: d.employeeId,
          patrimonio_id: d.assetNumber,
          data_entrega: d.deliveryDate,
          employee_name: d.employeeName,
          employee_role: d.employeeRole,
          employee_department: d.employeeDepartment,
          equipment_name: d.equipmentName,
          asset_number: d.assetNumber,
          serial_number: d.serialNumber,
          responsible_user: d.responsibleUser,
          text_content: d.text,
          collaborator_signature: d.collaboratorSignature || null,
          ti_signature: d.tiSignature || null,
          status: d.status,
          uploaded_file_base64: d.uploadedFileBase64 || null,
          uploaded_file_name: d.uploadedFileName || null,
          handover_type: d.handoverType || 'digital',
          observacoes: d.observations || null
        });
        if (error) throw error;

        const { error: errAsset } = await supabase.from('patrimonios').update({
          status: 'Em uso',
          employee_id: d.employeeId,
          employee_name: d.employeeName,
          responsavel: d.employeeName,
          delivery_date: d.deliveryDate
        }).eq('id', d.assetNumber);
        if (errAsset) throw errAsset;

        showToast(`Termo de entrega emitido com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao emitir termo de entrega no Supabase:', err);
        showToast(`Erro ao emitir termo de entrega no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      // Offline fallback
      const updatedDels = [...deliveries, payload];
      localStorage.setItem(LOCAL_STORAGE_DELIVERIES, JSON.stringify(updatedDels));
      setDeliveries(updatedDels);

      const updatedAssets = assets.map((a) =>
        a.assetNumber === d.assetNumber
          ? { ...a, status: 'Em uso' as any, employeeId: d.employeeId, employeeName: d.employeeName }
          : a
      );
      localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedAssets));
      setAssets(updatedAssets);
      showToast(`Termo de entrega emitido localmente!`, 'success');
    }

    // System-wide Audit record
    await logSystemAudit(
      'Entregas',
      `Outorga de equipamento: ${d.equipmentName}`,
      `Termo emitido com assinatura digital. Ativo ${d.assetNumber} atribuído formalmente para ${d.employeeName}.`
    );

    await fetchSupabaseData();
  };

  const handleDeleteDelivery = async (id: string) => {
    const del = deliveries.find((d) => d.id === id);
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('termos_entrega').delete().eq('id', id);
        if (error) throw error;
        if (del?.assetNumber) {
          const { error: errAsset } = await supabase.from('patrimonios').update({
            status: 'Estoque',
            employee_id: null,
            employee_name: null,
            responsavel: null,
            delivery_date: null
          }).eq('id', del.assetNumber);
          if (errAsset) throw errAsset;
        }
        showToast(`Termo de entrega excluído com sucesso do Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao deletar termo de entrega no Supabase:', err);
        showToast(`Erro ao excluir termo de entrega do Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedDels = deliveries.filter((d) => d.id !== id);
      localStorage.setItem(LOCAL_STORAGE_DELIVERIES, JSON.stringify(updatedDels));
      setDeliveries(updatedDels);

      if (del?.assetNumber) {
        const updatedAssets = assets.map((a) =>
          a.assetNumber === del.assetNumber
            ? { ...a, status: 'Estoque' as any, employeeId: '', employeeName: '' }
            : a
        );
        localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedAssets));
        setAssets(updatedAssets);
      }
      showToast(`Termo de entrega excluído localmente!`, 'success');
    }

    await logSystemAudit(
      'Exclusões',
      'Remoção de Termo de Entrega',
      `Termo vinculando ${del?.employeeName || 'N/A'} ao ativo ${del?.assetNumber || 'N/A'} excluído. O equipamento correspondente foi retornado ao estoque.`
    );

    await fetchSupabaseData();
  };

  // Technical Return check-in handler
  const handleRegisterReturn = async (r: Omit<ReturnRecord, 'id'>) => {
    const docId = `ret_${Date.now()}`;
    const payload: ReturnRecord = { ...r, id: docId };

    let newStatus: any = 'Estoque';
    if (r.condition === 'Necessita manutenção') newStatus = 'Manutenção';
    if (r.condition === 'Inutilizado') newStatus = 'Baixado';

    if (isSupabaseConfigured()) {
      try {
        const { error: errInsert } = await supabase.from('devolucoes').insert({
          id: docId,
          asset_number: r.assetNumber,
          asset_name: r.assetName,
          employee_name: r.employeeName,
          return_date: r.returnDate,
          condition: r.condition,
          observations: r.observations,
          responsible_user: r.responsibleUser
        });
        if (errInsert) throw errInsert;

        const { error: errUpdate } = await supabase.from('patrimonios').update({
          status: newStatus,
          employee_id: null,
          employee_name: null,
          responsavel: null,
          delivery_date: null
        }).eq('id', r.assetNumber);
        if (errUpdate) throw errUpdate;

        showToast(`Devolução do ativo registrada com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao registrar devolução no Supabase:', err);
        showToast(`Erro ao registrar devolução no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedReturns = [...returns, payload];
      localStorage.setItem(LOCAL_STORAGE_RETURNS, JSON.stringify(updatedReturns));
      setReturns(updatedReturns);

      const updatedAssets = assets.map((a) =>
        a.assetNumber === r.assetNumber
          ? { ...a, status: newStatus, employeeId: '', employeeName: '' }
          : a
      );
      localStorage.setItem(LOCAL_STORAGE_ASSETS, JSON.stringify(updatedAssets));
      setAssets(updatedAssets);
      showToast(`Devolução registrada localmente!`, 'success');
    }

    // System-wide Audit record
    await logSystemAudit(
      'Devoluções',
      `Devolução de equipamento: ${r.assetName}`,
      `Equipamento tombado ${r.assetNumber} vistoriado como '${r.condition}' e retornado. Observações: ${r.observations}`
    );

    await fetchSupabaseData();
  };

  // User access update handles
  const handleUpdateUserRole = async (targetUid: string, newRole: UserRole, status: 'Ativo' | 'Inativo') => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('users').update({
          role: newRole,
          status: status
        }).eq('id', targetUid);
        if (error) throw error;
        showToast(`Privilégios do usuário alterados com sucesso no Supabase!`, 'success');
      } catch (err: any) {
        console.error('Erro ao atualizar cargo de usuário no Supabase:', err);
        showToast(`Erro ao atualizar cargo de usuário no Supabase: ${err.message || String(err)}`, 'error');
      }
    } else {
      const updatedUsers = allUsers.map((u) => (u.uid === targetUid ? { ...u, role: newRole, status } : u));
      localStorage.setItem(LOCAL_STORAGE_USERS, JSON.stringify(updatedUsers));
      setAllUsers(updatedUsers);
      showToast(`Privilégios atualizados localmente!`, 'success');
    }

    await logSystemAudit(
      'Edições',
      `Controle de privilégios de operador`,
      `Operador UID ${targetUid} readequado para papel: ${newRole}. Estado da conta: ${status}.`
    );

    await fetchSupabaseData();
  };

  // Render Full Application shell
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 transition-colors duration-300 flex">
      {globalNotification && (
        <div className="fixed top-5 right-5 z-[9999] max-w-sm w-full animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`p-4 rounded-xl shadow-2xl border ${
            globalNotification.type === 'success' 
              ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' 
              : 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          } flex items-center justify-between gap-3`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">
                {globalNotification.type === 'success' ? '✅' : '❌'}
              </span>
              <p className="text-xs font-semibold">{globalNotification.message}</p>
            </div>
            <button 
              onClick={() => setGlobalNotification(null)}
              className="text-slate-400 hover:text-text-slate-200 hover:text-slate-600 dark:hover:text-slate-250 font-bold px-1 rounded transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      )}
      
      {/* LEFT NAVIGATION COLUMN: Sidebar */}
      <aside 
        className={`bg-white dark:bg-anora-navy text-slate-900 dark:text-white flex flex-col justify-between shrink-0 border-r border-[#ffe3ee] dark:border-slate-800 hidden md:flex transition-all duration-300 ease-in-out ${
          isSidebarCollapsed ? 'w-20 p-4' : 'w-64 p-6'
        }`}
      >
        <div className="space-y-6">
          {/* Brand header with Toggle Button */}
          <div className={`flex items-center ${isSidebarCollapsed ? 'flex-col gap-4' : 'justify-between'}`}>
            <div className={`flex items-center gap-2 ${isSidebarCollapsed ? 'flex-col text-center' : ''}`}>
              <Logo size={isSidebarCollapsed ? 'sm' : 'md'} showText={false} />
              {!isSidebarCollapsed && (
                <div className="transition-all duration-300">
                  <span className="font-display text-[18px] not-italic no-underline uppercase tracking-wider text-center font-bold text-anora-pink dark:text-white leading-[14px]">Gestão de TI Anora</span>
                  <p className="text-[8px] text-slate-500 dark:text-slate-400 mt-0.5 font-bold">Control Panel v2.6</p>
                </div>
              )}
            </div>
            
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
              title={isSidebarCollapsed ? "Expandir Sidebar" : "Recolher Sidebar"}
            >
              {isSidebarCollapsed ? (
                <ChevronRight className="w-5 h-5 text-anora-pink dark:text-white" />
              ) : (
                <ChevronLeft className="w-5 h-5 text-anora-pink dark:text-white" />
              )}
            </button>
          </div>

          {/* System Control Panel Info */}
          {isSidebarCollapsed ? (
            <div className="group relative flex justify-center py-2">
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </div>
              <span className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-slate-900 border border-slate-750 text-white text-[10px] font-black uppercase rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md">
                Acesso Livre - INTEGRAL SEM LOGIN
              </span>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950/45 rounded-xl border border-slate-200 dark:border-slate-800/80 flex items-center gap-2.5">
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white uppercase">Acesso Livre</p>
                <p className="text-[8px] text-slate-650 dark:text-slate-400 font-mono font-bold tracking-wider">INTEGRAL SEM LOGIN</p>
              </div>
            </div>
          )}

          {/* Sidebar Tabs */}
          <nav className="space-y-1.5 select-none text-xs font-bold text-left">
            {[
              { id: 'dashboard', label: 'Dashboard de TI', icon: LayoutDashboard },
              { id: 'stock', label: 'Estoque de TI', icon: Boxes },
              { id: 'assets', label: 'Patrimônio de TI', icon: Laptop },
              { id: 'deliveries', label: 'Termos de Responsabilidade', icon: FileText },
              { id: 'returns', label: 'Devoluções', icon: RotateCcw },
              { id: 'audits', label: 'Auditoria de Logs', icon: ArrowLeftRight },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center rounded-xl transition text-left group relative cursor-pointer ${
                    isSidebarCollapsed
                      ? 'justify-center p-3 h-11 w-11 mx-auto'
                      : 'gap-3 px-3 py-2.5 text-xs'
                  } ${
                    isActive
                      ? 'bg-anora-pink text-white font-extrabold shadow-md shadow-pink-500/10'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60 font-bold'
                  }`}
                >
                  <Icon className={`${isSidebarCollapsed ? 'w-5 h-5' : 'w-4 h-4'} shrink-0`} />
                  {!isSidebarCollapsed && <span>{tab.label}</span>}
                  {isSidebarCollapsed && (
                    <span className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-slate-950 border border-slate-800 text-white text-[10px] font-black uppercase rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md pointer-events-none">
                      {tab.label}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Reorganized Theme Switcher inside Sidebar at the end of Nav list */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`w-full flex items-center rounded-xl transition text-left group relative mt-4 cursor-pointer ${
                isSidebarCollapsed
                  ? 'justify-center p-3 h-11 w-11 mx-auto'
                  : 'gap-3 px-3 py-2.5 text-xs'
              } text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60 font-bold`}
            >
              {darkMode ? (
                <Sun className={`${isSidebarCollapsed ? 'w-5 h-5' : 'w-4 h-4'} shrink-0 text-amber-500`} />
              ) : (
                <Moon className={`${isSidebarCollapsed ? 'w-5 h-5' : 'w-4 h-4'} shrink-0 text-anora-pink`} />
              )}
              {!isSidebarCollapsed && <span>{darkMode ? 'Tema Claro' : 'Tema Escuro'}</span>}
              {isSidebarCollapsed && (
                <span className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-slate-150 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-[10px] font-black uppercase rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md pointer-events-none">
                  {darkMode ? 'Modo Claro' : 'Modo Escuro'}
                </span>
              )}
            </button>
          </nav>

          {/* Custom PWA Install Block */}
          {showInstallPrompt && (
            isSidebarCollapsed ? (
              <div className="group relative flex justify-center py-2">
                <button
                  onClick={handleInstallClick}
                  className="p-2.5 bg-anora-pink text-white rounded-lg hover:bg-pink-600 transition flex items-center justify-center shadow-md animate-pulse cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
                <span className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-slate-950 border border-slate-800 text-white text-[10px] font-black uppercase rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md pointer-events-none">
                  Instalar Aplicativo de TI
                </span>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 mt-4">
                <div className="flex items-start gap-2">
                  <MonitorDown className="w-5 h-5 text-anora-pink shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <h4 className="text-[10px] uppercase font-extrabold text-slate-800 dark:text-white leading-tight">Instalar Aplicativo</h4>
                    <p className="text-[8px] text-slate-650 dark:text-slate-400 leading-snug font-bold">Tenha acesso rápido direto na sua área de trabalho.</p>
                  </div>
                </div>
                <button
                  onClick={handleInstallClick}
                  className="w-full py-1.5 bg-anora-pink hover:bg-pink-600 text-white text-[9px] uppercase font-black tracking-wider rounded-lg transition text-center flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Baixar no Computador
                </button>
              </div>
            )
          )}
        </div>
      </aside>

      {/* MOBILE DRAWER SIDEBAR (slides from left) */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop overlay */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          
          {/* Drawer Body container */}
          <div className="relative w-64 max-w-[80vw] bg-white dark:bg-anora-navy text-slate-900 dark:text-white flex flex-col justify-between p-5 h-full shadow-2xl border-r border-[#ffe3ee] dark:border-slate-800 z-50 transition-transform duration-300">
            <div className="space-y-6">
              {/* Drawer Brand Header with Close button */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Logo size="md" showText={false} />
                  <div>
                    <span className="font-display text-[16px] not-italic no-underline uppercase tracking-wider font-bold text-anora-pink dark:text-white leading-[14px]">Gestão de TI Anora</span>
                    <p className="text-[8px] text-slate-500 dark:text-slate-400 mt-0.5 font-bold">Control Panel v2.6</p>
                  </div>
                </div>
                
                <button
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Free access info box */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950/45 rounded-xl border border-slate-200 dark:border-slate-800/80 flex items-center gap-2.5">
                <div className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white uppercase">Acesso Livre</p>
                  <p className="text-[8px] text-slate-650 dark:text-slate-400 font-mono font-bold tracking-wider">INTEGRAL SEM LOGIN</p>
                </div>
              </div>

              {/* Navigation links */}
              <nav className="space-y-1.5 select-none text-xs font-bold text-left">
                {[
                  { id: 'dashboard', label: 'Dashboard de TI', icon: LayoutDashboard },
                  { id: 'stock', label: 'Estoque de TI', icon: Boxes },
                  { id: 'assets', label: 'Patrimônio de TI', icon: Laptop },
                  { id: 'deliveries', label: 'Termos de Responsabilidade', icon: FileText },
                  { id: 'returns', label: 'Devoluções', icon: RotateCcw },
                  { id: 'audits', label: 'Auditoria de Logs', icon: ArrowLeftRight },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-anora-pink text-white font-extrabold shadow-md shadow-pink-500/10'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60 font-bold'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}

                {/* Theme Switcher inside Mobile Drawer */}
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition text-left mt-4 text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60 font-medium cursor-pointer"
                >
                  {darkMode ? (
                    <Sun className="w-4 h-4 shrink-0 text-amber-500" />
                  ) : (
                    <Moon className="w-4 h-4 shrink-0 text-anora-pink" />
                  )}
                  <span>{darkMode ? 'Tema Claro' : 'Tema Escuro'}</span>
                </button>
              </nav>

              {/* Custom PWA Install Block on mobile drawer */}
              {showInstallPrompt && (
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 mt-4">
                  <div className="flex items-start gap-2">
                    <MonitorDown className="w-5 h-5 text-anora-pink shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <h4 className="text-[10px] uppercase font-extrabold text-slate-800 dark:text-white leading-tight">Instalar Aplicativo</h4>
                      <p className="text-[8px] text-slate-650 dark:text-slate-400 leading-snug font-bold">Acesse rápido na sua tela inicial.</p>
                    </div>
                  </div>
                  <button
                    onClick={handleInstallClick}
                    className="w-full py-1.5 bg-anora-pink hover:bg-pink-600 text-white text-[9px] uppercase font-black tracking-wider rounded-lg transition text-center flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Baixar no Dispositivo
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CORE CONTENT WORKSPACE COLUMN */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* TOP MOBILE ACTION BAR HEADER */}
        <header className="md:hidden bg-white dark:bg-slate-900 text-slate-805 dark:text-white p-4 flex items-center justify-between select-none border-b border-[#ffe3ee] dark:border-slate-800">
          <div className="flex items-center gap-2">
            {/* Hamburger button to trigger drawers */}
            <button
              onClick={() => setIsMobileDrawerOpen(true)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-white transition-colors cursor-pointer"
              title="Abrir Menu"
            >
              <Menu className="w-5 h-5 text-anora-pink" />
            </button>
            <Logo size="sm" showText={false} />
            <span className="font-mono text-xs uppercase font-extrabold tracking-wider text-anora-pink dark:text-white">Gestão de TI Anora</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {showInstallPrompt && (
              <button
                onClick={handleInstallClick}
                className="p-1 px-1.5 bg-anora-pink hover:bg-pink-600 text-white rounded font-bold uppercase text-[8px] flex items-center gap-1 shrink-0 ml-1 cursor-pointer"
                title="Instalar App"
              >
                <Download className="w-2.5 h-2.5" />
                Baixar
              </button>
            )}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-1 rounded text-slate-800 dark:text-white cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-450" /> : <Moon className="w-4 h-4 text-anora-pink" />}
            </button>

          </div>
        </header>

        {/* MOBILE NAVIGATION BUTTONS SLIDER ROW */}
        <nav className="md:hidden bg-white dark:bg-slate-900 border-b border-[#ffe3ee] dark:border-slate-800 flex overflow-x-auto text-[10px] font-extrabold uppercase select-none p-1.5 shrink-0 gap-1.5 max-w-full">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'dashboard' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('stock')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'stock' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Estoque TI
          </button>
          <button
            onClick={() => setActiveTab('assets')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'assets' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Patrimônio
          </button>
          <button
            onClick={() => setActiveTab('deliveries')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'deliveries' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Termos
          </button>
          <button
            onClick={() => setActiveTab('returns')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'returns' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Devoluções
          </button>
          <button
            onClick={() => setActiveTab('audits')}
            className={`px-3 py-1.5 rounded-md transition shrink-0 ${
              activeTab === 'audits' ? 'bg-anora-pink text-white font-extrabold shadow-sm' : 'text-slate-755 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Auditoria
          </button>
        </nav>

        {/* DYNAMIC SCROLLABLE WORKSPACE CONTAINER */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          
          {/* Seeding database modal cover display */}
          {isSeeding && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm text-center shadow-2xl space-y-4 border border-[#ffe3ee] dark:border-slate-800">
                <Boxes className="w-12 h-12 text-anora-pink mx-auto animate-bounce" />
                <h4 className="font-display font-medium text-slate-900 dark:text-white font-bold text-sm">Fins de Configuração Primeiro Acesso</h4>
                <p className="text-xs text-[#eb127a] leading-relaxed dark:text-slate-400">
                  Estruturando coleções Firestore e populando inventário com ativos de TI, produtos, equipamentos e termos de responsabilidade oficiais da Anora Spaces...
                </p>
                <div className="w-4 h-4 rounded-full border-2 border-pink-100 border-t-anora-pink animate-spin mx-auto mt-2 font-semibold"></div>
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              assets={assets}
              movements={movements}
              deliveries={deliveries}
              onNavigate={(tab) => {
                if (tab === 'Estoque') setActiveTab('stock');
                else if (tab === 'Entregas') setActiveTab('deliveries');
                else if (tab === 'new-delivery') setIsNewDeliveryModalOpen(true);
                else setActiveTab(tab);
              }}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'stock' && (
            <StockView
              products={products}
              role={userProfile.role}
              onAddProduct={handleAddProduct}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDeleteProduct}
              onRegisterMovement={handleRegisterMovement}
            />
          )}

          {activeTab === 'assets' && (
            <AssetView
              assets={assets}
              role={userProfile.role}
              onAddAsset={handleAddAsset}
              onEditAsset={handleEditAsset}
              onDeleteAsset={handleDeleteAsset}
            />
          )}

          {activeTab === 'deliveries' && (
            <DeliveryView
              deliveries={deliveries}
              employees={employees}
              assets={assets}
              role={userProfile.role}
              currentUserEmail={userProfile.email}
              onEmitDelivery={handleEmitDelivery}
              onDeleteDelivery={handleDeleteDelivery}
            />
          )}

          {activeTab === 'returns' && (
            <ReturnView
              returns={returns}
              assets={assets}
              role={userProfile.role}
              currentUserEmail={userProfile.email}
              onRegisterReturn={handleRegisterReturn}
            />
          )}

          {activeTab === 'audits' && <AuditView logs={auditLogs} />}
        </main>
      </div>

      <NewDeliveryModal
        isOpen={isNewDeliveryModalOpen}
        onClose={() => setIsNewDeliveryModalOpen(false)}
        assets={assets}
        employees={employees}
        currentUserEmail={userProfile?.email || ''}
        onEmitDelivery={handleEmitDelivery}
        onAddEmployee={handleAddEmployee}
      />
    </div>
  );
}
