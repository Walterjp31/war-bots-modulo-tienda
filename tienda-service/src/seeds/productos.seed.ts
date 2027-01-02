import "dotenv/config";
import mongoose from "mongoose";
import { Producto, type TipoProducto } from "../models/producto.model.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/tienda_db";

interface SeedProducto {
  sku: string;
  nombre_item: string;
  nombre_robot?: string;
  tipo: TipoProducto;
  fuerza_bono: number;
  defensa_bono: number;
  durabilidad_max: number;
  durabilidad_actual: number;
  precio_lista: number;
  precio_final: number;
  es_chatarra: boolean;
  descuento_porcentaje: number;
  imagen_url: string;
  descripcion?: string;
  stock_disponible: number;
}

const ITEMS_BASE: SeedProducto[] = [
  {
    sku: "SKU-LASER-X1",
    nombre_item: "Cañón Láser Mk.I",
    tipo: "arma",
    fuerza_bono: 45,
    defensa_bono: 0,
    durabilidad_max: 100.0,
    durabilidad_actual: 100.0,
    precio_lista: 600,
    precio_final: 600,
    es_chatarra: false,
    descuento_porcentaje: 0.0,
    imagen_url: "https://example.com/renders/laser-x1.png",
    descripcion: "Arma de energía de fábrica con rendimiento óptimo.",
    stock_disponible: 10,
  },
  {
    sku: "SKU-CHASIS-M2",
    nombre_item: "Chasis Mediano Acero",
    tipo: "chasis",
    fuerza_bono: 15,
    defensa_bono: 40,
    durabilidad_max: 100.0,
    durabilidad_actual: 100.0,
    precio_lista: 500,
    precio_final: 500,
    es_chatarra: false,
    descuento_porcentaje: 0.0,
    imagen_url: "https://example.com/renders/chasis-m2.png",
    descripcion: "Estructura base de acero reforzado.",
    stock_disponible: 6,
  },
  {
    sku: "SKU-ESCUDO-R1",
    nombre_item: "Escudo Reactivo Ligero",
    tipo: "escudo",
    fuerza_bono: 0,
    defensa_bono: 35,
    durabilidad_max: 100.0,
    durabilidad_actual: 100.0,
    precio_lista: 320,
    precio_final: 320,
    es_chatarra: false,
    descuento_porcentaje: 0.0,
    imagen_url: "https://example.com/renders/escudo-r1.png",
    descripcion: "Blindaje reactivo para mitigación de impacto.",
    stock_disponible: 15,
  },
  {
    sku: "SKU-MOTOR-V8",
    nombre_item: "Motor de Torque Industrial",
    tipo: "motor",
    fuerza_bono: 20,
    defensa_bono: 10,
    durabilidad_max: 100.0,
    durabilidad_actual: 100.0,
    precio_lista: 380,
    precio_final: 380,
    es_chatarra: false,
    descuento_porcentaje: 0.0,
    imagen_url: "https://example.com/renders/motor-v8.png",
    descripcion: "Propulsor de alta tracción para combate 1v1.",
    stock_disponible: 8,
  },
];

async function runSeed() {
  await mongoose.connect(MONGO_URI);

  for (const item of ITEMS_BASE) {
    await Producto.updateOne({ sku: item.sku }, { $set: item }, { upsert: true });
  }

  console.log(`Seed completado en ${MONGO_URI} (${ITEMS_BASE.length} ítems base)`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Error ejecutando seed:", err);
  process.exit(1);
});