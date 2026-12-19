-- Colibrì Coffee Road in rete con la chat (19 dic 2026, idea di Kamy). DA ESEGUIRE nella chat di Chiacchiere.
-- Controlla prima che circle_id sia dello stesso tipo di circle_members.circle_id (qui uuid).
-- Niente DROP e niente DELETE: il gioco fa solo insert e update.

create table if not exists colibri_clienti (
  id text primary key,
  circle_id uuid not null,
  def jsonb not null,            -- nome, icona, consumi, diff, inst, pubblico, lotto oppure x/y
  owner uuid,                    -- null = cliente libero
  owner_nome text,               -- nome dell'azienda di chi ce l'ha
  stelle real default 4,         -- come tiene la macchina chi ce l'ha (serve per soffiarlo)
  aggiornato timestamptz default now()
);
create index if not exists colibri_clienti_cerchia on colibri_clienti (circle_id);

create table if not exists colibri_aziende (
  circle_id uuid not null,
  user_id uuid not null,
  nome text not null,
  media real,
  clienti int,
  aggiornato timestamptz default now(),
  primary key (circle_id, user_id)
);

create table if not exists colibri_eventi (
  id bigserial primary key,
  circle_id uuid not null,
  user_id uuid not null,         -- a chi va la notizia
  testo text not null,
  letto boolean default false,
  created_at timestamptz default now()
);

alter table colibri_clienti enable row level security;
alter table colibri_aziende enable row level security;
alter table colibri_eventi enable row level security;

-- chi è nella cerchia vede e gioca la città della cerchia
create policy colibri_clienti_leggi on colibri_clienti for select using (exists (select 1 from circle_members m where m.circle_id = colibri_clienti.circle_id and m.user_id = auth.uid()));
create policy colibri_clienti_nuovi on colibri_clienti for insert with check (exists (select 1 from circle_members m where m.circle_id = colibri_clienti.circle_id and m.user_id = auth.uid()));
create policy colibri_clienti_cambia on colibri_clienti for update using (exists (select 1 from circle_members m where m.circle_id = colibri_clienti.circle_id and m.user_id = auth.uid()));

create policy colibri_aziende_leggi on colibri_aziende for select using (exists (select 1 from circle_members m where m.circle_id = colibri_aziende.circle_id and m.user_id = auth.uid()));
create policy colibri_aziende_mia on colibri_aziende for insert with check (user_id = auth.uid());
create policy colibri_aziende_mia2 on colibri_aziende for update using (user_id = auth.uid());

create policy colibri_eventi_leggi on colibri_eventi for select using (user_id = auth.uid());
create policy colibri_eventi_nuovi on colibri_eventi for insert with check (exists (select 1 from circle_members m where m.circle_id = colibri_eventi.circle_id and m.user_id = auth.uid()));
create policy colibri_eventi_letto on colibri_eventi for update using (user_id = auth.uid());
