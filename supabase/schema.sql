-- Ndakaru : schéma de la base (Supabase / PostgreSQL)
-- Aucun message n'est stocké : ils passent par Supabase Realtime (broadcast).
-- Toutes les tables sont fermées (RLS sans règle) : l'accès passe uniquement
-- par les fonctions ci-dessous.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tables ----------
create table public.appareils (
  hash text primary key,
  ip_hash text,
  vu_le timestamptz not null default now()
);

create table public.presence (
  hash text primary key,
  ville text,
  vu_le timestamptz not null default now()
);
create index on public.presence (vu_le);

create table public.attente (
  hash text primary key,
  genre text not null check (genre in ('homme','femme')),
  cherche text not null check (cherche in ('homme','femme','tous')),
  ville text not null,
  portee text not null check (portee in ('ville','senegal')),
  interets text[] not null default '{}',
  depuis timestamptz not null default now(),
  vu_le timestamptz not null default now(),
  salon uuid,
  partenaire_genre text,
  partenaire_ville text,
  communs text[]
);
create index on public.attente (salon);

create table public.salons (
  id uuid primary key,
  a_hash text not null,
  b_hash text not null,
  debut timestamptz not null default now()
);
create index on public.salons (a_hash, debut);
create index on public.salons (b_hash, debut);

create table public.signalements (
  id bigint generated always as identity primary key,
  salon uuid,
  auteur_hash text,
  cible_hash text,
  cible_ip text,
  motif text not null,
  transcription jsonb,
  statut text not null default 'nouveau' check (statut in ('nouveau','exclu','classe')),
  cree timestamptz not null default now()
);
create index on public.signalements (cible_hash, cree);

create table public.avis (
  salon uuid not null,
  auteur_hash text not null,
  cible_hash text,
  valeur smallint not null check (valeur in (-1, 1)),
  cree timestamptz not null default now(),
  primary key (salon, auteur_hash)
);

create table public.exclusions (
  id bigint generated always as identity primary key,
  hash text,
  ip_hash text,
  jusqu_a timestamptz not null,
  motif text,
  cree timestamptz not null default now()
);
create index on public.exclusions (hash);
create index on public.exclusions (ip_hash);

create table public.moderateurs (
  email text primary key
);

alter table public.appareils enable row level security;
alter table public.presence enable row level security;
alter table public.attente enable row level security;
alter table public.salons enable row level security;
alter table public.signalements enable row level security;
alter table public.avis enable row level security;
alter table public.exclusions enable row level security;
alter table public.moderateurs enable row level security;

-- ---------- Outils internes ----------
create or replace function public._h(p text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(p, 'sha256'), 'hex')
$$;

create or replace function public._ip() returns text
language plpgsql stable set search_path = public, extensions as $$
declare h json; ip text;
begin
  begin
    h := current_setting('request.headers', true)::json;
  exception when others then
    h := null;
  end;
  ip := coalesce(split_part(h->>'x-forwarded-for', ',', 1), h->>'cf-connecting-ip', '');
  if ip = '' then return null; end if;
  return encode(extensions.digest('ndk-ip-' || trim(ip), 'sha256'), 'hex');
end $$;

create or replace function public._verifier_jeton(p_token text) returns text
language plpgsql immutable set search_path = public as $$
begin
  if p_token is null or length(p_token) < 32 or length(p_token) > 128 then
    raise exception 'jeton invalide';
  end if;
  return public._h(p_token);
end $$;

create or replace function public._est_exclu(p_hash text, p_ip text) returns timestamptz
language sql stable set search_path = public as $$
  select max(jusqu_a) from public.exclusions
  where jusqu_a > now() and (hash = p_hash or (p_ip is not null and ip_hash = p_ip))
$$;

-- ---------- Fonctions publiques ----------

-- Entrer dans la file et chercher quelqu'un tout de suite
create or replace function public.rejoindre(
  p_token text, p_genre text, p_cherche text, p_ville text, p_portee text, p_interets text[]
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h text := public._verifier_jeton(p_token);
  ip text := public._ip();
  ex timestamptz;
  w public.attente%rowtype;
  sid uuid;
  com text[];
  nb int;
begin
  if p_genre not in ('homme','femme') or p_cherche not in ('homme','femme','tous') or p_portee not in ('ville','senegal') then
    raise exception 'paramètres invalides';
  end if;
  p_interets := coalesce(p_interets[1:5], '{}');

  insert into public.appareils(hash, ip_hash, vu_le) values (h, ip, now())
  on conflict (hash) do update set ip_hash = coalesce(excluded.ip_hash, appareils.ip_hash), vu_le = now();

  ex := public._est_exclu(h, ip);
  if ex is not null then
    delete from public.attente where hash = h;
    return jsonb_build_object('statut', 'exclu', 'jusqu_a', ex);
  end if;

  select count(*) into nb from public.salons
  where (a_hash = h or b_hash = h) and debut > now() - interval '1 hour';
  if nb >= 150 then
    return jsonb_build_object('statut', 'limite');
  end if;

  insert into public.presence(hash, ville, vu_le) values (h, p_ville, now())
  on conflict (hash) do update set ville = excluded.ville, vu_le = now();

  -- ménage : personnes qui ne répondent plus
  delete from public.attente where salon is null and vu_le < now() - interval '20 seconds';
  delete from public.attente where salon is not null and vu_le < now() - interval '2 minutes';
  delete from public.attente where hash = h;

  select a.* into w from public.attente a
  where a.hash <> h
    and a.salon is null
    and (p_cherche = 'tous' or a.genre = p_cherche)
    and (a.cherche = 'tous' or a.cherche = p_genre)
    and (p_portee = 'senegal' or a.ville = p_ville)
    and (a.portee = 'senegal' or a.ville = p_ville)
    and not exists (
      select 1 from public.salons s
      where s.debut > now() - interval '3 minutes'
        and ((s.a_hash = h and s.b_hash = a.hash) or (s.b_hash = h and s.a_hash = a.hash))
    )
  order by
    cardinality(array(select unnest(a.interets) intersect select unnest(p_interets))) desc,
    (a.ville = p_ville) desc,
    a.depuis asc
  limit 1
  for update skip locked;

  if found then
    sid := gen_random_uuid();
    com := array(select unnest(w.interets) intersect select unnest(p_interets));
    insert into public.salons(id, a_hash, b_hash) values (sid, w.hash, h);
    update public.attente
      set salon = sid, partenaire_genre = p_genre, partenaire_ville = p_ville, communs = com, vu_le = now()
      where hash = w.hash;
    return jsonb_build_object(
      'statut', 'trouve', 'salon', sid, 'role', 'b',
      'partenaire', jsonb_build_object('genre', w.genre, 'ville', w.ville),
      'communs', to_jsonb(com));
  end if;

  insert into public.attente(hash, genre, cherche, ville, portee, interets)
  values (h, p_genre, p_cherche, p_ville, p_portee, p_interets);
  return jsonb_build_object('statut', 'attente');
end $$;

-- Savoir si quelqu'un nous a trouvés (appelé toutes les 1,5 s pendant l'attente)
create or replace function public.etat(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h text := public._verifier_jeton(p_token);
  w public.attente%rowtype;
begin
  update public.presence set vu_le = now() where hash = h;
  select * into w from public.attente where hash = h;
  if not found then
    return jsonb_build_object('statut', 'aucun');
  end if;
  if w.salon is not null then
    delete from public.attente where hash = h;
    return jsonb_build_object(
      'statut', 'trouve', 'salon', w.salon, 'role', 'a',
      'partenaire', jsonb_build_object('genre', w.partenaire_genre, 'ville', w.partenaire_ville),
      'communs', to_jsonb(coalesce(w.communs, '{}')));
  end if;
  update public.attente set vu_le = now() where hash = h;
  return jsonb_build_object('statut', 'attente');
end $$;

create or replace function public.quitter_file(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from public.attente where hash = public._verifier_jeton(p_token)
$$;

-- Signal de présence pendant une discussion (toutes les 30 s)
create or replace function public.ping(p_token text, p_ville text) returns void
language sql security definer set search_path = public as $$
  insert into public.presence(hash, ville, vu_le) values (public._verifier_jeton(p_token), p_ville, now())
  on conflict (hash) do update set ville = excluded.ville, vu_le = now()
$$;

-- Nombre de personnes en ligne (dernières 90 secondes)
create or replace function public.en_ligne(p_ville text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total', (select count(*) from public.presence where vu_le > now() - interval '90 seconds'),
    'ville', (select count(*) from public.presence where vu_le > now() - interval '90 seconds' and ville = p_ville))
$$;

-- Avis 👍 / 👎 en fin de discussion
create or replace function public.donner_avis(p_token text, p_salon uuid, p_valeur int) returns void
language plpgsql security definer set search_path = public as $$
declare
  h text := public._verifier_jeton(p_token);
  s public.salons%rowtype;
begin
  select * into s from public.salons where id = p_salon and (a_hash = h or b_hash = h);
  if not found or p_valeur not in (-1, 1) then return; end if;
  insert into public.avis(salon, auteur_hash, cible_hash, valeur)
  values (p_salon, h, case when s.a_hash = h then s.b_hash else s.a_hash end, p_valeur)
  on conflict (salon, auteur_hash) do update set valeur = excluded.valeur;
end $$;

-- Signalement : seule la discussion signalée est conservée (30 jours)
create or replace function public.signaler(p_token text, p_salon uuid, p_motif text, p_transcription jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h text := public._verifier_jeton(p_token);
  s public.salons%rowtype;
  cible text;
  cip text;
  nb int;
  deja int;
begin
  select * into s from public.salons where id = p_salon and (a_hash = h or b_hash = h);
  if not found then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from public.signalements where salon = p_salon and auteur_hash = h) then
    return jsonb_build_object('ok', true);
  end if;
  cible := case when s.a_hash = h then s.b_hash else s.a_hash end;
  select ip_hash into cip from public.appareils where hash = cible;

  insert into public.signalements(salon, auteur_hash, cible_hash, cible_ip, motif, transcription)
  values (p_salon, h, cible, cip, left(coalesce(p_motif, 'autre'), 40),
          case when jsonb_typeof(p_transcription) = 'array' then p_transcription else '[]'::jsonb end);

  select count(distinct auteur_hash) into nb from public.signalements
  where cible_hash = cible and cree > now() - interval '24 hours';
  select count(*) into deja from public.exclusions where hash = cible and cree > now() - interval '30 days';

  if p_motif = 'mineur' or nb >= 3 then
    insert into public.exclusions(hash, ip_hash, jusqu_a, motif)
    values (cible, cip,
            now() + case when deja > 0 then interval '7 days' else interval '24 hours' end,
            case when p_motif = 'mineur' then 'signalement mineur' else nb || ' signalements en 24 h' end);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Modération (comptes Supabase listés dans « moderateurs ») ----------
create or replace function public._est_moderateur() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.moderateurs where lower(email) = lower(auth.jwt()->>'email'))
$$;

create or replace function public.mod_liste(p_statut text default 'nouveau') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._est_moderateur() then raise exception 'accès refusé'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id, 'motif', s.motif, 'cree', s.cree, 'statut', s.statut,
      'transcription', s.transcription,
      'nb_contre_cible', (select count(*) from public.signalements x where x.cible_hash = s.cible_hash),
      'exclu_jusqu_a', (select max(jusqu_a) from public.exclusions e where e.hash = s.cible_hash and e.jusqu_a > now())
    ) order by s.cree desc)
    from public.signalements s where s.statut = p_statut and s.cree > now() - interval '30 days'
  ), '[]'::jsonb);
end $$;

create or replace function public.mod_traiter(p_id bigint, p_action text, p_jours int default 7) returns void
language plpgsql security definer set search_path = public as $$
declare s public.signalements%rowtype;
begin
  if not public._est_moderateur() then raise exception 'accès refusé'; end if;
  select * into s from public.signalements where id = p_id;
  if not found then return; end if;
  if p_action = 'exclure' then
    insert into public.exclusions(hash, ip_hash, jusqu_a, motif)
    values (s.cible_hash, s.cible_ip, now() + make_interval(days => greatest(1, least(p_jours, 365))), 'décision modérateur');
    update public.signalements set statut = 'exclu' where cible_hash = s.cible_hash and statut = 'nouveau';
  elsif p_action = 'classer' then
    update public.signalements set statut = 'classe' where id = p_id;
  elsif p_action = 'lever' then
    update public.exclusions set jusqu_a = now() where hash = s.cible_hash and jusqu_a > now();
    update public.signalements set statut = 'classe' where id = p_id;
  end if;
end $$;

-- ---------- Droits ----------
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.rejoindre(text, text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.etat(text) to anon, authenticated;
grant execute on function public.quitter_file(text) to anon, authenticated;
grant execute on function public.ping(text, text) to anon, authenticated;
grant execute on function public.en_ligne(text) to anon, authenticated;
grant execute on function public.donner_avis(text, uuid, int) to anon, authenticated;
grant execute on function public.signaler(text, uuid, text, jsonb) to anon, authenticated;
grant execute on function public.mod_liste(text) to authenticated;
grant execute on function public.mod_traiter(bigint, text, int) to authenticated;

-- ---------- Ménage automatique (toutes les heures) ----------
create extension if not exists pg_cron;
select cron.schedule('ndakaru-menage', '7 * * * *', $$
  delete from public.presence where vu_le < now() - interval '1 day';
  delete from public.attente where vu_le < now() - interval '10 minutes';
  delete from public.salons where debut < now() - interval '30 days';
  delete from public.avis where cree < now() - interval '90 days';
  delete from public.signalements where cree < now() - interval '30 days';
  delete from public.exclusions where jusqu_a < now() - interval '90 days';
  delete from public.appareils where vu_le < now() - interval '90 days';
$$);
