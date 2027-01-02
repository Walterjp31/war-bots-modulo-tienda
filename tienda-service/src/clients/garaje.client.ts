import type { ResultadoOperacion } from "../mocks/external.mock.js";

const USE_MOCKS = process.env.USE_MOCKS !== "false";
const GARAJE_URL = process.env.GARAJE_URL || "http://localhost:3003";

export interface EquipamientoPayload {
  sku: string;
  nombre_item: string;
  tipo: string;
  cantidad: number;
  es_chatarra: boolean;
}

export async function debitarSaldo(jugadorId: string, monto: number, concepto: string): Promise<ResultadoOperacion> {
  if (USE_MOCKS) {
    void jugadorId;
    void monto;
    void concepto;
    return { ok: true };
  }
  const res = await fetch(`${GARAJE_URL}/api/v1/jugadores/${encodeURIComponent(jugadorId)}/saldo`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monto, concepto, tipo: "DEBITO" }),
  });
  return res.ok ? { ok: true } : { ok: false, motivo: "DEBIT_FAILED", mensaje: `Garaje HTTP ${res.status}` };
}

export async function reembolsarSaldo(jugadorId: string, monto: number, concepto: string): Promise<ResultadoOperacion> {
  if (USE_MOCKS) {
    void jugadorId;
    void monto;
    void concepto;
    return { ok: true };
  }
  const res = await fetch(`${GARAJE_URL}/api/v1/jugadores/${encodeURIComponent(jugadorId)}/saldo`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monto, concepto, tipo: "REEMBOLSO" }),
  });
  return { ok: res.ok };
}

export async function registrarEquipamiento(jugadorId: string, payload: EquipamientoPayload): Promise<{ agregado: boolean }> {
  if (USE_MOCKS) {
    void jugadorId;
    void payload;
    return { agregado: true };
  }
  const res = await fetch(`${GARAJE_URL}/api/v1/jugadores/${encodeURIComponent(jugadorId)}/inventario`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item_payload: payload }),
  });
  if (!res.ok) throw new Error(`Garaje inventario HTTP ${res.status}`);
  return { agregado: true };
}