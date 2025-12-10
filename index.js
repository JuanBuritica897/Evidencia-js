const express = require('express')
const mysql = require('mysql2')
const path = require('path')

const app = express()
app.use(express.json())

const port = process.env.PORT || 3000

// Read DB connection from environment variables (suitable for Render + PlanetScale)
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mydb',
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
  waitForConnections: true,
  connectionLimit: process.env.DB_CONN_LIMIT ? parseInt(process.env.DB_CONN_LIMIT, 10) : 10,
  queueLimit: 0
}

// If SSL is required (PlanetScale), set DB_SSL to '1' in env; this will enable insecure TLS (rejectUnauthorized=false)
if (process.env.DB_SSL && process.env.DB_SSL !== '0') {
  dbConfig.ssl = { rejectUnauthorized: false }
}

const pool = mysql.createPool(dbConfig)

// Serve frontend static files from the Frontend folder (single backend serves UI)
app.use(express.static(path.join(__dirname, '..', 'Frontend')))

// Root healthcheck
app.get('/', (req, res) => res.send('Backend running'))

// PROCESO_PERSONALIZADO
app.post('/api/proceso', async (req, res) => {
  const { id_proceso, tipo_proceso, descripcion_total, descripcion_rutina_actual } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO `PROCESO_PERSONALIZADO` (`id_proceso`, `tipo_proceso`, `descripcion_total`, `descripcion_rutina_actual`) VALUES (?, ?, ?, ?)',
      [id_proceso, tipo_proceso, descripcion_total, descripcion_rutina_actual]
    )
    if (result.affectedRows > 0) return res.status(201).send('Proceso creado')
    return res.status(400).send('No se pudo crear el proceso')
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// MEMBRESIA
app.post('/api/membresia', async (req, res) => {
  const { id_membresia, estado_membresia, tipo_membresia } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO MEMBRESIA (id_membresia, estado_membresia, tipo_membresia) VALUES (?, ?, ?)',
      [id_membresia, estado_membresia, tipo_membresia]
    )
    if (result.affectedRows > 0) return res.status(201).send('Membresía creada')
    return res.status(400).send('No se pudo crear la membresía')
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// USUARIOS (simple list)
app.get('/api/usuarios', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT id_trabajador, nombre_trabajador FROM USUARIO')
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// INVENTARIO
app.get('/api/inventario', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT id_elemento, nombre_elemento, descripcion_elemento, categoria_elemento, estadonumero_elemento FROM INVENTARIO')
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// TIENDA - list
app.get('/api/tienda', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT id_producto, categoria_producto, nombre_producto, descripcion_producto, precio_producto, disponibles_producto, ADMINISTRADOR_id_admin FROM TIENDA_VIRTUAL')
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// TIENDA - add
app.post('/api/tienda', async (req, res) => {
  const { id_producto, categoria_producto, nombre_producto, descripcion_producto, precio_producto, disponibles_producto, ADMINISTRADOR_id_admin } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO TIENDA_VIRTUAL (id_producto, categoria_producto, nombre_producto, descripcion_producto, precio_producto, disponibles_producto, ADMINISTRADOR_id_admin) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id_producto, categoria_producto, nombre_producto, descripcion_producto, precio_producto, disponibles_producto, ADMINISTRADOR_id_admin]
    )
    return res.status(201).json({ ok: true, affectedRows: result.affectedRows })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// BIBLIOTECA - list
app.get('/api/biblioteca', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT id_multimedia, titulo_multimedia, descripcion_multimedia FROM BIBLIOTECA_VIRTUAL')
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// BIBLIOTECA - add
app.post('/api/biblioteca', async (req, res) => {
  const { id_multimedia, titulo_multimedia, descripcion_multimedia } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO BIBLIOTECA_VIRTUAL (id_multimedia, titulo_multimedia, descripcion_multimedia) VALUES (?, ?, ?)',
      [id_multimedia, titulo_multimedia, descripcion_multimedia]
    )
    return res.status(201).json({ ok: true, affectedRows: result.affectedRows })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// PAGOS - historial
app.get('/api/pagos/historial', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT * FROM PAGO_NOMINA')
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// PAGOS - estado actual (summary)
app.get('/api/pagos/estado', async (req, res) => {
  try {
    const [latestRows] = await pool.promise().query('SELECT * FROM PAGO_NOMINA ORDER BY id_trabajador DESC LIMIT 1')
    const [countRows] = await pool.promise().query('SELECT COUNT(*) as total FROM PAGO_NOMINA')
    const latest = latestRows && latestRows.length ? latestRows[0] : null
    const total = countRows && countRows.length ? countRows[0].total : 0
    return res.json({ latest, total })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// TIEMPO - registrar (creates REGISTRO_TIEMPOS if necessary)
app.post('/api/tiempo', async (req, res) => {
  const { tipo, timestamp, trabajador_id } = req.body
  try {
    await pool.promise().query(`CREATE TABLE IF NOT EXISTS REGISTRO_TIEMPOS (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tipo VARCHAR(100) NOT NULL,
      ts DATETIME NOT NULL,
      trabajador_id INT DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8;`)

    const dt = timestamp ? new Date(timestamp) : new Date()
    const formatted = dt.toISOString().slice(0, 19).replace('T', ' ')
    const [result] = await pool.promise().query('INSERT INTO REGISTRO_TIEMPOS (tipo, ts, trabajador_id) VALUES (?, ?, ?)', [tipo || 'accion', formatted, trabajador_id || 1])
    return res.status(201).json({ ok: true, insertId: result.insertId })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.listen(port, () => {
  console.log(`Server listening on port ${port}`)
})
