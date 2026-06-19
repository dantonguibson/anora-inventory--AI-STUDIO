export type UserRole = 'Administrador de TI';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  status: 'Ativo' | 'Inativo';
  createdAt: string;
}

export type Sector = 'Infraestrutura' | 'Desenvolvimento' | 'Suporte' | 'Sistemas' | 'Segurança';

export interface Product {
  id: string; // Document ID
  code: string; // Código interno
  name: string;
  category: string;
  sector: Sector;
  quantity: number;
  minStock: number;
  supplier: string;
  location: string;
  createdAt: string;
  notes: string;
}

export type MovementType = 'entrada' | 'saída' | 'ajuste';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  date: string; // ISO String
  notes: string;
  userName: string;
  userEmail: string;
}

export type AssetCategory =
  | 'Hardware'
  | 'Periféricos'
  | 'Rede'
  | 'Telefonia'
  | 'Equipamentos de Infraestrutura'
  | 'Licenças de Software'
  | 'Consumíveis de TI'
  | 'Segurança da Informação'
  | 'Notebooks'
  | 'Monitores'
  | 'Impressoras'
  | 'Acessórios';

export type AssetStatus = 'Em uso' | 'Estoque' | 'Manutenção' | 'Baixado';

export interface Asset {
  assetNumber: string; // e.g. "PAT-001" (unique)
  serialNumber: string;
  name: string;
  category: AssetCategory;
  brand: string;
  model: string;
  acquisitionDate: string; // YYYY-MM-DD
  acquisitionValue: number;
  invoiceUrl?: string; // Base64 or attachment URL
  imageUrl?: string; // Image base64 or attachment URL
  status: AssetStatus;
  employeeId?: string; // ID of collaborator if in use/reserved
  employeeName?: string; // Name of collaborator
  sector: Sector;
  notes: string;
  deliveryDate?: string; // ISO String for delivery date
}

export interface Employee {
  id: string; // CPF or unique ID
  name: string; // Nome completo
  cpf: string;
  email: string; // E-mail corporativo
  role: string; // Cargo
  department: Sector; // Departamento
  admissionDate: string; // YYYY-MM-DD
  status: 'Ativo' | 'Afastado' | 'Rescindido';
}

export interface Delivery {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  employeeDepartment: Sector;
  equipmentName: string;
  assetNumber: string;
  serialNumber: string;
  deliveryDate: string; // ISO
  responsibleUser: string;
  observations: string;
  text: string; // Declaracao ...
  collaboratorSignature?: string; // svg path / base64 or empty
  tiSignature?: string; // svg path / base64 or empty
  status: 'Emitido' | 'Pendente';
  uploadedFileBase64?: string;
  uploadedFileName?: string;
  handoverType?: 'digital' | 'uploaded';
}

export type ReturnCondition = 'Perfeito estado' | 'Pequenos danos' | 'Necessita manutenção' | 'Inutilizado';

export interface ReturnRecord {
  id: string;
  assetNumber: string;
  assetName: string;
  employeeName: string;
  returnDate: string; // ISO
  condition: ReturnCondition;
  observations: string;
  responsibleUser: string;
}

export type AuditCategory = 'Entradas' | 'Saídas' | 'Edições' | 'Exclusões' | 'Entregas' | 'Devoluções';

export interface AuditLog {
  id: string;
  userEmail: string;
  userName: string;
  timestamp: string; // ISO
  ip: string;
  action: string;
  category: AuditCategory;
  details: string;
}
