/* Incolballet · Salones — capa de datos sobre Supabase.
   Ofrece a app.js la misma forma de trabajar que tenía la versión en Claude
   (collection / doc / where / get / set / update / delete / onSnapshot). */
'use strict';
window.IncolData = (() => {
  const CFG = window.INCOL_CONFIG || {};
  // Si Google o Supabase devuelven un error en la dirección, se guarda antes de que la librería la limpie.
  const errorInicial = (() => {
    const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
    const e = h.get('error_description') || q.get('error_description') || '';
    if (e) history.replaceState(null, '', location.pathname);
    return e.replace(/\+/g, ' ').slice(0, 160);
  })();
  const listo = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CFG.url || '') && typeof CFG.anonKey === 'string' && CFG.anonKey.length > 20;
  const sb = listo ? window.supabase.createClient(CFG.url, CFG.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
  }) : null;

  const TABLAS = ['salas', 'fijos', 'reservas', 'historial'];
  const pad = n => String(n).padStart(2, '0');
  const masDias = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const lunes = d => { const x = new Date(d + 'T12:00:00'); return masDias(d, -((x.getDay() + 6) % 7)); };
  const hhmm = t => typeof t === 'string' ? t.slice(0, 5) : t;

  function error(e) {
    const c = e && e.code;
    const x = new Error((e && e.message) || 'error');
    x.code = c === '23P01' ? 'choque' : (c === '42501' || c === 'PGRST301' || c === '401') ? 'invalid_argument' : (c || 'error');
    return x;
  }

  // De la base de datos a la app
  function leer(tabla, r) {
    const o = { ...r };
    if ('ini' in o) o.ini = hhmm(o.ini);
    if ('fin' in o) o.fin = hhmm(o.fin);
    if (o.ts) o.ts = Date.parse(o.ts) || 0;
    if (o.deshecho) o.deshecho = Date.parse(o.deshecho) || 1;
    if (tabla === 'reservas' && o.fecha) o.sem = lunes(o.fecha);
    if (tabla === 'fijos' && !Array.isArray(o.excl)) o.excl = [];
    return o;
  }

  // De la app a la base de datos (la base pone autor y hora por su cuenta)
  const CAMPOS = {
    salas: ['nombre', 'orden', 'grupo', 'cod'],
    fijos: ['tipo', 'sala', 'dow', 'desde', 'hasta', 'ini', 'fin', 'grupo', 'resp', 'notas', 'excl'],
    reservas: ['tipo', 'sala', 'fecha', 'ini', 'fin', 'grupo', 'resp', 'notas'],
    historial: ['accion', 'ops', 'de']
  };
  function escribir(tabla, v) {
    const o = {};
    for (const k of CAMPOS[tabla]) if (v[k] !== undefined) o[k] = v[k];
    return o;
  }

  function nuevoId(tabla) {
    if (tabla === 'salas') { const a = new Uint8Array(6); crypto.getRandomValues(a); return 'e' + Array.from(a, b => b.toString(36)).join('').slice(0, 10); }
    return crypto.randomUUID();
  }

  function consulta(tabla, filtros = [], orden = null, limite = 0) {
    if (!TABLAS.includes(tabla)) throw new Error('Tabla no permitida');
    const armar = () => {
      let q = sb.from(tabla).select('*');
      for (const [campo, op, val] of filtros) {
        if (campo === 'sem' && op === '==') q = q.gte('fecha', val).lte('fecha', masDias(val, 6));
        else if (op === '==') q = q.eq(campo, val);
        else if (op === '>=') q = q.gte(campo, val);
        else if (op === '<=') q = q.lte(campo, val);
        else throw new Error('Filtro no permitido');
      }
      if (orden) q = q.order(orden[0], { ascending: orden[1] !== 'desc' });
      if (limite) q = q.limit(limite); else q = q.limit(5000);
      return q;
    };
    const foto = data => ({ docs: (data || []).map(r => { const o = leer(tabla, r); const { id, ...resto } = o; return { id, data: () => resto }; }), metadata: { fromCache: false } });
    const get = async () => { const { data, error: e } = await armar(); if (e) throw error(e); return foto(data); };
    return {
      where: (c, op, v) => consulta(tabla, [...filtros, [c, op, v]], orden, limite),
      orderBy: (c, dir) => consulta(tabla, filtros, [c, dir], limite),
      limit: n => consulta(tabla, filtros, orden, n),
      get,
      onSnapshot(cb, err) {
        let vivo = true, t = 0;
        const cargar = () => get().then(s => { if (vivo) cb(s); }, e => { if (vivo) err && err(e); });
        const pronto = () => { clearTimeout(t); t = setTimeout(cargar, 250); };
        const canal = sb.channel('c-' + tabla + '-' + Math.random().toString(36).slice(2))
          .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, pronto)
          .subscribe(st => { if (st === 'SUBSCRIBED') pronto(); });
        const alVolver = () => { if (document.visibilityState === 'visible') pronto(); };
        const propio = e => { if (e.detail === tabla) pronto(); };
        document.addEventListener('visibilitychange', alVolver);
        addEventListener('incol-cambio', propio);
        cargar();
        return () => { vivo = false; clearTimeout(t); sb.removeChannel(canal); document.removeEventListener('visibilitychange', alVolver); removeEventListener('incol-cambio', propio); };
      },
      doc: id => documento(tabla, id || nuevoId(tabla))
    };
  }

  const avisar = tabla => dispatchEvent(new CustomEvent('incol-cambio', { detail: tabla }));
  function documento(tabla, id) {
    const fila = () => sb.from(tabla).select('*').eq('id', id);
    return {
      id,
      async get() {
        const { data, error: e } = await fila().maybeSingle();
        if (e) throw error(e);
        if (!data) return { exists: false, data: () => undefined };
        const o = leer(tabla, data); delete o.id;
        return { exists: true, data: () => o };
      },
      async set(v) {
        const fila_ = { id, ...escribir(tabla, v) };
        const { error: e } = tabla === 'historial'
          ? await sb.from(tabla).insert(fila_)
          : await sb.from(tabla).upsert(fila_, { onConflict: 'id' });
        if (e) throw error(e);
        avisar(tabla);
      },
      async update(v) {
        const cambios = tabla === 'historial' ? { deshecho: new Date().toISOString() } : escribir(tabla, v);
        const { data, error: e } = await sb.from(tabla).update(cambios).eq('id', id).select('id');
        if (e) throw error(e);
        if (!data || !data.length) { const x = new Error('no encontrado'); x.code = 'not_found'; throw x; }
        avisar(tabla);
      },
      async delete() {
        const { error: e } = await sb.from(tabla).delete().eq('id', id);
        if (e) throw error(e);
        avisar(tabla);
      }
    };
  }

  const db = {
    collection: c => consulta(c),
    // Los choques se controlan en la base de datos (reservas) y al guardar (clases fijas).
    doc: () => ({ acquire: async () => ({ acquired: true }) })
  };

  let sesion = null;
  const rpc = async f => { const { data, error: e } = await sb.rpc(f); if (e) throw error(e); return data === true; };
  const user = {
    id: async () => sesion?.user?.id || null,
    email: () => (sesion?.user?.email || '').toLowerCase(),
    can: async () => rpc('es_personal'),
    canEdit: async () => rpc('es_direccion'),
    // Los nombres salen del correo guardado en el historial (columna «quien»).
    profiles: async () => ({})
  };

  return {
    listo, sb, db, user, errorInicial,
    async sesion() { if (!sb) return null; const { data } = await sb.auth.getSession(); sesion = data.session; return sesion; },
    alCambiarSesion(cb) { if (sb) sb.auth.onAuthStateChange((_e, s) => { sesion = s; cb(s); }); },
    async enviarEnlace(email) {
      const { error: e } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
      if (e) throw e;
    },
    async verificarCodigo(email, token) {
      const { data, error: e } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      if (e) throw e; sesion = data.session; return sesion;
    },
    async entrarConGoogle() {
      const { error: e } = await sb.auth.signInWithOAuth({ provider: 'google', options: {
        redirectTo: location.origin + location.pathname,
        queryParams: { hd: 'incolballetescuela.com', prompt: 'select_account' } } });
      if (e) throw e;
    },
    async salir() { if (sb) await sb.auth.signOut(); sesion = null; }
  };
})();
