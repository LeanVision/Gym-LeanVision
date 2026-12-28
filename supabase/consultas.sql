-- Movete Bien: consultas para ver los números (pegarlas en el editor SQL de
-- Supabase, proyecto LeanVision-Latam). Solo hay datos de quien dio permiso.
-- Las tablas y vistas se crearon con la migración "movete_bien_datos_anonimos"
-- (copia en supabase/movete_bien_datos_anonimos.sql).

-- Resumen: personas, cuántas respondieron el perfil, análisis, repeticiones y emails.
select * from movete_bien.resumen;

-- Respuestas del perfil (objetivo, edad, experiencia, lugar, días, disciplina).
select * from movete_bien.por_respuesta order by pregunta, personas desc;

-- Ejercicios más usados, con repeticiones y puntaje promedio.
select * from movete_bien.por_ejercicio;

-- Errores más frecuentes por ejercicio.
select * from movete_bien.errores_frecuentes limit 20;

-- Personas activas por semana (abrieron la app al menos un día).
select date_trunc('week', creado)::date as semana, count(distinct usuario) as personas
from public.mb_eventos where tipo = 'abrir' group by 1 order by 1 desc;

-- Cuántos vuelven: personas que usaron la app en 2 días distintos o más.
select count(*) as vuelven from (
  select usuario from public.mb_eventos where tipo = 'abrir'
  group by usuario having count(distinct creado::date) >= 2) x;

-- Android o iPhone.
select plataforma, count(distinct usuario) as personas from public.mb_eventos group by 1;

-- Emails para novedades (no compartir esta lista fuera de Lean Vision).
select email, creado from public.mb_contactos where novedades order by creado desc;
