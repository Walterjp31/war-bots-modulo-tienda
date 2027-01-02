import { MOCK_ITEMS_USADOS, type ItemUsadoDTO, type ResultadoOperacion } from "../mocks/external.mock.js";

const USE_MOCKS = process.env.USE_MOCKS !== "false";
const CHATARRERIA_URL = process.env.CHATARRERIA_URL || "http://localhost:3002";

export async function obtenerItemsUsados(): Promise<ItemUsadoDTO[]> {
  if (USE_MOCKS) {
    return MOCK_ITEMS_USADOS.map((item) => ({ ...item }));
  }
  const res = await fetch(`${CHATARRERIA_URL}/api/v1/chatarreria/items?disponible=true`);
  if (!res.ok) throw new Error(`Chatarreria HTTP ${res.status}`);
  const data = (await res.json()) as { items_chatarra?: ItemUsadoDTO[] };
  return data.items_chatarra ?? [];
}

export async function marcarItemUsadoVendido(itemId: string, compradorId: string): Promise<ResultadoOperacion> {
  if (USE_MOCKS) {
    const item = MOCK_ITEMS_USADOS.find((i) => i.id === itemId);
    if (!item || !item.disponible) return { ok: false, motivo: "NO_DISPONIBLE" };
    item.disponible = false;
    void compradorId;
    return { ok: true };
  }
  const res = await fetch(`${CHATARRERIA_URL}/api/v1/chatarreria/descontar-stock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item_id: itemId, comprador_id: compradorId }),
  });
  return { ok: res.ok };
}

export async function liberarItemUsado(itemId: string): Promise<ResultadoOperacion> {
  if (USE_MOCKS) {
    const item = MOCK_ITEMS_USADOS.find((i) => i.id === itemId);
    if (item) item.disponible = true;
    return { ok: true };
  }
  void itemId;
  return { ok: true };
}