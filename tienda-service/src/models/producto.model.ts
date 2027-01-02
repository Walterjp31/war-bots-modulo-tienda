import { Schema, model, Document } from "mongoose";

export type TipoProducto = "chasis" | "arma" | "escudo" | "motor";

export interface IProducto extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}

const productoSchema = new Schema<IProducto>(
  {
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    nombre_item: { type: String, required: true, trim: true },
    nombre_robot: { type: String, required: false, trim: true },
    tipo: {
      type: String,
      required: true,
      enum: ["chasis", "arma", "escudo", "motor"],
    },
    fuerza_bono: { type: Number, required: true, min: 0, max: 200 },
    defensa_bono: { type: Number, required: true, min: 0, max: 200 },
    durabilidad_max: { type: Number, required: true, default: 100.0 },
    durabilidad_actual: { type: Number, required: true, min: 0, max: 100.0, default: 100.0 },
    precio_lista: { type: Number, required: true, min: 0 },
    precio_final: { type: Number, required: true, min: 0 },
    es_chatarra: { type: Boolean, required: true, default: false },
    descuento_porcentaje: { type: Number, required: true, min: 0, max: 80.0, default: 0.0 },
    imagen_url: { type: String, required: true, trim: true },
    descripcion: { type: String, required: false, trim: true },
    stock_disponible: { type: Number, required: true, min: 0, default: 0 },
  },
  {
    collection: "productos",
    timestamps: true,
  }
);

export const Producto = model<IProducto>("Producto", productoSchema);