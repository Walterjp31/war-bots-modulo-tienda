import dotenv from "dotenv";

dotenv.config();

function leerRequerida(nombre: string, fallback?: string): string {
  const valor = process.env[nombre] ?? fallback;
  if (!valor) {
    throw new Error(`Falta la variable de entorno obligatoria: ${nombre}`);
  }
  return valor;
}

function leerBooleano(nombre: string, fallback: boolean): boolean {
  const raw = process.env[nombre];
  if (!raw) return fallback;
  return raw.toLowerCase() === "true";
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  mongoUri: leerRequerida("MONGO_URI", "mongodb://localhost:27017/tienda_db"),
  useMocks: leerBooleano("USE_MOCKS", true),
  garajeUrl: leerRequerida("GARAJE_URL", "http://localhost:3002"),
  chatarreriaUrl: leerRequerida("CHATARRERIA_URL", "http://localhost:3003"),
  arenaUrl: leerRequerida("ARENA_URL", "http://localhost:3004"),
};