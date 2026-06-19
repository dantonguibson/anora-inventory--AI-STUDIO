import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Product, Asset, Employee, AuditLog, UserProfile } from '../types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod_1",
    code: "EST-0101",
    name: "Mouse Sem Fio Dell",
    category: "Periféricos",
    sector: "Suporte",
    quantity: 15,
    minStock: 5,
    supplier: "Dell Brasil",
    location: "Armário A - Prateleira 2",
    createdAt: "2026-03-10T10:00:00Z",
    notes: "Utilizado para novas admissões e reposição."
  },
  {
    id: "prod_2",
    code: "EST-0102",
    name: "Teclado Mecânico Logitech K380",
    category: "Periféricos",
    sector: "Suporte",
    quantity: 8,
    minStock: 4,
    supplier: "Logitech Store",
    location: "Armário A - Prateleira 3",
    createdAt: "2026-03-15T14:30:00Z",
    notes: "Teclado bluetooth compacto."
  },
  {
    id: "prod_3",
    code: "EST-0103",
    name: "Headset USB Jabra Evolve 20",
    category: "Acessórios",
    sector: "Suporte",
    quantity: 12,
    minStock: 5,
    supplier: "Jabra Store",
    location: "Armário A - Prateleira 4",
    createdAt: "2026-04-01T09:00:00Z",
    notes: "Headsets para equipe de suporte telefônico."
  },
  {
    id: "prod_4",
    code: "EST-0104",
    name: "Notebook Dell Latitude 3440",
    category: "Notebooks",
    sector: "Desenvolvimento",
    quantity: 4,
    minStock: 2,
    supplier: "Dell Brasil",
    location: "Armário B - Prateleira 1",
    createdAt: "2026-05-10T11:00:00Z",
    notes: "Equipamento padrão de novas contratações."
  },
  {
    id: "prod_5",
    code: "EST-0105",
    name: "Monitor 24\" Dell P2422H",
    category: "Monitores",
    sector: "Desenvolvimento",
    quantity: 3,
    minStock: 5, // Below minimum stock!
    supplier: "Dell Brasil",
    location: "Armário B - Prateleira 2",
    createdAt: "2026-05-12T14:00:00Z",
    notes: "Monitores padrão para estações de trabalho."
  },
  {
    id: "prod_6",
    code: "EST-0201",
    name: "Switch Cisco Catalyst 24 Portas",
    category: "Rede",
    sector: "Infraestrutura",
    quantity: 2,
    minStock: 1,
    supplier: "Cisco Partner",
    location: "Sala de Servidores - Rack 1",
    createdAt: "2026-05-15T09:00:00Z",
    notes: "Switch de distribuição gigabit."
  },
  {
    id: "prod_7",
    code: "EST-0202",
    name: "Access Point Ubiquiti UniFi AP AC Pro",
    category: "Rede",
    sector: "Infraestrutura",
    quantity: 5,
    minStock: 2,
    supplier: "Ubiquiti Store",
    location: "Sala de TI - Armário C",
    createdAt: "2026-05-16T11:20:00Z",
    notes: "Access points de alta performance."
  },
  {
    id: "prod_8",
    code: "EST-0301",
    name: "Telefone IP Yealink T31P",
    category: "Telefonia",
    sector: "Suporte",
    quantity: 10,
    minStock: 3,
    supplier: "Yealink Store",
    location: "Sala de TI - Caixa 2",
    createdAt: "2026-05-20T10:00:00Z",
    notes: "Aparelhos IP para ramais internos."
  },
  {
    id: "prod_9",
    code: "EST-0302",
    name: "Cabo de Rede Cat6 Furukawa (305m)",
    category: "Consumíveis de TI",
    sector: "Infraestrutura",
    quantity: 3,
    minStock: 1,
    supplier: "Furukawa Store",
    location: "Depósito TI",
    createdAt: "2026-05-22T08:30:00Z",
    notes: "Bobina de cabos Cat6 para cabeamento estruturado."
  },
  {
    id: "prod_10",
    code: "EST-0401",
    name: "SSD Kingston A400 480GB SATA",
    category: "Hardware",
    sector: "Suporte",
    quantity: 15,
    minStock: 5,
    supplier: "Kingston Store",
    location: "Armário A - Prateleira 5",
    createdAt: "2026-05-25T14:00:00Z",
    notes: "SSDs para upgrade de máquinas antigas."
  },
  {
    id: "prod_11",
    code: "EST-0402",
    name: "HD Externo Seagate Expansion 2TB",
    category: "Hardware",
    sector: "Suporte",
    quantity: 7,
    minStock: 2,
    supplier: "Seagate Store",
    location: "Armário A - Prateleira 5",
    createdAt: "2026-05-26T16:00:00Z",
    notes: "Armazenamento portátil de backups."
  },
  {
    id: "prod_12",
    code: "EST-0501",
    name: "Toner HP CF258A Preto",
    category: "Consumíveis de TI",
    sector: "Suporte",
    quantity: 4,
    minStock: 3,
    supplier: "HP Store",
    location: "Armário D - Insumos",
    createdAt: "2026-05-28T09:00:00Z",
    notes: "Toner de reposição para impressora HP M404."
  },
  {
    id: "prod_13",
    code: "EST-0601",
    name: "Impressora HP LaserJet M404dn",
    category: "Impressoras",
    sector: "Suporte",
    quantity: 1,
    minStock: 1,
    supplier: "HP Store",
    location: "Suporte TI - Bancada",
    createdAt: "2026-05-30T11:00:00Z",
    notes: "Impressora a laser compacta para estoque corporativo."
  },
  {
    id: "prod_14",
    code: "EST-0701",
    name: "Dock Station Dell WD19S USB-C",
    category: "Acessórios",
    sector: "Suporte",
    quantity: 6,
    minStock: 2,
    supplier: "Dell Brasil",
    location: "Armário B - Prateleira 4",
    createdAt: "2026-06-01T14:00:00Z",
    notes: "Docking stations para conexões rápidas de notebook."
  },
  {
    id: "prod_15",
    code: "EST-0801",
    name: "Licenças Microsoft 365 Standard",
    category: "Licenças de Software",
    sector: "Sistemas",
    quantity: 40,
    minStock: 10,
    supplier: "Microsoft Cloud Partner",
    location: "Console Nuvem",
    createdAt: "2026-06-05T10:00:00Z",
    notes: "Ativações de licença para novos funcionários."
  }
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "emp_1",
    name: "Rodrigo Alencar Silveira",
    cpf: "123.456.789-00",
    email: "rodrigo.silveira@anoraspaces.com",
    role: "Programador Sênior",
    department: "Desenvolvimento",
    admissionDate: "2025-01-15",
    status: "Ativo"
  },
  {
    id: "emp_2",
    name: "Mariana Costa Neves",
    cpf: "987.654.321-11",
    email: "mariana.neves@anoraspaces.com",
    role: "Analista de Redes",
    department: "Infraestrutura",
    admissionDate: "2024-06-10",
    status: "Ativo"
  },
  {
    id: "emp_3",
    name: "Carlos Eduardo Mendes",
    cpf: "456.789.123-22",
    email: "carlos.mendes@anoraspaces.com",
    role: "Analista de Suporte de TI",
    department: "Suporte",
    admissionDate: "2026-02-01",
    status: "Ativo"
  }
];

export const INITIAL_ASSETS: Asset[] = [
  {
    assetNumber: "PAT-001",
    serialNumber: "C02F23DFMD6M",
    name: "Notebook Dell Latitude 3440",
    category: "Notebooks",
    brand: "Dell",
    model: "Latitude 3440 14\"",
    acquisitionDate: "2025-02-10",
    acquisitionValue: 8500,
    status: "Em uso",
    employeeId: "emp_1",
    employeeName: "Rodrigo Alencar Silveira",
    sector: "Desenvolvimento",
    deliveryDate: "2025-02-12",
    notes: "Equipamento principal de desenvolvimento."
  },
  {
    assetNumber: "PAT-002",
    serialNumber: "MXL20340FX",
    name: "Monitor 24\" Dell P2422H",
    category: "Monitores",
    brand: "Dell",
    model: "P2422H",
    acquisitionDate: "2025-03-05",
    acquisitionValue: 1800,
    status: "Em uso",
    employeeId: "emp_1",
    employeeName: "Rodrigo Alencar Silveira",
    sector: "Desenvolvimento",
    deliveryDate: "2025-03-06",
    notes: "Monitor secundário para estação de trabalho."
  },
  {
    assetNumber: "PAT-003",
    serialNumber: "SN-C2960X-24",
    name: "Switch Cisco Catalyst 24P",
    category: "Rede",
    brand: "Cisco",
    model: "Catalyst 2960-X",
    acquisitionDate: "2025-04-12",
    acquisitionValue: 9500,
    status: "Estoque",
    sector: "Infraestrutura",
    notes: "Switch gigabit na sala de cabeamento de rede."
  },
  {
    assetNumber: "PAT-004",
    serialNumber: "SN-K99238A",
    name: "Impressora HP LaserJet M404dn",
    category: "Impressoras",
    brand: "HP",
    model: "M404dn",
    acquisitionDate: "2026-01-20",
    acquisitionValue: 2455,
    status: "Manutenção",
    sector: "Suporte",
    notes: "Faturamento e atolamentos sob diagnóstico de cilindro."
  },
  {
    assetNumber: "PAT-005",
    serialNumber: "SZ-AP-AC-PRO",
    name: "Access Point UniFi AP AC Pro",
    category: "Rede",
    brand: "Ubiquiti",
    model: "AP AC Pro",
    acquisitionDate: "2024-11-15",
    acquisitionValue: 1300,
    status: "Estoque",
    sector: "Infraestrutura",
    notes: "Instalado no teto do segundo andar como redundância."
  }
];

export const INITIAL_AUDIT: AuditLog[] = [
  {
    id: "log_1",
    userEmail: "danton@anoraspaces.com",
    userName: "Danton",
    timestamp: "2026-06-10T10:00:00Z",
    ip: "192.168.1.15",
    category: "Entradas",
    action: "Cadastro inicial de lote de mouses",
    details: "Produto 'Mouse Sem Fio Dell' cadastrado com 15 itens."
  },
  {
    id: "log_2",
    userEmail: "danton@anoraspaces.com",
    userName: "Danton",
    timestamp: "2026-06-10T11:15:00Z",
    ip: "192.168.1.15",
    category: "Entregas",
    action: "Entrega de Notebook Dell Latitude",
    details: "Notebook (PAT-001) entregue para o colaborador Rodrigo Alencar Silveira. Termo gerado com sucesso."
  }
];

export const INITIAL_MOVEMENTS = [
  {
    id: "mov_1",
    productId: "prod_1",
    componentId: "mov_1",
    productName: "Mouse Sem Fio Dell",
    type: "entrada",
    quantity: 15,
    date: "2026-06-10T10:00:00Z",
    notes: "Entrada de lote inicial para novos colaboradores.",
    userName: "System Seeder",
    userEmail: "sistema@anoraspaces.com"
  },
  {
    id: "mov_2",
    productId: "prod_2",
    productName: "Teclado Mecânico Logitech K380",
    type: "entrada",
    quantity: 8,
    date: "2026-06-10T10:30:00Z",
    notes: "Lote recebido do fornecedor Logitech Store.",
    userName: "System Seeder",
    userEmail: "sistema@anoraspaces.com"
  }
];

export async function isDatabaseEmpty(): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  try {
    const { data, error } = await supabase.from('produtos').select('id').limit(1);
    if (error) throw error;
    return !data || data.length === 0;
  } catch (err) {
    console.error('isDatabaseEmpty error:', err);
    return true;
  }
}

export async function resetAndSeedDatabase(currentUserEmail: string) {
  if (!isSupabaseConfigured()) return;
  
  const tables = ['termos_entrega', 'patrimonios', 'colaboradores', 'produtos', 'devolucoes', 'stock_movements', 'audit_logs', 'users'];
  for (const table of tables) {
    try {
      await supabase.from(table).delete().neq('id', 'placeholder-value-to-delete-all');
    } catch (e) {
      console.error(`Erro ao limpar tabela ${table}:`, e);
    }
  }

  try {
    // Seed Colaboradores
    const mappedEmployees = INITIAL_EMPLOYEES.map(emp => ({
      id: emp.id,
      nome: emp.name,
      email: emp.email,
      departamento: emp.department,
      cargo: emp.role,
      admission_date: emp.admissionDate,
      status: emp.status
    }));
    await supabase.from('colaboradores').insert(mappedEmployees);

    // Seed Produtos
    const mappedProducts = INITIAL_PRODUCTS.map(prod => ({
      id: prod.id,
      code: prod.code,
      nome: prod.name,
      categoria: prod.category,
      sector: prod.sector,
      quantidade: prod.quantity,
      quantidade_minima: prod.minStock,
      supplier: prod.supplier,
      localizacao: prod.location,
      observacoes: prod.notes
    }));
    await supabase.from('produtos').insert(mappedProducts);

    // Seed Patrimônios
    const mappedAssets = INITIAL_ASSETS.map(ast => ({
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
    }));
    await supabase.from('patrimonios').insert(mappedAssets);

    // Seed Audit Logs
    const mappedAudits = INITIAL_AUDIT.map(log => ({
      id: log.id,
      user_email: log.userEmail,
      user_name: log.userName,
      timestamp: log.timestamp,
      ip: log.ip,
      action: log.action,
      category: log.category,
      details: log.details
    }));
    await supabase.from('audit_logs').insert(mappedAudits);

    // Seed Stock Movements
    const mappedMovements = INITIAL_MOVEMENTS.map(mov => ({
      id: mov.id,
      product_id: mov.productId,
      product_name: mov.productName,
      type: mov.type,
      quantity: mov.quantity,
      date: mov.date,
      notes: mov.notes,
      user_name: mov.userName,
      user_email: mov.userEmail
    }));
    await supabase.from('stock_movements').insert(mappedMovements);

    // Seed User Profile
    const adminProfile = {
      id: 'mock_admin_uid',
      email: currentUserEmail || "danton@anoraspaces.com",
      name: "Danton",
      role: "Administrador de TI",
      status: "Ativo"
    };
    await supabase.from('users').insert(adminProfile);
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

export async function seedDatabase(currentUserEmail: string) {
  await resetAndSeedDatabase(currentUserEmail);
}
