import { Router, type Request, type Response, type NextFunction } from "express";
import {
  obtenerCatalogoNormalizado,
  comprarFabrica,
  comprarChatarra,
  registrarEmbargo,
  listarEventosEmbargo,
  TiendaServiceError,
} from "../services/tienda.service.js";
import type { TipoProducto } from "../models/producto.model.js";

const TIPOS_VALIDOS: readonly TipoProducto[] = ["chasis", "arma", "escudo", "motor"];
const router = Router();

function manejarError(err: unknown, res: Response, next: NextFunction): void {
  if (err instanceof TiendaServiceError) {
    res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
    return;
  }
  next(err);
}

// GET /api/v1/tienda/catalogo?tipo=&es_chatarra=&precio_max=
router.get("/catalogo", async (req: Request, res: Response, next: NextFunction) => {
  try {
    let tipo: TipoProducto | undefined;
    if (typeof req.query.tipo === "string" && req.query.tipo.trim() !== "") {
      const candidato = req.query.tipo.trim().toLowerCase() as TipoProducto;
      if (!TIPOS_VALIDOS.includes(candidato)) {
        res.status(400).json({ error: "INVALID_TIPO", message: "Tipo de producto inválido" });
        return;
      }
      tipo = candidato;
    }

    let incluirChatarra = true;
    let soloChatarra = false;
    if (req.query.es_chatarra === "false") {
      incluirChatarra = false;
    } else if (req.query.es_chatarra === "true") {
      soloChatarra = true;
    }

    let precioMax: number | undefined;
    if (typeof req.query.precio_max === "string" && req.query.precio_max.trim() !== "") {
      const parsed = Number(req.query.precio_max);
      if (Number.isNaN(parsed) || parsed < 0) {
        res.status(400).json({ error: "INVALID_PRECIO_MAX", message: "precio_max debe ser >= 0" });
        return;
      }
      precioMax = parsed;
    }

    const catalogo = await obtenerCatalogoNormalizado({ tipo, incluirChatarra });

    const filtrarPrecio = (precio: number) => (precioMax === undefined ? true : precio <= precioMax);
    const fabrica = soloChatarra ? [] : catalogo.fabrica.filter((i) => filtrarPrecio(i.precio_final));
    const chatarra = catalogo.chatarra.filter((i) => filtrarPrecio(i.precio_final));
    const items = [...fabrica, ...chatarra];

    res.json({
      items,
      total: items.length,
      fabrica,
      chatarra,
    });
  } catch (err) {
    manejarError(err, res, next);
  }
});

// POST /api/v1/tienda/comprar-fabrica
router.post("/comprar-fabrica", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body ?? {};
    const botId = String(body.jugador_id ?? body.botId ?? "").trim();
    const sku = String(body.sku ?? "").trim();
    const cantidad = Number(body.cantidad);

    const resultado = await comprarFabrica({ botId, sku, cantidad });
    res.status(201).json(resultado);
  } catch (err) {
    manejarError(err, res, next);
  }
});

// POST /api/v1/tienda/comprar-chatarra
router.post("/comprar-chatarra", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body ?? {};
    const botId = String(body.jugador_id ?? body.botId ?? "").trim();
    const itemId = String(body.item_chatarra_id ?? body.itemId ?? "").trim();

    const resultado = await comprarChatarra({ botId, itemId });
    res.status(201).json(resultado);
  } catch (err) {
    manejarError(err, res, next);
  }
});

// POST /api/v1/tienda/eventos/embargo
router.post("/eventos/embargo", (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body ?? {};
    const registro = registrarEmbargo({
      eventoId: body.eventoId,
      botId: String(body.robot_id ?? body.botId ?? "").trim(),
      itemId: body.piezas_embargadas ? JSON.stringify(body.piezas_embargadas) : body.itemId,
      motivo: body.motivo ?? "EMBARGO_CRITICO",
      durabilidadReportada: body.hp_final ?? body.durabilidadReportada,
    });

    res.status(202).json({
      recibido: true,
      evento: registro,
    });
  } catch (err) {
    manejarError(err, res, next);
  }
});

// GET /api/v1/tienda/eventos/embargo (útil para verificar en pruebas)
router.get("/eventos/embargo", (_req: Request, res: Response) => {
  const eventos = listarEventosEmbargo();
  res.json({ total: eventos.length, eventos });
});

export default router;