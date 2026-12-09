// Endpoints de la pestaña "Cola" de la UI. Solo localhost, sin CORS (ver server.js).
import express from "express";
import { join } from "path";
import { existsSync } from "fs";
import { COLA_DIR, PUBLICACION, IG_TOKEN, IG_USER_ID, HOSTING } from "./config.js";
import { cambiarEstado, dirDe, guardarCaption, guardarMeta, idValido, imagenes, leerCaption, leerMeta, leerPieza, listar } from "./cola.js";
import { generarPieza } from "./generar.js";
import { verificar } from "./verificar.js";
import { publicarPieza, publicarYa, aplazar, elegible } from "./publicar.js";
import { VENTANA_VETO_HORAS } from "./config.js";
import { horaPrevista } from "./avisos.js";
import { describirError } from "./claude.js";
import { rutasNewsletter } from "./rutas-newsletter.js";

export function rutasCola(app) {
  const json = express.json();
  rutasNewsletter(app);
  const err = (res, e, code = 500) => res.status(code).json({ error: e.status ? describirError(e) : e.message });
  const conId = (req, res, next) => (idValido(req.params.id) && existsSync(join(COLA_DIR, req.params.id)) ? next() : res.status(404).json({ error: "Pieza no encontrada" }));

  app.get("/api/cola", (req, res) =>
    res.json({
      publicacion: PUBLICACION,
      veto_horas: VENTANA_VETO_HORAS,
      instagram: Boolean(IG_TOKEN && IG_USER_ID) ? "configurado" : "sin token (solo prueba en seco)",
      hosting: HOSTING,
      piezas: listar().map((m) => ({ ...m, elegible: elegible(m), hora_prevista: horaPrevista(m) })),
    })
  );

  // Imágenes de la cola (solo PNG de una pieza válida).
  app.get("/api/cola/:id/img/:n", conId, (req, res) => {
    const ok = imagenes(req.params.id).includes(req.params.n) || ["video.mp4", "portada.png"].includes(req.params.n);
    const f = join(dirDe(req.params.id), req.params.n);
    if (!ok || !existsSync(f)) return res.status(404).end();
    res.sendFile(f);
  });

  app.get("/api/cola/:id", conId, (req, res) =>
    res.json({ meta: leerMeta(req.params.id), caption: leerCaption(req.params.id), imagenes: imagenes(req.params.id), pieza: leerPieza(req.params.id) })
  );

  // Editar el caption devuelve la pieza a borrador: hay que verificarla otra vez.
  app.put("/api/cola/:id/caption", json, conId, (req, res) => {
    const texto = String(req.body?.caption ?? "");
    if (!texto.trim()) return res.status(400).json({ error: "El caption no puede quedar vacío" });
    const meta = leerMeta(req.params.id);
    if (["publicada", "rechazada", "descartada"].includes(meta.estado)) return res.status(409).json({ error: `La pieza está ${meta.estado}` });
    guardarCaption(req.params.id, texto);
    res.json(cambiarEstado(req.params.id, "borrador", "caption editado, falta verificar"));
  });

  app.post("/api/cola/:id/verificar", conId, async (req, res) => {
    try {
      res.json(await verificar(req.params.id));
    } catch (e) {
      err(res, e);
    }
  });

  app.post("/api/cola/:id/aprobar", conId, (req, res) => {
    const meta = leerMeta(req.params.id);
    if (meta.estado !== "verificada") return res.status(409).json({ error: "Solo se aprueba una pieza verificada. Verifícala primero." });
    res.json(cambiarEstado(req.params.id, "aprobada", "aprobada por Diego"));
  });

  app.post("/api/cola/:id/rechazar", json, conId, (req, res) => {
    const meta = leerMeta(req.params.id);
    if (meta.estado === "publicada") return res.status(409).json({ error: "Ya está publicada" });
    res.json(cambiarEstado(req.params.id, "rechazada", String(req.body?.motivo || "rechazada por Diego")));
  });

  // Vuelve a dejar en borrador una pieza rechazada.
  app.post("/api/cola/:id/reabrir", conId, (req, res) => {
    const meta = leerMeta(req.params.id);
    if (meta.estado !== "rechazada") return res.status(409).json({ error: "Solo se reabre una pieza rechazada" });
    res.json(cambiarEstado(req.params.id, "borrador", "reabierta"));
  });

  app.post("/api/cola/:id/publicar", json, conId, async (req, res) => {
    try {
      res.json(req.body?.ya ? await publicarYa(req.params.id, { seco: Boolean(req.body?.seco) }) : await publicarPieza(req.params.id, { seco: Boolean(req.body?.seco), motivo: "manual desde la UI" }));
    } catch (e) {
      err(res, e);
    }
  });

  app.post("/api/cola/:id/aplazar", json, conId, (req, res) => {
    try {
      res.json(aplazar(req.params.id, Math.min(Math.max(Number(req.body?.horas) || 24, 1), 168)));
    } catch (e) {
      err(res, e, 409);
    }
  });

  app.post("/api/cola/generar", json, async (req, res) => {
    const { tipo = "auto", tema, simulado = false, plantilla } = req.body || {};
    try {
      const m = await generarPieza({ tipo, tema: tema || undefined, plantilla: plantilla || undefined, simulado: Boolean(simulado), forzar: Boolean(req.body?.forzar) });
      if (!m) return res.status(200).json({ nada: true, motivo: "Según el calendario hoy no toca generar nada (usa «adelantar» para generar la siguiente)" });
      res.json(m);
    } catch (e) {
      err(res, e);
    }
  });
}
