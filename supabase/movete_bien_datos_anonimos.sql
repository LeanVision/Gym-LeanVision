-- Movete Bien: datos de uso anónimos y emails opcionales.
-- Aplicada el 28/12/2026 en LeanVision-Latam como "movete_bien_datos_anonimos".
-- La app solo puede insertar (nunca leer). Las vistas para ver los números
-- están en el esquema movete_bien, que no se expone por la API.

create table public.mb_eventos (
  id bigint generated always as identity primary key,
  usuario uuid not null,
  tipo text not null check (tipo in ('perfil', 'analisis', 'abrir')),
  datos jsonb not null default '{}'::jsonb
    check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) <= 4000),
  version text check (char_length(version) <= 20),
  plataforma text check (char_length(plataforma) <= 20),
  creado timestamptz not null default now()
);
create index mb_eventos_usuario on public.mb_eventos (usuario);
create index mb_eventos_tipo_creado on public.mb_eventos (tipo, creado);

create table public.mb_contactos (
  id bigint generated always as identity primary key,
  usuario uuid not null,
  email text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  novedades boolean not null default true,
  creado timestamptz not null default now()
);
create index mb_contactos_usuario on public.mb_contactos (usuario);

-- Pedido de baja: al insertar, se borran los eventos y emails de ese usuario.
create table public.mb_bajas (
  id bigint generated always as identity primary key,
  usuario uuid not null,
  creado timestamptz not null default now()
);

create or replace function private.mb_borrar_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.mb_eventos where usuario = new.usuario;
  delete from public.mb_contactos where usuario = new.usuario;
  return new;
end;
$$;
revoke all on function private.mb_borrar_usuario() from public, anon, authenticated;
create trigger mb_bajas_borrar after insert on public.mb_bajas
  for each row execute function private.mb_borrar_usuario();

alter table public.mb_eventos enable row level security;
alter table public.mb_contactos enable row level security;
alter table public.mb_bajas enable row level security;
revoke all on public.mb_eventos, public.mb_contactos, public.mb_bajas from anon, authenticated;
grant insert on public.mb_eventos, public.mb_contactos, public.mb_bajas to anon, authenticated;
create policy "La app inserta eventos" on public.mb_eventos for insert to anon, authenticated with check (true);
create policy "La app inserta emails" on public.mb_contactos for insert to anon, authenticated with check (true);
create policy "La app pide bajas" on public.mb_bajas for insert to anon, authenticated with check (true);

-- Vistas (ver supabase/consultas.sql): perfiles, analisis, resumen,
-- por_respuesta, por_ejercicio y errores_frecuentes, en el esquema
-- movete_bien, sin permisos para anon ni authenticated.
create schema if not exists movete_bien;
revoke all on schema movete_bien from public, anon, authenticated;
create view movete_bien.perfiles as
  select distinct on (usuario) usuario, creado,
    datos->>'objetivo' as objetivo, datos->>'edad' as edad, datos->>'experiencia' as experiencia,
    datos->>'lugar' as lugar, (datos->>'dias')::int as dias, datos->>'disciplina' as disciplina
  from public.mb_eventos where tipo = 'perfil' order by usuario, creado desc;
create view movete_bien.analisis as
  select usuario, creado, version, plataforma,
    datos->>'ejercicio' as ejercicio, datos->>'disciplina' as disciplina,
    (datos->>'reps')::int as reps, (datos->>'puntaje')::numeric as puntaje,
    datos->'errores' as errores, datos->>'modo' as modo
  from public.mb_eventos where tipo = 'analisis';
create view movete_bien.resumen as
  select
    (select count(distinct usuario) from public.mb_eventos) as usuarios,
    (select count(*) from movete_bien.perfiles) as con_perfil,
    (select count(*) from movete_bien.analisis) as analisis,
    (select coalesce(sum(reps), 0) from movete_bien.analisis) as repeticiones,
    (select count(*) from public.mb_contactos where novedades) as emails;
create view movete_bien.por_respuesta as
  select 'objetivo' as pregunta, objetivo as respuesta, count(*) as personas from movete_bien.perfiles group by objetivo
  union all select 'edad', edad, count(*) from movete_bien.perfiles group by edad
  union all select 'experiencia', experiencia, count(*) from movete_bien.perfiles group by experiencia
  union all select 'lugar', lugar, count(*) from movete_bien.perfiles group by lugar
  union all select 'dias', dias::text, count(*) from movete_bien.perfiles group by dias
  union all select 'disciplina', disciplina, count(*) from movete_bien.perfiles group by disciplina;
create view movete_bien.por_ejercicio as
  select ejercicio, count(*) as analisis, count(distinct usuario) as personas,
    sum(reps) as repeticiones, round(avg(puntaje), 1) as puntaje_promedio
  from movete_bien.analisis group by ejercicio order by analisis desc;
create view movete_bien.errores_frecuentes as
  select ejercicio, error, count(*) as veces
  from movete_bien.analisis, jsonb_array_elements_text(errores) as error
  group by ejercicio, error order by veces desc;
revoke all on all tables in schema movete_bien from public, anon, authenticated;
