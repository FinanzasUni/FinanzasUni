// Sincroniza el consentimiento de newsletter de FinStreak con el grupo de MailerLite (2026-12-09).
// Lee de Supabase (clave de servicio) los perfiles con newsletter_sincronizado = false:
//  - newsletter_optin = true  -> alta/actualización en MailerLite dentro de MAILERLITE_GRUPO
//  - newsletter_optin = false -> se le quita del grupo (si existía)
// y marca el perfil como sincronizado. Nunca escribe correos ni nombres en el log: solo recuentos.
// Solo actúa con mailerliteActivo() (MAILERLITE_API_KEY + NEWSLETTER_ENVIO=1).
import { mailerliteActivo, mlApi, idGrupo } from "./mailerlite.js";

function supa(ruta, opciones = {}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return fetch(`${base}${ruta}`, {
    ...opciones,
    headers: { apikey: clave, Authorization: `Bearer ${clave}`, "Content-Type": "application/json", ...(opciones.headers || {}) },
    signal: AbortSignal.timeout(20000),
  });
}

async function emailDe(id) {
  const r = await supa(`/auth/v1/admin/users/${id}`);
  if (!r.ok) throw new Error(`Supabase auth ${r.status}`);
  const u = await r.json();
  return { email: u.email, confirmado: Boolean(u.email_confirmed_at || u.confirmed_at) };
}

// Devuelve { altas, bajas, pendientes, errores } o { omitido: motivo }.
export async function sincronizarSuscriptores({ seco = false } = {}) {
  if (!mailerliteActivo()) return { omitido: "envío desactivado" };
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return { omitido: "sin Supabase" };
  const r = await supa("/rest/v1/profiles?select=id,full_name,newsletter_optin,newsletter_optin_at&newsletter_sincronizado=eq.false&limit=200");
  if (!r.ok) throw new Error(`Supabase profiles ${r.status}`);
  const filas = await r.json();
  const res = { altas: 0, bajas: 0, pendientes: 0, errores: 0, web: 0 };
  // Altas sin cuenta desde la página pública /newsletter (tabla newsletter_altas; si no existe aún, se ignora).
  const rw = await supa("/rest/v1/newsletter_altas?select=id,email,nombre,created_at&sincronizado=eq.false&limit=200");
  const web = rw.ok ? await rw.json() : [];
  if (filas.length === 0 && web.length === 0) return res;
  const grupo = await idGrupo(process.env.MAILERLITE_GRUPO);

  for (const w of web) {
    try {
      if (seco) { res.web++; continue; }
      await mlApi("POST", "/subscribers", {
        email: w.email,
        fields: w.nombre ? { name: String(w.nombre).slice(0, 80) } : undefined,
        groups: [grupo],
        opted_in_at: String(w.created_at).replace("T", " ").slice(0, 19),
      });
      const u = await supa(`/rest/v1/newsletter_altas?id=eq.${w.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ sincronizado: true }) });
      if (!u.ok) throw new Error(`Supabase patch ${u.status}`);
      res.web++;
    } catch {
      res.errores++;
    }
  }

  for (const p of filas) {
    try {
      const { email, confirmado } = await emailDe(p.id);
      if (!email) { res.errores++; continue; }
      if (p.newsletter_optin && !confirmado) { res.pendientes++; continue; } // espera a que confirme su correo
      if (seco) { p.newsletter_optin ? res.altas++ : res.bajas++; continue; }

      if (p.newsletter_optin) {
        await mlApi("POST", "/subscribers", {
          email,
          fields: p.full_name ? { name: String(p.full_name).slice(0, 80) } : undefined,
          groups: [grupo],
          status: "active",
          ...(p.newsletter_optin_at && { opted_in_at: p.newsletter_optin_at.replace("T", " ").slice(0, 19) }),
        });
        res.altas++;
      } else {
        try {
          const s = await mlApi("GET", `/subscribers/${encodeURIComponent(email)}`);
          if (s?.data?.id) await mlApi("DELETE", `/subscribers/${s.data.id}/groups/${grupo}`);
        } catch (e) {
          if (!/ 404/.test(e.message)) throw e; // no estaba en MailerLite: nada que quitar
        }
        res.bajas++;
      }
      const u = await supa(`/rest/v1/profiles?id=eq.${p.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ newsletter_sincronizado: true }) });
      if (!u.ok) throw new Error(`Supabase patch ${u.status}`);
    } catch {
      res.errores++;
    }
  }
  return res;
}
