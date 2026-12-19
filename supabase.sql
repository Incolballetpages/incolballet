-- Incolballet · Salones y ensayos — base de datos para Supabase
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

create extension if not exists btree_gist;

-- Quién puede entrar además de los correos @incolballetescuela.com, y quién es de la dirección.
create table if not exists public.permitidos (
  email text primary key check (email = lower(email)),
  rol text not null default 'staff' check (rol in ('staff','admin'))
);

create or replace function public.mi_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt()->>'email','')) $$;

create or replace function public.es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    mi_email() like '%@incolballetescuela.com'
    or exists (select 1 from permitidos where email = mi_email())
  )
$$;

create or replace function public.es_direccion() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from permitidos where email = mi_email() and rol = 'admin')
$$;

-- Espacios
create table if not exists public.salas (
  id text primary key check (id ~ '^[a-z0-9_-]{1,32}$'),
  nombre text not null check (char_length(nombre) between 1 and 60),
  orden int not null default 99,
  grupo text not null default '' check (grupo in ('art','aca','')),
  cod text not null default '' check (cod ~ '^[A-Z0-9]{0,8}$')
);

-- Clases fijas (se repiten cada semana)
create table if not exists public.fijos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'clase' check (tipo in ('clase','ensayo','funcion','otro')),
  sala text not null references public.salas(id) on update cascade on delete restrict,
  dow int not null check (dow between 1 and 7),
  desde date not null,
  hasta date not null,
  ini time not null,
  fin time not null,
  grupo text not null default '' check (char_length(grupo) <= 80),
  resp text not null default '' check (char_length(resp) <= 80),
  notas text not null default '' check (char_length(notas) <= 300),
  excl date[] not null default '{}' check (cardinality(excl) <= 400),
  por uuid default auth.uid(),
  ts timestamptz not null default now(),
  check (ini < fin and desde <= hasta)
);

-- Reservas de un solo día. La base de datos rechaza dos reservas que se cruzan en el mismo espacio.
create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'ensayo' check (tipo in ('clase','ensayo','funcion','otro')),
  sala text not null references public.salas(id) on update cascade on delete restrict,
  fecha date not null,
  ini time not null,
  fin time not null,
  grupo text not null default '' check (char_length(grupo) <= 80),
  resp text not null default '' check (char_length(resp) <= 80),
  notas text not null default '' check (char_length(notas) <= 300),
  por uuid default auth.uid(),
  ts timestamptz not null default now(),
  check (ini < fin),
  constraint sin_choque exclude using gist (sala with =, tsrange(fecha + ini, fecha + fin) with &&)
);
create index if not exists reservas_fecha on public.reservas (fecha);

-- Historial de cambios (para deshacer). Solo se agrega; nadie puede borrarlo desde la página.
create table if not exists public.historial (
  id uuid primary key default gen_random_uuid(),
  ts timestamptz not null default now(),
  por uuid not null default auth.uid(),
  quien text not null default public.mi_email(),
  accion text not null check (accion in ('crear','editar','borrar','quitar-dia','deshacer')),
  ops jsonb not null check (jsonb_typeof(ops) = 'array' and jsonb_array_length(ops) between 1 and 3),
  deshecho timestamptz,
  de uuid
);
create index if not exists historial_ts on public.historial (ts desc);

-- Seguridad por filas
alter table public.permitidos enable row level security;
alter table public.salas enable row level security;
alter table public.fijos enable row level security;
alter table public.reservas enable row level security;
alter table public.historial enable row level security;

drop policy if exists ver on public.permitidos;
create policy ver on public.permitidos for select using (es_direccion() or email = mi_email());

drop policy if exists ver on public.salas;
drop policy if exists editar on public.salas;
create policy ver on public.salas for select using (es_personal());
create policy editar on public.salas for all using (es_direccion()) with check (es_direccion());

drop policy if exists ver on public.fijos;
drop policy if exists crear on public.fijos;
drop policy if exists cambiar on public.fijos;
drop policy if exists borrar on public.fijos;
create policy ver on public.fijos for select using (es_personal());
create policy crear on public.fijos for insert with check (es_personal() and por = auth.uid());
create policy cambiar on public.fijos for update using (es_personal()) with check (es_personal());
create policy borrar on public.fijos for delete using (es_personal());

drop policy if exists ver on public.reservas;
drop policy if exists crear on public.reservas;
drop policy if exists cambiar on public.reservas;
drop policy if exists borrar on public.reservas;
create policy ver on public.reservas for select using (es_personal());
create policy crear on public.reservas for insert with check (es_personal() and por = auth.uid());
create policy cambiar on public.reservas for update using (es_personal()) with check (es_personal());
create policy borrar on public.reservas for delete using (es_personal());

drop policy if exists ver on public.historial;
drop policy if exists crear on public.historial;
drop policy if exists marcar on public.historial;
create policy ver on public.historial for select using (es_personal());
create policy crear on public.historial for insert with check (es_personal() and por = auth.uid() and quien = mi_email() and deshecho is null);
create policy marcar on public.historial for update using (es_personal()) with check (es_personal());

-- En el historial solo se puede marcar «deshecho»; lo demás no se puede cambiar.
create or replace function public.historial_solo_marca() returns trigger language plpgsql as $$
begin
  if new.id<>old.id or new.ts<>old.ts or new.por<>old.por or new.quien<>old.quien or new.accion<>old.accion
     or new.ops<>old.ops or new.de is distinct from old.de then
    raise exception 'El historial no se puede modificar';
  end if;
  new.deshecho := coalesce(old.deshecho, now());
  return new;
end $$;
drop trigger if exists historial_solo_marca on public.historial;
create trigger historial_solo_marca before update on public.historial for each row execute function public.historial_solo_marca();

-- Quien crea un registro no puede hacerse pasar por otra persona al editarlo.
create or replace function public.fijar_autor() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then new.por := old.por; end if;
  new.ts := now();
  return new;
end $$;
drop trigger if exists fijar_autor on public.fijos;
create trigger fijar_autor before update on public.fijos for each row execute function public.fijar_autor();
drop trigger if exists fijar_autor on public.reservas;
create trigger fijar_autor before update on public.reservas for each row execute function public.fijar_autor();

-- Permisos de la API para quien inició sesión (los proyectos nuevos de Supabase no los dan solos).
-- Quien no ha iniciado sesión (anon) no recibe ninguno. Las reglas de arriba deciden fila por fila.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.salas, public.fijos, public.reservas to authenticated;
grant select, insert, update on public.historial to authenticated;
grant select on public.permitidos to authenticated;
revoke all on public.salas, public.fijos, public.reservas, public.historial, public.permitidos from anon;
grant execute on function public.mi_email(), public.es_personal(), public.es_direccion() to authenticated, anon;

-- Cambios en vivo
do $$ begin
  begin alter publication supabase_realtime add table public.salas; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fijos; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.reservas; exception when duplicate_object then null; end;
end $$;

-- Los 20 espacios
insert into public.salas (id, nombre, orden, grupo, cod) values
 ('sl1','Sala 1',0,'art','SL1'),('sl2','Sala 2',1,'art','SL2'),('sl3','Sala 3',2,'art','SL3'),('sl4','Sala 4',3,'art','SL4'),
 ('sl5','Sala 5',4,'art','SL5'),('sl6','Sala 6',5,'art','SL6'),('sl7','Sala 7',6,'art','SL7'),('tp','Tarima Samán',7,'art',''),
 ('t1','Tarima 1',8,'art','T1'),('tea','Teatrino',9,'art','TEA'),('qui','Kiosko de música',10,'art','QUI'),
 ('s1','Salón 1',11,'aca','S1'),('s2','Salón 2',12,'aca','S2'),('s3','Salón 3',13,'aca','S3'),('s7','Salón 7',14,'aca','S7'),
 ('s8','Salón 8',15,'aca','S8'),('s9','Salón 9',16,'aca','S9'),('s10','Salón 10',17,'aca','S10'),('s11','Salón 11',18,'aca','S11'),
 ('ss','Sala de sistemas',19,'aca','SS')
on conflict (id) do nothing;

-- Dirección: cambia el correo de abajo por el tuyo y agrega una línea por cada directivo.
-- insert into public.permitidos (email, rol) values ('tu.correo@ejemplo.com','admin') on conflict (email) do update set rol = excluded.rol;
