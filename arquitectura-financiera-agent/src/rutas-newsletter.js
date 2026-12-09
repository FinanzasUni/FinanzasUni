// Endpoints de la sección "Newsletter" de la pestaña Cola. Solo localhost.
import express from "express";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { describirError } from "./claude.js";
import { mailerliteActivo } from "./mailerlite.js";
import { autocorregirNewsletter, camposEditables, dirNewsletter, editarNewsletter, idNewsletterValido, leerContenidoN, leerMetaN, listarNewsletters, rechazarNewsletter, reabrirNewsletter, verificarNewsletter } from "./newsletter.js";

export function rutasNewsletter(app) {
  const json = express.json({ limit: "1mb" });
  const err = (res, e, code = 500) => res.status(code).json({ error: e.status ? describirError(e) : e.message });
  const conId = (req, res, next) => (idNewsletterValido(req.params.id) && existsSync(join(dirNewsletter(req.params.id), "meta.json")) ? next() : res.status(404).json({ error: "Newsletter no encontrada" }));

  app.get("/api/newsletter", (req, res) => res.json({ envio: mailerliteActivo() ? "activo" : "desactivado (falta dominio, MAILERLITE_API_KEY y NEWSLETTER_ENVIO=1)", newsletters: listarNewsletters() }));

  app.get("/api/newsletter/:id", conId, (req, res) => {
    const c = leerContenidoN(req.params.id);
    res.json({ meta: leerMetaN(req.params.id), campos: camposEditables(c), md: readFileSync(join(dirNewsletter(req.params.id), "newsletter.md"), "utf8") });
  });

  // HTML para el iframe de vista previa (con CSP sin scripts).
  app.get("/api/newsletter/:id/html", conId, (req, res) => {
    res.set("Content-Security-Policy", "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'");
    res.type("html").send(readFileSync(join(dirNewsletter(req.params.id), "newsletter.html"), "utf8"));
  });

  app.put("/api/newsletter/:id", json, conId, (req, res) => {
    try {
      res.json(editarNewsletter(req.params.id, req.body?.campos));
    } catch (e) {
      err(res, e, 409);
    }
  });
  app.post("/api/newsletter/:id/verificar", conId, async (req, res) => {
    try {
      let m = await verificarNewsletter(req.params.id);
      if (m.bloqueada && !req.body?.sin_corregir) m = await autocorregirNewsletter(req.params.id);
      res.json(m);
    } catch (e) {
      err(res, e);
    }
  });
  app.post("/api/newsletter/:id/rechazar", json, conId, async (req, res) => {
    try {
      res.json(await rechazarNewsletter(req.params.id, String(req.body?.motivo || "rechazada por Diego")));
    } catch (e) {
      err(res, e, 409);
    }
  });
  app.post("/api/newsletter/:id/reabrir", conId, (req, res) => {
    try {
      res.json(reabrirNewsletter(req.params.id));
    } catch (e) {
      err(res, e, 409);
    }
  });
}
