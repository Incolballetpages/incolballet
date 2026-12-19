/* Conexión con Supabase. La clave «publishable» es pública por diseño: va dentro de la página
   y no permite ver ni cambiar nada sin iniciar sesión (lo controla la seguridad de supabase.sql).
   NUNCA pongas aquí la clave secreta («service_role» o «sb_secret_…»). */
window.INCOL_CONFIG = {
  url: 'https://darktyhqxwnwlsmykvzp.supabase.co',
  anonKey: 'sb_publishable_zTTmeve8g9s_XF-aDjrbmg_nVYKrI-N'
};
