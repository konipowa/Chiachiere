-- ☕ Colibrì (20 dic 2026): notifica a chi si vede soffiare un cliente (o ci provano) + copia della partita sul server.
-- 1) notifica: trigger su colibri_eventi
create or replace function colibri_eventi_avvisa() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id = auth.uid() then return new; end if;
  perform avvisa_cat(array[new.user_id], '☕ Colibrì Coffee Road', left(new.testo, 180),
    'https://konipowa.github.io/Chiachiere/?apri=gioco:colibri&cerchia=' || new.circle_id, 'colibri-' || new.id, array['turno', 'gioco:colibri']);
  return new;
end $$;
create trigger colibri_eventi_avvisa after insert on colibri_eventi for each row execute function colibri_eventi_avvisa();
-- 2) copia della partita
create table if not exists colibri_partite (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dati jsonb not null,
  aggiornato timestamptz not null default now()
);
alter table colibri_partite enable row level security;
create policy colibri_partite_mia on colibri_partite for all using (user_id = auth.uid()) with check (user_id = auth.uid());
