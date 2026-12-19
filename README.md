# Salones y ensayos · Incolballet

Agenda compartida de las salas artísticas y los salones académicos de Incolballet.
Página: https://incolballetpages.github.io/incolballet/

- Se entra con «Entrar con Google» y la cuenta institucional (@incolballetescuela.com), sin contraseña nueva.
- Queda como alternativa un enlace o código de 6 dígitos por correo, que solo funciona si Supabase puede enviar correos.
- La dirección puede agregar correos de fuera del dominio y cambiar los espacios (tabla `permitidos` en Supabase).
- Los festivos de Colombia se calculan solos; las clases fijas no se muestran esos días.
- Historial con deshacer para reservas y clases fijas.

## Cómo está hecha

| Archivo | Qué es |
|---|---|
| `index.html` | La página y su estilo |
| `app.js` | Calendario, reservas, festivos, historial |
| `data.js` | Conexión con Supabase |
| `config.js` | Dirección del proyecto de Supabase y clave pública |
| `supabase.sql` | Tablas y reglas de seguridad (correr en Supabase → SQL Editor) |
| `vendor/supabase.js` | Librería oficial supabase-js 2.120.1 (licencia MIT en `vendor/supabase-LICENSE`) |

La seguridad está en la base de datos, no en la página: sin iniciar sesión con un correo permitido no se puede leer ni escribir nada,
dos reservas no pueden cruzarse en el mismo espacio, y el historial no se puede borrar ni alterar.

## Agregar a alguien de la dirección

En Supabase → SQL Editor:

```sql
insert into public.permitidos (email, rol) values ('correo@ejemplo.com','admin')
on conflict (email) do update set rol = excluded.rol;
```

Con `rol` = `'staff'` la persona puede reservar aunque su correo no sea del instituto.

## Configurar «Entrar con Google»

1. En Google Cloud (console.cloud.google.com), con la cuenta institucional, crea un proyecto.
   En «Google Auth Platform», configura la pantalla de consentimiento como **Interna**.
2. En «Clientes», crea un cliente OAuth de tipo **Aplicación web**:
   - Orígenes autorizados de JavaScript: `https://incolballetpages.github.io`
   - URI de redireccionamiento autorizados: `https://darktyhqxwnwlsmykvzp.supabase.co/auth/v1/callback`
3. En Supabase, ve a Authentication → Sign In / Providers → Google. Actívalo y pega el Client ID y el Client Secret.
   El secreto se escribe solo ahí.
4. En Supabase, ve a Authentication → URL Configuration. Ahí, Site URL y Redirect URLs = `https://incolballetpages.github.io/incolballet/`
