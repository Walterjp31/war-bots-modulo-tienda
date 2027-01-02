export interface ItemUsadoDTO {
  id: string;
  sku?: string;
  nombre_item: string;
  nombre_robot?: string;
  tipo: "chasis" | "arma" | "escudo" | "motor";
  disponible: boolean;
  precio_lista?: number;
  precio_final: number;
  descuento_porcentaje?: number;
  fuerza_bono?: number;
  defensa_bono?: number;
  durabilidad_max?: number;
  durabilidad_actual?: number;
  imagen_url?: string;
  descripcion?: string;
}
export interface ResultadoOperacion {
  ok: boolean;
  motivo?: string;
  mensaje?: string;
}

export const MOCK_ITEMS_USADOS: ItemUsadoDTO[] = [
  {
    id: "CHAT-01",
    sku: "SKU-CHAT-99",
    nombre_item: "Cañón Láser Reacondicionado",
    tipo: "arma",
    disponible: true,
    precio_lista: 600,
    precio_final: 240,
    descuento_porcentaje: 60.0,
    fuerza_bono: 38,
    defensa_bono: 0,
    durabilidad_max: 100.0,
    durabilidad_actual: 62.0,
    imagen_url: "https://example.com/renders/chat-laser-99.png",
    descripcion: "Recuperado de La Chatarrería con 62% HP; requiere calibración previa.",
  },
  {
    id: "CHAT-02",
    sku: "SKU-CHAT-CHASIS-04",
    nombre_item: "Chasis Titán Embargado",
    nombre_robot: "Valkyrie-IV",
    tipo: "chasis",
    disponible: true,
    precio_lista: 900,
    precio_final: 360,
    descuento_porcentaje: 60.0,
    fuerza_bono: 25,
    defensa_bono: 55,
    durabilidad_max: 100.0,
    durabilidad_actual: 48.5,
    imagen_url: "https://example.com/renders/chat-chasis-04.png",
    descripcion: "Chasis confiscado tras combate 1v1; conserva núcleo operativo.",
  },
];