-- SCRIPT SQL DE CRIAÇÃO DE TABELAS PARA SUPABASE
-- Execute este script no editor de SQL do seu painel do Supabase.

-- Habilitar a extensão UUID-OSSP para chaves primárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. COLABORADORES
CREATE TABLE IF NOT EXISTS colaboradores (
  id TEXT PRIMARY KEY, -- CPF ou identificador único do funcionário
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  departamento TEXT NOT NULL,
  cargo TEXT NOT NULL,
  admission_date TEXT, -- YYYY-MM-DD
  status TEXT NOT NULL DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Afastado', 'Rescindido')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. PRODUTOS (ESTOQUE)
CREATE TABLE IF NOT EXISTS produtos (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  sector TEXT NOT NULL, -- Setor dono ou responsável
  quantidade INTEGER NOT NULL DEFAULT 0,
  quantidade_minima INTEGER NOT NULL DEFAULT 0,
  supplier TEXT, -- Fornecedor
  localizacao TEXT, -- Ex: 'Armário A - Prateleira 2'
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. PATRIMONIOS (ATIVOS IMOBILIZADOS)
CREATE TABLE IF NOT EXISTS patrimonios (
  id TEXT PRIMARY KEY, -- Geralmente o assetNumber, ex: 'PAT-001'
  numero_patrimonio TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  categoria TEXT NOT NULL,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  numero_serie TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Estoque' CHECK (status IN ('Em uso', 'Estoque', 'Manutenção', 'Baixado')),
  responsavel TEXT, -- Nome completo do colaborador atual
  employee_id TEXT REFERENCES colaboradores(id) ON DELETE SET NULL, -- Chave estrangeira para colaborador_id se em uso
  employee_name TEXT,
  sector TEXT NOT NULL,
  notes TEXT,
  acquisition_date TEXT, -- YYYY-MM-DD
  acquisition_value NUMERIC(12,2) DEFAULT 0.00,
  invoice_url TEXT, -- Arquivo anexado ou URL da nota fiscal
  image_url TEXT, -- Imagem do patrimônio
  delivery_date TEXT, -- ISO do momento de entrega
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. TERMO_ENTREGA (TERMOS DE RESPONSABILIDADE)
CREATE TABLE IF NOT EXISTS termos_entrega (
  id TEXT PRIMARY KEY,
  colaborador_id TEXT REFERENCES colaboradores(id) ON DELETE CASCADE,
  patrimonio_id TEXT REFERENCES patrimonios(id) ON DELETE RESTRICT,
  data_entrega TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  employee_name TEXT NOT NULL,
  employee_role TEXT NOT NULL,
  employee_department TEXT NOT NULL,
  equipment_name TEXT NOT NULL,
  asset_number TEXT NOT NULL,
  serial_number TEXT NOT NULL,
  responsible_user TEXT NOT NULL,
  text_content TEXT, -- Declaração legal do termo
  collaborator_signature TEXT, -- SVG ou base64
  ti_signature TEXT, -- SVG ou base64
  status TEXT NOT NULL DEFAULT 'Emitido' CHECK (status IN ('Emitido', 'Pendente')),
  uploaded_file_base64 TEXT,
  uploaded_file_name TEXT,
  handover_type TEXT DEFAULT 'digital', -- digital ou uploaded
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 5. DEVOLUCOES
CREATE TABLE IF NOT EXISTS devolucoes (
  id TEXT PRIMARY KEY,
  asset_number TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  return_date TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  condition TEXT NOT NULL CHECK (condition IN ('Perfeito estado', 'Pequenos danos', 'Necessita manutenção', 'Inutilizado')),
  observations TEXT,
  responsible_user TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. MOVIMENTACOES_ESTOQUE
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('entrada', 'saída', 'ajuste')),
  quantity INTEGER NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  notes TEXT,
  user_name TEXT,
  user_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 7. AUDITORIA_LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_email TEXT,
  user_name TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  ip TEXT,
  action TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Entradas', 'Saídas', 'Edições', 'Exclusões', 'Entregas', 'Devoluções')),
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 8. OPERADORES (USERS CORRESPONDENTES)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'Administrador de TI',
  status TEXT NOT NULL DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Inativo')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- CONFIGURAÇÃO DE SEGURANÇA: ROW LEVEL SECURITY (RLS)
-- Como a aplicação lida com painel de controle administrativo compartilhado, 
-- criamos políticas públicas básicas para todas as tabelas, que podem ser refinadas para usuários autenticados mais tarde.

ALTER TABLE colaboradores ENABLE ROW LEVEL SECURITY;
ALTER TABLE produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE patrimonios ENABLE ROW LEVEL SECURITY;
ALTER TABLE termos_entrega ENABLE ROW LEVEL SECURITY;
ALTER TABLE devolucoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Exemplo de políticas permissivas para livre desenvolvimento/operação pelo painel
CREATE POLICY "Acesso público colaboradores" ON colaboradores FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público produtos" ON produtos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público patrimonios" ON patrimonios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público termos_entrega" ON termos_entrega FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público devolucoes" ON devolucoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público stock_movements" ON stock_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público audit_logs" ON audit_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público users" ON users FOR ALL USING (true) WITH CHECK (true);
