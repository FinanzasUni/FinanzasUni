// Endpoints de la pestaña "Cola" de la UI. Solo localhost, sin CORS (ver server.js).
import express from "express";
import { join } from "path";
import { existsSync } from "fs";
import { COLA_DIR, PUBLICACION, AUTO_HORAS, IG_TOKEN, IG_USER_ID, HOSTING } from "./config.js";
import { cambiarEstado, dirDe, guardarCaption, guardarMeta, idValido, imagenes, leerCaption, leerMeta, leerPieza, listar } from "./cola.js";
import { generarPieza } from "./generar.js";
import { verificar } from "./verificar.js";
import { publicarPieza, elegible } from "./publicar.js";
import { describirError } from "./claude.js";

export function rutasCola(app) {
  const json = express.json();
  const err = (res, e, code = 500) => res.status(code).json({ error: e.status ? describirError(e) : e.message });
  const conId = (req, res, next) => (idValido(req.params.id) && existsSync(join(COLA_DIR, req.params.id)) ? next() : res.status(404).json({ error: "Pieza no encontrada" }));

  app.get("/api/cola", (req, res) =>
    res.json({
      publicacion: PUBLICACION,
      auto_horas: AUTO_HORAS,
      instagram: Boolean(IG_TOKEN && IG_USER_ID) ? "configurado" : "sin token (solo prueba en seco)",
      hosting: HOSTING,
      piezas: listar().map((m) => ({ ...m, elegible: elegible(m) })),
    })
  );

  // Imágenes de la cola (solo PNG de una pieza válida).
  app.get("/api/cola/:id/img/:n", conId, (req, res) => {
    if (!imagenes(req.params.id).includes(req.params.n)) return res.status(404).end();
    res.sendFile(join(dirDe(req.params.id), req.params.n));
  });

  app.get("/api/cola/:id", conId, (req, res) =>
    res.json({ meta: leerMeta(req.params.id), caption: leerCaption(req.params.id), imagenes: imagenes(req.params.id), pieza: leerPieza(req.params.id) })
  );

  // Editar el caption devuelve la pieza a borrador: hay que verificarla otra vez.
  app.put("/api/cola/:id/caption", json, conId, (req, res) => {
    const texto = String(req.body?.caption ?? "");
    if (!texto.trim()) return res.status(400).json({ error: "El caption no puede quedar vacío" });
    const meta = leerMeta(req.params.id);
    if (["publicada", "rechazada"].includes(meta.estado)) return res.status(409).json({ error: `La pieza está ${meta.estado}` });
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
      res.json(await publicarPieza(req.params.id, { seco: Boolean(req.body?.seco), motivo: "manual desde la UI" }));
    } catch (e) {
      err(res, e);
    }
  });

  app.post("/api/cola/generar", json, async (req, res) => {
    const { tipo = "auto", tema, simulado = false } = req.body || {};
    try {
      res.json(await generarPieza({ tipo, tema: tema || undefined, simulado: Boolean(simulado) }));
    } catch (e) {
      err(res, e);
    }
  });
}
