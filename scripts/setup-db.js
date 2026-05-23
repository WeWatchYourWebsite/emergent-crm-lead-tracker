// One-time DB schema setup via Supabase Postgres direct connection
const { Client } = require('pg');
require('dotenv').config({ path: __dirname + '/../.env' });

const PROJECT_REF = 'cpvpoubcowgulqoaldkg';
const PASSWORD = process.env.SUPABASE_DB_PASSWORD;

// Try multiple connection strings (direct + pooler regions)
const regions = ['us-east-1','us-east-2','us-west-1','us-west-2','eu-central-1','eu-west-1','eu-west-2','eu-west-3','eu-north-1','ap-south-1','ap-southeast-1','ap-southeast-2','ap-northeast-1','ap-northeast-2','sa-east-1','ca-central-1'];
const candidates = [];
for (const prefix of ['aws-1','aws-0']) {
  for (const r of regions) {
    candidates.push(`postgresql://postgres.${PROJECT_REF}:${PASSWORD}@${prefix}-${r}.pooler.supabase.com:6543/postgres`);
  }
}

const SQL = `
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'rep' check (role in ('rep', 'manager')),
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  company text,
  follow_up_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists leads_owner_idx on public.leads(owner_id);
create index if not exists leads_name_idx on public.leads using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(email,'')));
create index if not exists notes_lead_idx on public.notes(lead_id);

-- Enforcement happens in the API layer using service role; disable RLS for simplicity
alter table public.profiles disable row level security;
alter table public.leads disable row level security;
alter table public.notes disable row level security;
`;

(async () => {
  for (const conn of candidates) {
    const client = new Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
    try {
      console.log('Trying:', conn.replace(PASSWORD, '***'));
      await client.connect();
      console.log('Connected!');
      await client.query(SQL);
      console.log('Schema created successfully.');
      await client.end();
      process.exit(0);
    } catch (e) {
      console.log('Failed:', e.message);
      try { await client.end(); } catch (_) {}
    }
  }
  console.error('All connection attempts failed.');
  process.exit(1);
})();
