const express = require('express')
const mysql = require('mysql2');
const app = express()

app.use(express.json());

const port = 3000

// Use the database/schema defined in the SQL script: `mydb`.
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  database: 'mydb'
});

// Create a PROCESO_PERSONALIZADO
app.post('/proceso', async (req, res) => {
  const { id_proceso, tipo_proceso, descripcion_total, descripcion_rutina_actual } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO `PROCESO_PERSONALIZADO` (`id_proceso`, `tipo_proceso`, `descripcion_total`, `descripcion_rutina_actual`) VALUES (?, ?, ?, ?)',
      [id_proceso, tipo_proceso, descripcion_total, descripcion_rutina_actual]
    )
    if (result.affectedRows > 0) return res.status(201).send('Proceso creado')
    return res.status(400).send('No se pudo crear el proceso')
  } catch (err) {
    return res.status(500).send(err.message)
  }
})

// Create a MEMBRESIA
app.post('/membresia', async (req, res) => {
  const { id_membresia, estado_membresia, tipo_membresia } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO `MEMBRESIA` (`id_membresia`, `estado_membresia`, `tipo_membresia`) VALUES (?, ?, ?)',
      [id_membresia, estado_membresia, tipo_membresia]
    )
    if (result.affectedRows > 0) return res.status(201).send('Membresía creada')
    return res.status(400).send('No se pudo crear la membresía')
  } catch (err) {
    return res.status(500).send(err.message)
  }
})

// Create a USUARIO
app.post('/usuario', async (req, res) => {
  const { id_cliente, identificacion_cliente, nombre_cliente, rh_cliente, eps_cliente, PROCESO_PERSONALIZADO_id_proceso, MEMBRESIA_id_membresia } = req.body
  try {
    const [result] = await pool.promise().query(
      'INSERT INTO `USUARIO` (`id_cliente`, `identificacion_cliente`, `nombre_cliente`, `rh_cliente`, `eps_cliente`, `PROCESO_PERSONALIZADO_id_proceso`, `MEMBRESIA_id_membresia`) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id_cliente, identificacion_cliente, nombre_cliente, rh_cliente, eps_cliente, PROCESO_PERSONALIZADO_id_proceso, MEMBRESIA_id_membresia]
    )
    if (result.affectedRows > 0) return res.status(201).send('Usuario creado')
    return res.status(400).send('No se pudo crear el usuario')
  } catch (err) {
    return res.status(500).send(err.message)
  }
})

// List all usuarios
app.get('/usuarios', async (req, res) => {
  try {
    const [rows] = await pool.promise().query('SELECT * FROM `USUARIO`')
    return res.json(rows)
  } catch (err) {
    return res.status(500).send(err.message)
  }
})

app.listen(port, () => {
  console.log(`Server listening on port ${port}`)
})
