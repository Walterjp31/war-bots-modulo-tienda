import { Producto, type IProducto } from '../models/producto.model.js';
import {
  obtenerItemsUsados,
  marcarItemUsadoVendido,
  liberarItemUsado,
} from '../clients/chatarreria.client.js';
import {
  debitarSaldo,
  reembolsarSaldo,
  registrarEquipamiento,
} from '../clients/garaje.client.js';

export type HttpErrorStatus = 400 | 409 | 502;

export class TiendaServiceError extends Error {
  public readonly statusCode: HttpErrorStatus;
  public readonly code: string;

  constructor(statusCode: HttpErrorStatus, code: string, message: string) {
    super(message);
    this.name = 'TiendaServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface CatalogoItemDTO {
  origen: "fabrica" | "chatarreria";
  id: string;
  sku: string;
  nombre_item: string;
  nombre_robot?: string;
  tipo: string;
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

export interface CompraFabricaInput {
  botId: string;
  sku: string;
  cantidad: number;
}

export interface CompraChatarraInput {
  botId: string;
  itemId: string;
}

export interface EventoEmbargoInput {
  eventoId?: string;
  botId: string;
  itemId?: string;
  motivo?: string;
  durabilidadReportada?: number;
  recibidoEn?: string;
}

interface RegistroEmbargo {
  eventoId: string;
  recibidoEn: string;
  payload: EventoEmbargoInput;
}

const eventosEmbargoRegistrados: RegistroEmbargo[] = [];

function normalizarProductoFabrica(doc: IProducto): CatalogoItemDTO {
  return {
    origen: "fabrica",
    id: String(doc._id),
    sku: doc.sku,
    nombre_item: doc.nombre_item,
    nombre_robot: doc.nombre_robot,
    tipo: doc.tipo,
    fuerza_bono: doc.fuerza_bono,
    defensa_bono: doc.defensa_bono,
    durabilidad_max: doc.durabilidad_max,
    durabilidad_actual: doc.durabilidad_actual,
    precio_lista: doc.precio_lista,
    precio_final: doc.precio_final,
    es_chatarra: doc.es_chatarra,
    descuento_porcentaje: doc.descuento_porcentaje,
    imagen_url: doc.imagen_url,
    descripcion: doc.descripcion,
    stock_disponible: doc.stock_disponible,
  };
}

export async function obtenerCatalogoNormalizado(filtros?: {
  tipo?: string;
  incluirChatarra?: boolean;
}): Promise<{ fabrica: CatalogoItemDTO[]; chatarra: CatalogoItemDTO[]; total: number }> {
  const query: Record<string, unknown> = { es_chatarra: false };
  if (filtros?.tipo) {
    query.tipo = filtros.tipo;
  }

  const productosFabrica = await Producto.find(query).exec();
  const fabrica = productosFabrica.map(normalizarProductoFabrica);

  let chatarra: CatalogoItemDTO[] = [];
  if (filtros?.incluirChatarra !== false) {
    try {
      const usados = await obtenerItemsUsados();
      chatarra = usados
        .filter((item) => !filtros?.tipo || item.tipo === filtros.tipo)
.map((item) => ({
  origen: "chatarreria" as const,
  id: item.id,
  sku: item.sku ?? item.id,
  nombre_item: item.nombre_item,
  nombre_robot: item.nombre_robot,
  tipo: item.tipo,
  fuerza_bono: item.fuerza_bono ?? 0,
  defensa_bono: item.defensa_bono ?? 0,
  durabilidad_max: item.durabilidad_max ?? 100,
  durabilidad_actual: item.durabilidad_actual ?? 0,
  precio_lista: item.precio_lista ?? item.precio_final,
  precio_final: item.precio_final,
  es_chatarra: true,
  descuento_porcentaje: item.descuento_porcentaje ?? 0,
  imagen_url: item.imagen_url ?? "https://example.com/renders/chatarra-default.png",
  descripcion: item.descripcion,
  stock_disponible: item.disponible ? 1 : 0,
}))
    } catch {
      throw new TiendaServiceError(
        502,
        'CHATARRERIA_UNAVAILABLE',
        'No se pudo obtener el catálogo usado desde Chatarrería'
      );
    }
  }

  return {
    fabrica,
    chatarra,
    total: fabrica.length + chatarra.length,
  };
}

export async function comprarFabrica(input: CompraFabricaInput) {
  const cantidad = Number(input.cantidad);
  if (!input.botId?.trim() || !input.sku?.trim() || !Number.isInteger(cantidad) || cantidad <= 0) {
    throw new TiendaServiceError(
      400,
      'INVALID_INPUT',
      'Se requieren botId, sku y cantidad entera mayor a 0'
    );
  }

  const productoPrevio = await Producto.findOne({
    sku: input.sku.trim(),
    es_chatarra: false,
  }).exec();

  if (!productoPrevio) {
    throw new TiendaServiceError(400, 'PRODUCT_NOT_FOUND', 'El SKU de fábrica no existe');
  }

  // 1. Reserva/descuento atómico de stock en MongoDB
  const productoReservado = await Producto.findOneAndUpdate(
    {
      sku: input.sku.trim(),
      es_chatarra: false,
      stock_disponible: { $gte: cantidad },
    },
    { $inc: { stock_disponible: -cantidad } },
    { new: true }
  ).exec();

  if (!productoReservado) {
    throw new TiendaServiceError(
      409,
      'INSUFFICIENT_STOCK',
      'Stock insuficiente para completar la compra de fábrica'
    );
  }

  const montoTotal = productoReservado.precio_final * cantidad;

  // 2. Débito en Garaje
  let debitoOk = false;
  try {
    const debito = await debitarSaldo(input.botId, montoTotal, productoReservado.sku);
    if (!debito.ok) {
      await Producto.updateOne(
        { _id: productoReservado._id },
        { $inc: { stock_disponible: cantidad } }
      ).exec();

      const status: HttpErrorStatus = debito.motivo === 'SALDO_INSUFICIENTE' ? 409 : 502;
      throw new TiendaServiceError(
        status,
        debito.motivo ?? 'DEBIT_FAILED',
        debito.mensaje ?? 'No fue posible debitar el saldo en Garaje'
      );
    }
    debitoOk = true;

    // 3. Alta de equipamiento en Garaje
    await registrarEquipamiento(input.botId, {
      sku: productoReservado.sku,
      nombre_item: productoReservado.nombre_item,
      tipo: productoReservado.tipo,
      cantidad,
      es_chatarra: false,
    });

    return {
      estado: 'COMPRA_CONFIRMADA',
      canal: 'fabrica',
      botId: input.botId,
      sku: productoReservado.sku,
      cantidad,
      montoTotal,
      stockRestante: productoReservado.stock_disponible,
    };
  } catch (err) {
    if (err instanceof TiendaServiceError) {
      throw err;
    }

    // Reversión compensatoria si falló el alta tras debitar
    if (debitoOk) {
      await reembolsarSaldo(input.botId, montoTotal, productoReservado.sku).catch(() => undefined);
    }
    await Producto.updateOne(
      { _id: productoReservado._id },
      { $inc: { stock_disponible: cantidad } }
    ).exec();

    throw new TiendaServiceError(
      502,
      'GARAJE_ERROR',
      'Error comunicando con Garaje; se revirtió la operación local'
    );
  }
}

export async function comprarChatarra(input: CompraChatarraInput) {
  if (!input.botId?.trim() || !input.itemId?.trim()) {
    throw new TiendaServiceError(400, 'INVALID_INPUT', 'Se requieren botId e itemId');
  }

  let usados;
  try {
    usados = await obtenerItemsUsados();
  } catch {
    throw new TiendaServiceError(
      502,
      'CHATARRERIA_UNAVAILABLE',
      'No se pudo consultar ítems usados en Chatarrería'
    );
  }

  const item = usados.find((u) => u.id === input.itemId.trim());
  if (!item) {
    throw new TiendaServiceError(400, 'USED_ITEM_NOT_FOUND', 'El ítem usado no existe');
  }
  if (!item.disponible) {
    throw new TiendaServiceError(409, 'USED_ITEM_UNAVAILABLE', 'El ítem usado ya no está disponible');
  }

  let marcado = false;
  let debitado = false;

  try {
    const reserva = await marcarItemUsadoVendido(item.id, input.botId);
    if (!reserva.ok) {
      throw new TiendaServiceError(409, 'RESERVE_FAILED', 'No se pudo reservar el ítem usado');
    }
    marcado = true;

    const debito = await debitarSaldo(input.botId, item.precio_final, item.id);
    if (!debito.ok) {
      await liberarItemUsado(item.id).catch(() => undefined);
      const status: HttpErrorStatus = debito.motivo === 'SALDO_INSUFICIENTE' ? 409 : 502;
      throw new TiendaServiceError(status, debito.motivo ?? 'DEBIT_FAILED', 'Fallo al debitar saldo');
    }
    debitado = true;

    await registrarEquipamiento(input.botId, {
      sku: item.sku ?? item.id,
      nombre_item: item.nombre_item,
      tipo: item.tipo,
      cantidad: 1,
      es_chatarra: true,
    });

    return {
      estado: 'COMPRA_CONFIRMADA',
      canal: 'chatarreria',
      botId: input.botId,
      itemId: item.id,
      montoTotal: item.precio_final,
    };
  } catch (err) {
    if (err instanceof TiendaServiceError) {
      throw err;
    }

    if (debitado) {
      await reembolsarSaldo(input.botId, item.precio_final, item.id).catch(() => undefined);
    }
    if (marcado) {
      await liberarItemUsado(item.id).catch(() => undefined);
    }

    throw new TiendaServiceError(
      502,
      'EXTERNAL_TRANSACTION_FAILED',
      'Fallo en transacción de chatarra; se aplicó reversión compensatoria'
    );
  }
}

export function registrarEmbargo(payload: EventoEmbargoInput): RegistroEmbargo {
  if (!payload?.botId?.trim()) {
    throw new TiendaServiceError(400, 'INVALID_WEBHOOK_PAYLOAD', 'El webhook requiere botId');
  }

  const registro: RegistroEmbargo = {
    eventoId: payload.eventoId?.trim() || `emb-${Date.now()}`,
    recibidoEn: payload.recibidoEn || new Date().toISOString(),
    payload,
  };

  eventosEmbargoRegistrados.push(registro);
  return registro;
}

export function listarEventosEmbargo(): RegistroEmbargo[] {
  return [...eventosEmbargoRegistrados];
}