// Datos en Postgres (Supabase): una fila por cada parte del estado, y un pedido a la vez gracias a un candado de la base.
import pg from "pg";

const CANDADO = 727001;

export function opcionesConexion(url, ca) {
  const u = new URL(url);
  return { connectionString: url, ssl: { ca, rejectUnauthorized: true, servername: u.hostname } };
}

export function crearAlmacen(url, ca) {
  const pool = new pg.Pool({ ...opcionesConexion(url, ca), max: 1, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
  pool.on("error", (e) => console.error(e));
  return {
    async transaccion({ conApuntes }, trabajo) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        await c.query("SELECT pg_advisory_xact_lock($1)", [CANDADO]);
        const { rows } = await c.query(conApuntes ? "SELECT clave, valor FROM academia.estado" : "SELECT clave, valor FROM academia.estado WHERE clave <> 'apuntes'");
        const cambios = await trabajo(Object.fromEntries(rows.map((r) => [r.clave, r.valor])));
        for (const [clave, texto] of Object.entries(cambios)) {
          await c.query("INSERT INTO academia.estado (clave, valor) VALUES ($1, $2::json) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado = now()", [clave, texto]);
        }
        await c.query("COMMIT");
      } catch (e) {
        await c.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        c.release();
      }
    },
  };
}
