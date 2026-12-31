import { Schema, model, Document } from "mongoose";

export type TipoProducto = "arma" | "chasis" | "blindaje" | "modulo" | "consumible";

export interface IProducto extends Document {
  sku: string;
  nombre_item: string;
  tipo: TipoProducto;
  precio_final: number;
  es_chatarra: boolean;
  stock_disponible: number;
  createdAt: Date;
  updatedAt: Date;
}

const productoSchema = new Schema<IProducto>(
  {
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    nombre_item: { type: String, required: true, trim: true },
    tipo: {
      type: String,
      required: true,
      enum: ["arma", "chasis", "blindaje", "modulo", "consumible"],
    },
    precio_final: { type: Number, required: true, min: 0 },
    es_chatarra: { type: Boolean, required: true, default: false },
    stock_disponible: { type: Number, required: true, min: 0, default: 0 },
  },
  {
    collection: "productos",
    timestamps: true,
  }
);

export const Producto = model<IProducto>("Producto", productoSchema);