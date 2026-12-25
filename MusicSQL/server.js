import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();
const port = Number(process.env.PORT || 3001);
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'trang',
  waitForConnections: true,
  connectionLimit: 5,
});

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (_request, response) => {
  try {
    const [rows] = await pool.query('SELECT DATABASE() AS databaseName');
    response.json({ connected: true, database: rows[0].databaseName });
  } catch (error) {
    response.status(503).json({ connected: false, error: error.message });
  }
});

app.post('/api/query', async (request, response) => {
  const { sql } = request.body ?? {};
  if (typeof sql !== 'string' || !sql.trim()) {
    response.status(400).json({ error: 'Vui lòng nhập câu lệnh SQL.' });
    return;
  }

  try {
    const [result, fields] = await pool.query(sql);
    const rows = Array.isArray(result) ? result : [];
    response.json({
      rows,
      columns: fields?.map((field) => field.name) ?? [],
      affected: Array.isArray(result) ? rows.length : result.affectedRows,
    });
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
});

app.listen(port, '127.0.0.1', () => {
  console.log(`SQL Studio API listening at http://127.0.0.1:${port}`);
});
