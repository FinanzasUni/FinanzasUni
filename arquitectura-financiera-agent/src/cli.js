// Línea de comandos: npm run generar | publicar | render | verificar | cola
import { generarPieza } from "./generar.js";
import { publicarPendientes, publicarPieza } from "./publicar.js";
import { verificar } from "./verificar.js";
import { renderizar } from "./render.js";
import { renderizarReel } from "./reel.js";
import { renderizarReelTexto } from "./reel-texto.js";
import { dirDe, leerMeta, leerPieza, listar } from "./cola.js";
import { describirError } from "./claude.js";
import { autocorregir } from "./generar.js";
import { ciclo } from "./ciclo.js";
import { leerMetricas } from "./metricas.js";
import { generarNewsletter, rutaHTML } from "./newsletter.js";
import { enviarResumen } from "./resumen.js";
import { avisar } from "./avisos.js";

const [cmd, ...resto] = process.argv.slice(2);
const flag = (n) => resto.includes(`--${n}`);
const valor = (n) => {
  const i = resto.indexOf(`--${n}`);
  return i >= 0 ? resto[i + 1] : undefined;
};
const posicional = resto.find((a) => !a.startsWith("--") && a !== valor("tipo") && a !== valor("tema") && a !== valor("angulo") && a !== valor("plantilla") && a !== valor("subtipo"));

function resumen(m) {
  const c = m.consumo?.tokens ? ` · tokens ${m.consumo.tokens.in + m.consumo.tokens.cache_lectura + m.consumo.tokens.cache_escritura} entrada / ${m.consumo.tokens.out} salida${m.consumo.coste_estimado != null ? ` · ~${m.consumo.coste_estimado} $` : ""}` : "";
  return `${m.id} [${m.estado}] ${m.tipo}${m.simulado ? " (simulada)" : ""} · ${m.slides} slides${c}`;
}

try {
  if (cmd === "generar") {
    const m = await generarPieza({ tipo: valor("tipo") || "auto", tema: valor("tema"), angulo: valor("angulo"), plantilla: valor("plantilla"), simulado: flag("simulado"), forzar: flag("forzar"), subtipo: valor("subtipo") });
    if (!m) {
      console.log("Según el calendario hoy no toca generar nada (usa --forzar para adelantar la siguiente).");
      process.exit(0);
    }
    console.log("Generada:", resumen(m));
    if (m.verificacion && !m.verificacion.ok) console.log("Problemas de verificación:\n - " + m.verificacion.problemas.join("\n - "));
    if (m.error_verificacion) console.log("No se pudo verificar:", m.error_verificacion);
  } else if (cmd === "publicar") {
    const res = posicional ? [{ id: posicional, ...(await publicarPieza(posicional, { seco: flag("seco") })) }] : await publicarPendientes({ seco: flag("seco"), todas: flag("todas") });
    if (!res.length) console.log("Nada que publicar ahora (ver cola/registro.log).");
    for (const r of res) console.log(`${r.id}: ${r.modo}${r.razon_seco ? ` (${r.razon_seco})` : ""} → ${r.ok ? "ok" : "ERROR " + r.error}\n  ` + r.pasos.join("\n  "));
  } else if (cmd === "verificar") {
    const m = await verificar(posicional);
    console.log(resumen(m), m.verificacion.ok ? "" : "\n - " + m.verificacion.problemas.join("\n - "));
  } else if (cmd === "render") {
    const p = leerPieza(posicional);
    if (p.tipo === "reel" && p.formato === "texto") {
      const r = await renderizarReelTexto(dirDe(posicional), p, { simulado: leerMeta(posicional).simulado });
      console.log(`Reel sin voz renderizado: ${r.duracion} s en ${dirDe(posicional)}`);
    } else if (p.tipo === "reel") {
      const r = await renderizarReel(dirDe(posicional), p, { simulado: leerMeta(posicional).simulado });
      console.log(`Reel renderizado: ${r.duracion} s en ${dirDe(posicional)}`);
    } else {
      const f = await renderizar(dirDe(posicional), p.slides, { informe: p.tipo === "informe", simulado: leerMeta(posicional).simulado });
      console.log(`Renderizadas ${f.length} slides en ${dirDe(posicional)}`);
    }
  } else if (cmd === "reel-voz") {
    // npm run reel-voz -- generar [--fecha AAAA-MM-DD] [--tema ".."] [--angulo ".."] [--simulado] [--prueba]
    //                   montar <id> <audio> · recoger [--seco] · paso [--seco]
    const { generarReelVoz, montarReelVoz, recogerVoces, pasoReelVoz } = await import("./reel-voz.js");
    const [sub, a1, a2] = resto.filter((x) => !x.startsWith("--") && ![valor("fecha"), valor("tema"), valor("angulo")].includes(x));
    if (sub === "generar") {
      const r = await generarReelVoz({ fecha: valor("fecha"), tema: valor("tema"), angulo: valor("angulo"), simulado: flag("simulado"), prueba: flag("prueba") });
      if (r.prueba) console.log(JSON.stringify({ tema: r.tema, fecha: r.fecha, verificacion: { ok: r.verificacion.ok, problemas: r.verificacion.problemas }, guion: r.plan.planos.filter((p) => p.voz).map((p) => p.voz), caption: r.caption }, null, 1));
      else console.log(`${r.id} [${r.estado}] sale el ${r.salida_dia}`);
    } else if (sub === "montar") {
      if (!a1 || !a2) throw new Error("Uso: npm run reel-voz -- montar <id> <audio>");
      const m = await montarReelVoz(a1, a2);
      console.log(`${m.id} [${m.estado}] ${m.duracion} s`);
    } else if (sub === "recoger") console.log(await recogerVoces({ seco: flag("seco") }));
    else if (sub === "paso") console.log(JSON.stringify(await pasoReelVoz({ seco: flag("seco") }), null, 1));
    else throw new Error("Subcomandos: generar | montar <id> <audio> | recoger | paso");
  } else if (cmd === "plan-grabacion") {
    // npm run plan-grabacion [-- --semana AAAA-MM-DD (lunes)] [--seco]: calendario de grabación de la semana (por defecto, la de dentro de 2 semanas)
    const { generarPlanGrabacion, semanaObjetivo } = await import("./plan-grabacion.js");
    const r = await generarPlanGrabacion({ lunes: valor("semana") || semanaObjetivo(), seco: flag("seco") });
    console.log(r.texto + (r.md ? `\n\nGuardado en ${r.md} (+ .ics) y enviado por correo.` : "\n\n(seco: no se reserva, no se guarda ni se envía)"));
  } else if (cmd === "corregir") {
    const m = await autocorregir(posicional);
    console.log(resumen(m), m.bloqueada ? "\n - " + (m.verificacion?.problemas || []).join("\n - ") : "");
  } else if (cmd === "ciclo") {
    await ciclo({ seco: flag("seco") });
  } else if (cmd === "metricas") {
    console.log(JSON.stringify(await leerMetricas()));
  } else if (cmd === "newsletter") {
    const m = await generarNewsletter({ simulado: flag("simulado"), forzar: flag("forzar") });
    console.log(m.yaExistia ? `Ya existe la newsletter ${m.id} [${m.estado}] (usa --forzar para regenerarla)` : `Newsletter ${m.id} [${m.estado}${m.bloqueada ? ", bloqueada" : ""}] · ${m.palabras} palabras${m.consumo?.tokens ? ` · tokens ${m.consumo.tokens.in + m.consumo.tokens.cache_lectura + m.consumo.tokens.cache_escritura} entrada / ${m.consumo.tokens.out} salida` : ""}`);
    if (m.verificacion && !m.verificacion.ok) console.log("Problemas:\n - " + m.verificacion.problemas.join("\n - "));
    console.log("HTML:", rutaHTML(m.id));
  } else if (cmd === "resumen") {
    await enviarResumen({ seco: flag("seco") });
  } else if (cmd === "aviso-prueba") {
    if (flag("seco")) process.env.AVISOS_SECO = "1";
    process.env.AVISOS_WINDOWS = "0";
    await avisar(null, "Prueba de aviso urgente", "Así llega un aviso urgente (veto de 2 h antes, errores, token, pieza descartada).");
    await avisar(null, "Prueba de aviso informativo", "Así llega una publicación con su enlace.", { nivel: "info" });
  } else if (cmd === "cola") {
    const l = listar();
    console.log(l.length ? l.map(resumen).join("\n") : "La cola está vacía.");
  } else {
    console.log("Uso: npm run generar [-- --simulado --tipo post|informe|noticia|reel|reel-texto [--subtipo explicador|noticia] --plantilla dato-animado|noticia-30s|mito-vs-realidad --forzar --tema \"...\"]\n     npm run publicar [-- <id> --seco --todas]\n     npm run render -- <id>\n     npm run verificar -- <id>\n     npm run cola\n     npm run ciclo [-- --seco]   (token → publicar → generar → métricas)\n     npm run metricas            (solo lectura)\n     npm run newsletter [-- --simulado --forzar]   (newsletter del próximo jueves)\n     npm run resumen [-- --seco]   (resumen diario por correo; --seco lo imprime)\n     npm run aviso-prueba -- --seco\n     npm run corregir -- <id>    (autocorrección de una pieza bloqueada)");
    process.exitCode = cmd ? 1 : 0;
  }
} catch (e) {
  console.error("Error:", e.name?.includes("API") || e.status ? describirError(e) : e.message);
  process.exitCode = 1;
}
