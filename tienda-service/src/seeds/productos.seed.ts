import mongoose from "mongoose";
import { env } from "../config/env";
import { Producto } from "../models/producto.model";

const CATALOGO_INICIAL = [
  {
    sku: "ARM-LAS-01",
    nombre_item: "Cañón Láser Mk.I",
    tipo: "arma" as const,
    precio_final: 1200,
    es_chatarra: false,
    stock_disponible: 10,
  },
  {
    sku: "CHS-MED-02",
    nombre_item: "Chasis Mediano Acero",
    tipo: "chasis" as const,
    precio_final: 950,
    es_chatarra: false,
    stock_disponible: 6,
  },
  {
    sku: "BLD-REA-01",
    nombre_item: "Placa Reactiva Ligera",
    tipo: "blindaje" as const,
    precio_final: 540,
    es_chatarra: false,
    stock_disponible: 15,
  },
  {
    sku: "MOD-RAD-01",
    nombre_item: "Sensor de Telemetría",
    tipo: "modulo" as const,
    precio_final: 380,
    es_chatarra: false,
    stock_disponible: 8,
  },
];

async function seed() {
  await mongoose.connect(env.mongoUri);

  for (const item of CATALOGO_INICIAL) {
    await Producto.updateOne(
      { sku: item.sku },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  console.log(`Seed completado en ${env.mongoUri} (${CATALOGO_INICIAL.length} ítems base)`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Error en seed:", err);
  process.exit(1);
});