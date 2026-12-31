import express from "express";
import { env } from "./config/env";
import { conectarDB } from "./config/db";
import { Producto } from "./models/producto.model";
import productosRouter from "./routes/productos.routes";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, servicio: "tienda-service" });
});

app.get("/api/productos", async (req, res) => {
  const filtro: Record<string, unknown> = {};
  if (typeof req.query.tipo === "string" && req.query.tipo) filtro.tipo = req.query.tipo;
  if (req.query.es_chatarra === "true") filtro.es_chatarra = true;
  if (req.query.es_chatarra === "false") filtro.es_chatarra = false;

  const items = await Producto.find(filtro).lean();
  res.json(items);
});

app.get("/api/productos/:sku", async (req, res) => {
  const sku = req.params.sku.trim().toUpperCase();
  const item = await Producto.findOne({ sku }).lean();
  if (!item) return res.status(404).json({ error: "Producto no encontrado" });
  return res.json(item);
});

async function iniciar() {
  await conectarDB();
  app.listen(env.port, () => {
    console.log(`Tienda escuchando en http://localhost:${env.port}`);
  });
}

iniciar().catch((err) => {
  console.error("Error al iniciar tienda-service:", err);
  process.exit(1);
});


app.use("/api/productos", productosRouter);