// Avisos a Diego: notificación de Windows y, opcionalmente, correo SMTP (AVISOS_SMTP_* en .env, vacío por defecto).
// Remitente: CONTACTO_EMAIL. Destinatario: AVISOS_PARA (por defecto, el mismo CONTACTO_EMAIL).
// Las piezas simuladas no avisan salvo AVISOS_SIMULADO=1.
import { execFile } from "child_process";
import nodemailer from "nodemailer";
import { BASE_URL_UI, CONTACTO_EMAIL, PUBLICACION, VENTANA_VETO_HORAS } from "./config.js";
import { registro } from "./cola.js";

const hhmm = (d) => d.toLocaleString("es-ES", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Hora a la que saldrá sola una pieza en modo veto (null si no aplica).
export function horaPrevista(meta) {
  if (PUBLICACION !== "veto" || meta.estado === "rechazada" || meta.estado === "publicada" || meta.bloqueada) return null;
  const base = new Date(meta.creada).getTime() + VENTANA_VETO_HORAS * 36e5;
  const apl = meta.aplazada_hasta ? new Date(meta.aplazada_hasta).getTime() : 0;
  return new Date(Math.max(base, apl));
}

function toastWindows(titulo, texto) {
  if (process.platform !== "win32" || process.env.AVISOS_WINDOWS === "0") return Promise.resolve(false);
  const ps = `$ErrorActionPreference='Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
$t=[System.Security.SecurityElement]::Escape($env:AV_T); $b=[System.Security.SecurityElement]::Escape($env:AV_X)
$x=New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml("<toast><visual><binding template='ToastGeneric'><text>$t</text><text>$b</text></binding></visual></toast>")
$s=[char]92
$app='{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}'+$s+'WindowsPowerShell'+$s+'v1.0'+$s+'powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).Show([Windows.UI.Notifications.ToastNotification]::new($x))`;
  const cod = Buffer.from(ps, "utf16le").toString("base64");
  return new Promise((res) =>
    execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", cod], { env: { ...process.env, AV_T: titulo, AV_X: texto.slice(0, 250) }, timeout: 20000 }, (e) => {
      if (e) registro(`aviso Windows fallido: ${e.message.split("\n")[0]}`);
      res(!e);
    })
  );
}

async function correo(asunto, texto) {
  const e = process.env;
  if (!e.AVISOS_SMTP_HOST) return false;
  const para = e.AVISOS_PARA || CONTACTO_EMAIL;
  if (!para || !CONTACTO_EMAIL) {
    registro("aviso por correo omitido: faltan CONTACTO_EMAIL y/o AVISOS_PARA");
    return false;
  }
  try {
    const transporte =
      e.AVISOS_SMTP_HOST === "json" // modo de prueba: no envía nada
        ? nodemailer.createTransport({ jsonTransport: true })
        : nodemailer.createTransport({
            host: e.AVISOS_SMTP_HOST,
            port: Number(e.AVISOS_SMTP_PORT || 587),
            secure: e.AVISOS_SMTP_SECURE === "1",
            auth: e.AVISOS_SMTP_USER ? { user: e.AVISOS_SMTP_USER, pass: e.AVISOS_SMTP_PASS } : undefined,
          });
    await transporte.sendMail({ from: CONTACTO_EMAIL, to: para, subject: asunto, text: texto });
    return true;
  } catch (err) {
    registro(`aviso por correo fallido: ${err.message}`);
    return false;
  }
}

export async function avisar(meta, asunto, texto) {
  if (meta?.simulado && process.env.AVISOS_SIMULADO !== "1") return { omitido: "pieza simulada" };
  const completo = `${texto}\n\nRevisar: ${BASE_URL_UI} (pestaña Cola)`;
  const [windows, mail] = await Promise.all([toastWindows(asunto, texto), correo(asunto, completo)]);
  registro(`aviso "${asunto}" (${meta?.id || "-"}): windows=${windows} correo=${mail}`);
  return { windows, correo: mail };
}

const etiquetaTipo = (m) => ({ post: "Post", informe: "Informe", noticia: "Noticia", reel: "Reel" })[m.tipo] || m.tipo;

export async function avisarCreada(meta) {
  const h = horaPrevista(meta);
  let cuando;
  if (meta.bloqueada) cuando = `BLOQUEADA, no pasa la verificación (${(meta.verificacion?.problemas || []).slice(0, 2).join("; ")}). No se publicará hasta que la corrijas.`;
  else if (h) cuando = `Saldrá sola ${hhmm(h)} si no la rechazas (veto de ${VENTANA_VETO_HORAS} h).`;
  else cuando = "Espera tu aprobación para publicarse.";
  const ia = meta.etiqueta_ia ? " Lleva voz generada con IA: marca la etiqueta de contenido de IA en Instagram si procede." : "";
  return avisar(meta, `Nueva pieza: ${etiquetaTipo(meta)}`, `«${meta.tema}». ${cuando}${ia}`);
}

export async function avisarPrevio(meta) {
  const h = horaPrevista(meta);
  return avisar(meta, `Se publica pronto: ${etiquetaTipo(meta)}`, `«${meta.tema}» saldrá ${h ? hhmm(h) : "en breve"}. Rechaza, edita o aplaza si no quieres que salga.`);
}

export async function avisarResultado(meta, intento) {
  if (intento.modo === "seco") return { omitido: "prueba en seco" };
  const compartir = intento.ok
    ? ` Para que la historia lleve al post (la API no permite enlaces): en el móvil abre el post → avión de papel (Compartir) → «Añadir a tu historia» → Tu historia.${intento.permalink ? ` Enlace: ${intento.permalink}` : ""}`
    : "";
  return avisar(meta, intento.ok ? `Publicada: ${etiquetaTipo(meta)}` : `Error al publicar: ${etiquetaTipo(meta)}`, `«${meta.tema}»${intento.ok ? " ya está en Instagram." : `: ${intento.error}`}${compartir}`);
}

export async function avisarDescartada(meta) {
  return avisar(meta, `Pieza descartada: ${etiquetaTipo(meta)}`, `«${meta.tema}» no pasó la verificación tras la autocorrección y no se publicará. Motivo: ${(meta.verificacion?.problemas || []).slice(0, 2).join("; ")}`);
}
