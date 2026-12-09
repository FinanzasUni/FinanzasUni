// Adaptador de MailerLite (API v2, https://connect.mailerlite.com/api): crea una campaña y la programa.
// DESACTIVADO por defecto: solo funciona con MAILERLITE_API_KEY y NEWSLETTER_ENVIO=1 (hace falta dominio propio verificado en MailerLite).
// SIN PROBAR contra la API real (aún no hay cuenta ni dominio): revisa las respuestas la primera vez.
const BASE = "https://connect.mailerlite.com/api";

export const mailerliteActivo = () => Boolean(process.env.MAILERLITE_API_KEY) && process.env.NEWSLETTER_ENVIO === "1";

export async function mlApi(metodo, ruta, cuerpo) { return api(metodo, ruta, cuerpo); }

async function api(metodo, ruta, cuerpo) {
  const clave = process.env.MAILERLITE_API_KEY;
  const r = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json", Accept: "application/json" },
    ...(cuerpo && { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(30000),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`MailerLite ${r.status}: ${String(d.message || JSON.stringify(d.errors || d)).split(clave).join("***").slice(0, 200)}`);
  return d;
}

// MAILERLITE_GRUPO: id numérico o nombre del grupo.
export async function idGrupo(g) {
  if (/^\d+$/.test(g)) return g;
  const d = await api("GET", `/groups?filter[name]=${encodeURIComponent(g)}&limit=25`);
  const x = (d.data || []).find((y) => y.name === g);
  if (!x) throw new Error(`MailerLite: no existe el grupo «${g}»`);
  return x.id;
}

// Suscriptores activos del grupo de la newsletter (para no programar campañas vacías).
export async function suscriptoresGrupo() {
  const id = await idGrupo(process.env.MAILERLITE_GRUPO);
  const d = await api("GET", `/groups?filter[name]=&limit=100`).catch(() => ({ data: [] }));
  const g = (d.data || []).find((x) => String(x.id) === String(id));
  return g ? Number(g.active_count || 0) : 0;
}

async function idZonaMadrid() {
  const d = await api("GET", "/timezones");
  const z = (d.data || []).find((t) => /madrid/i.test(`${t.name} ${t.title || ""}`));
  if (!z) throw new Error("MailerLite: no encuentro la zona horaria de Madrid");
  return z.id;
}

// fecha: "AAAA-MM-DD" (jueves). Hora fija 08:00 Europe/Madrid. Devuelve { campana_id }.
export async function programarCampana({ asunto, html, fecha }) {
  const grupo = process.env.MAILERLITE_GRUPO;
  const from = process.env.MAILERLITE_FROM_EMAIL;
  if (!grupo || !from) throw new Error("Faltan MAILERLITE_GRUPO y/o MAILERLITE_FROM_EMAIL en el .env");
  const c = await api("POST", "/campaigns", {
    name: `Newsletter ${fecha}`,
    type: "regular",
    emails: [{ subject: asunto, from_name: process.env.MAILERLITE_FROM_NAME || "Arquitectura Financiera", from, content: html }],
    groups: [String(await idGrupo(grupo))],
  });
  const id = c.data?.id;
  if (!id) throw new Error("MailerLite no devolvió el id de la campaña");
  await api("POST", `/campaigns/${id}/schedule`, { delivery: "scheduled", schedule: { date: fecha, hours: "08", minutes: "00", timezone_id: await idZonaMadrid() } });
  return { campana_id: id };
}

export async function cancelarCampana(id) {
  await api("POST", `/campaigns/${id}/cancel`);
}
