# Configuração do Supabase

Para que o banco de dados funcione corretamente, você precisa criar a tabela de questões no seu projeto do Supabase.

## 1. Criar a Tabela de Questões

Vá até o **SQL Editor** no painel do Supabase e execute o seguinte comando:

```sql
-- Criar a tabela de questões
create table public.questions (
  id uuid default gen_random_uuid() primary key,
  text text not null,
  options text[] not null,
  correct_answer smallint not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Criar a tabela de participantes
create table public.participants (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null,
  members text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar Row Level Security (RLS)
alter table public.questions enable row level security;
alter table public.participants enable row level security;

-- Criar política para leitura pública
create policy "Permitir leitura pública questões" on public.questions for select using (true);
create policy "Permitir leitura pública participantes" on public.participants for select using (true);

-- Criar política para tudo para anon
create policy "Permitir tudo para anon questões" on public.questions for all using (true) with check (true);
create policy "Permitir tudo para anon participantes" on public.participants for all using (true) with check (true);
```

## 2. Configurar Variáveis de Ambiente

No AI Studio, vá em **Settings** e adicione as seguintes chaves:

- `VITE_SUPABASE_URL`: A URL do seu projeto Supabase (ex: `https://xyz.supabase.co`)
- `VITE_SUPABASE_ANON_KEY`: A chave anônima (anon key) do seu projeto.

---

# Orientação para GitHub

Para levar seu projeto para o GitHub e manter as atualizações:

1. **Exportar o Código**: No menu de configurações do AI Studio, escolha "Export to ZIP" ou "Export to GitHub".
2. **Criar Repositório**: Se exportou como ZIP, extraia os arquivos e use os comandos:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/seu-usuario/seu-repositorio.git
   git push -u origin main
   ```
3. **Hospedagem**: Você pode hospedar o frontend gratuitamente no **Vercel** ou **Netlify**. Eles se conectam ao seu GitHub e atualizam o site automaticamente a cada "push".
4. **Integração Supabase**: Como o banco de dados está no Supabase, qualquer mudança que você fizer no painel administrativo do app (adicionar/remover questões) será refletida instantaneamente para todos os usuários, sem precisar atualizar o código no GitHub.
