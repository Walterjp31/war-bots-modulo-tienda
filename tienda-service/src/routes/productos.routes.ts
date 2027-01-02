import { Router } from "express";
import { Producto, type TipoProducto } from "../models/producto.model.js";

const TIPOS_VALIDOS: readonly TipoProducto[] = ["chasis", "arma", "escudo", "motor"];
const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const filtro: Record<string, unknown> = {};

    if (typeof req.query.tipo === "string" && req.query.tipo.trim() !== "") {
      const tipo = req.query.tipo.trim().toLowerCase() as TipoProducto;
      if (!TIPOS_VALIDOS.includes(tipo)) {
        res.status(400).json({ error: "Tipo de producto inválido" });
        return;
      }
      filtro.tipo = tipo;
    }

    if (req.query.es_chatarra === "true" || req.query.es_chatarra === "false") {
      filtro.es_chatarra = req.query.es_chatarra === "true";
    }

    if (typeof req.query.precio_max === "string" && req.query.precio_max.trim() !== "") {
      const max = Number(req.query.precio_max);
      if (Number.isNaN(max) || max < 0) {
        res.status(400).json({ error: "precio_max debe ser un número >= 0" });
        return;
      }
      filtro.precio_final = { $lte: max };
    }

    const productos = await Producto.find(filtro).lean().exec();
    res.json(productos);
  } catch (err) {
    next(err);
  }
});

router.get("/:sku", async (req, res, next) => {
  try {
    const sku = req.params.sku.trim().toUpperCase();
    const producto = await Producto.findOne({ sku }).lean().exec();
    if (!producto) {
      res.status(404).json({ error: "Producto no encontrado" });
      return;
    }
    res.json(producto);
  } catch (err) {
    next(err);
  }
});

export default router;