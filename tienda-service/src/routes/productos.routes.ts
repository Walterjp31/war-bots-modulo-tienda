import { Router } from "express";
import { Producto } from "../models/producto.model";

const router = Router();

// GET /api/productos?tipo=arma&es_chatarra=false
router.get("/", async (req, res) => {
  try {
    const filtro: Record<string, unknown> = {};

    if (typeof req.query.tipo === "string" && req.query.tipo.trim() !== "") {
      filtro.tipo = req.query.tipo.trim();
    }

    if (req.query.es_chatarra === "true") {
      filtro.es_chatarra = true;
    } else if (req.query.es_chatarra === "false") {
      filtro.es_chatarra = false;
    }

    const items = await Producto.find(filtro).lean();
    return res.json(items);
  } catch (error) {
    console.error("Error al listar productos:", error);
    return res.status(500).json({ error: "Error interno al consultar productos" });
  }
});

// GET /api/productos/:sku
router.get("/:sku", async (req, res) => {
  try {
    const sku = req.params.sku.trim().toUpperCase();
    const item = await Producto.findOne({ sku }).lean();

    if (!item) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    return res.json(item);
  } catch (error) {
    console.error("Error al buscar producto por SKU:", error);
    return res.status(500).json({ error: "Error interno al buscar producto" });
  }
});

export default router;