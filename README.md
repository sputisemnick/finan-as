# Orbit Finance · versão web

Projeto em **HTML + CSS + JavaScript + React** usando **Vite**.

## O que já foi desenvolvido

- layout mais moderno e tech
- tema **dia/noite**
- login e cadastro
- modo local com `localStorage`
- estrutura pronta para banco com **Supabase**
- cadastro de cartões com:
  - nome
  - banco
  - titular
  - tipo
  - limite
  - valor em uso
  - **dia do vencimento**
  - **dia do fechamento**
  - **data de vencimento específica opcional**

## Rodar localmente

```bash
npm install
npm run dev
```

## Publicar na web

### Opção recomendada: GitHub + Vercel

1. Crie um repositório no GitHub.
2. Envie estes arquivos para o repositório.
3. No Vercel, importe o projeto pelo GitHub.
4. Adicione as variáveis:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

5. Faça o deploy.

## Configuração do Supabase

Crie estas tabelas:

```sql
create table if not exists profiles (
  id uuid primary key,
  email text
);

create table if not exists cards (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  bank text not null,
  owner text not null,
  type text not null,
  limit_amount numeric default 0,
  used_amount numeric default 0,
  due_day int default 0,
  closing_day int default 0,
  due_date date,
  created_at timestamptz default now()
);

create table if not exists expenses (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  "desc" text not null,
  amount numeric not null,
  cat text not null,
  type text not null,
  owner text not null,
  date date not null,
  recurring boolean default false,
  created_at timestamptz default now()
);

create table if not exists incomes (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  "desc" text not null,
  amount numeric not null,
  cat text not null,
  owner text not null,
  date date not null,
  recurring boolean default false,
  created_at timestamptz default now()
);

create table if not exists reserves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goal_amount numeric default 0,
  current_amount numeric default 0,
  created_at timestamptz default now()
);
```

### Policies iniciais

Ative RLS e crie policies por `auth.uid() = user_id` nas tabelas com `user_id`.

Exemplo:

```sql
alter table cards enable row level security;
create policy "cards_select_own" on cards for select using (auth.uid() = user_id);
create policy "cards_insert_own" on cards for insert with check (auth.uid() = user_id);
create policy "cards_update_own" on cards for update using (auth.uid() = user_id);
create policy "cards_delete_own" on cards for delete using (auth.uid() = user_id);
```

Repita a mesma lógica em `expenses`, `incomes` e `reserves`.

## Observação

Sem Supabase configurado, o projeto funciona em modo local para você testar layout e navegação.
