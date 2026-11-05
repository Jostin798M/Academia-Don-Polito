// Prepara la base: esquema privado, tabla y un usuario que solo puede tocar esa tabla. No imprime contraseñas.
// Uso: node plataforma/nube/preparar.mjs <host-del-pooler>
import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { opcionesConexion } from "./almacen.mjs";

const PRIVADO = join(dirname(fileURLToPath(import.meta.url)), "..", "profesor");
const env = Object.fromEntries(readFileSync(join(PRIVADO, "nube.env"), "utf8").trim().split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)));
const host = process.argv[2];
const ca = readFileSync(join(PRIVADO, "nube-ca.pem"), "utf8");
const admin = new pg.Client(opcionesConexion(`postgres://postgres.${env.SUPABASE_REF}:${env.SUPABASE_DB_ADMIN_PASS}@${host}:5432/postgres`, ca));
await admin.connect();
const clave = randomBytes(24).toString("hex");
await admin.query(`
  CREATE SCHEMA IF NOT EXISTS academia;
  REVOKE ALL ON SCHEMA academia FROM PUBLIC, anon, authenticated;
  CREATE TABLE IF NOT EXISTS academia.estado (clave text PRIMARY KEY, valor json NOT NULL, actualizado timestamptz NOT NULL DEFAULT now());
  ALTER TABLE academia.estado ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON academia.estado FROM PUBLIC, anon, authenticated;
  DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'academia_api') THEN CREATE ROLE academia_api LOGIN NOINHERIT NOCREATEDB NOCREATEROLE NOBYPASSRLS; END IF;
  END $$;
  ALTER ROLE academia_api PASSWORD '${clave}';
  GRANT USAGE ON SCHEMA academia TO academia_api;
  GRANT SELECT, INSERT, UPDATE ON academia.estado TO academia_api;
  DROP POLICY IF EXISTS solo_api ON academia.estado;
  CREATE POLICY solo_api ON academia.estado TO academia_api USING (true) WITH CHECK (true);
`);
await admin.end();
appendFileSync(join(PRIVADO, "nube.env"), `DATABASE_URL=postgres://academia_api.${env.SUPABASE_REF}:${clave}@${host}:6543/postgres\n`);
console.log("Base preparada.");
