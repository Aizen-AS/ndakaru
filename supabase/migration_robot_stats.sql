-- Anti-robot (Cloudflare Turnstile) et statistiques simples

-- Appareils vérifiés « humains » (par la fonction serveur verifier-humain)
create table if not exists public.humains (
  hash text primary key,
  jusqu_a timestamptz not null
);
alter table public.humains enable row level security;

create or replace function public._marquer_humain(p_token text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.humains(hash, jusqu_a) values (public._verifier_jeton(p_token), now() + interval '12 hours')
  on conflict (hash) do update set jusqu_a = excluded.jusqu_a;
end $$;
revoke all on function public._marquer_humain(text) from public, anon, authenticated;
grant execute on function public._marquer_humain(text) to service_role;

-- Statistiques agrégées par jour (aucune donnée personnelle)
create table if not exists public.stats_jour (
  jour date not null default current_date,
  type text not null,
  n integer not null default 0,
  somme bigint not null default 0,
  primary key (jour, type)
);
alter table public.stats_jour enable row level security;

create table if not exists public.visites_jour (
  jour date not null default current_date,
  hash text not null,
  primary key (jour, hash)
);
alter table public.visites_jour enable row level security;

create or replace function public._stat(p_type text, p_valeur bigint default 0) returns void
language sql security definer set search_path = public as $$
  insert into public.stats_jour(jour, type, n, somme) values (current_date, p_type, 1, p_valeur)
  on conflict (jour, type) do update set n = stats_jour.n + 1, somme = stats_jour.somme + excluded.somme
$$;

-- Compteurs envoyés par l'application
create or replace function public.compter(p_token text, p_type text, p_valeur int default 0) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public._verifier_jeton(p_token);
begin
  if p_type = 'visite' then
    insert into public.visites_jour(jour, hash) values (current_date, h) on conflict do nothing;
    if found then perform public._stat('visiteur'); end if;
  elsif p_type = 'fin' then
    -- durée de la discussion en secondes (bornée à 3 h)
    perform public._stat('fin', greatest(0, least(coalesce(p_valeur, 0), 10800)));
  elsif p_type = 'messages' then
    perform public._stat('messages', greatest(0, least(coalesce(p_valeur, 0), 2000)));
  elsif p_type in ('contact_demande', 'contact_envoye', 'jeu', 'robot_ok') then
    perform public._stat(p_type);
  end if;
end $$;
grant execute on function public.compter(text, text, int) to anon, authenticated;

-- Statistiques pour la page modération
create or replace function public.mod_stats(p_jours int default 14) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._est_moderateur() then raise exception 'accès refusé'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('jour', d.jour, 'stats', coalesce((
      select jsonb_object_agg(s.type, jsonb_build_object('n', s.n, 'somme', s.somme))
      from public.stats_jour s where s.jour = d.jour), '{}'::jsonb)) order by d.jour desc)
    from (select generate_series(current_date - (greatest(1, least(p_jours, 90)) - 1), current_date, interval '1 day')::date as jour) d
  ), '[]'::jsonb);
end $$;
grant execute on function public.mod_stats(int) to authenticated;

-- rejoindre : refuse les appareils non vérifiés et compte les mises en relation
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

  if not exists (select 1 from public.humains where hash = h and jusqu_a > now()) then
    return jsonb_build_object('statut', 'robot');
  end if;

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
    perform public._stat('discussion');
    return jsonb_build_object(
      'statut', 'trouve', 'salon', sid, 'role', 'b',
      'partenaire', jsonb_build_object('genre', w.genre, 'ville', w.ville),
      'communs', to_jsonb(com));
  end if;

  insert into public.attente(hash, genre, cherche, ville, portee, interets)
  values (h, p_genre, p_cherche, p_ville, p_portee, p_interets);
  return jsonb_build_object('statut', 'attente');
end $$;

revoke all on function public._stat(text, bigint) from public, anon, authenticated;

-- Ménage : vérifications expirées et visites anciennes
select cron.schedule('ndakaru-menage-2', '17 * * * *', $$
  delete from public.humains where jusqu_a < now() - interval '1 day';
  delete from public.visites_jour where jour < current_date - 2;
$$);
