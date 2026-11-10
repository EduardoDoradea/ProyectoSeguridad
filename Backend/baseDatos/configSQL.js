import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

//DE FORMA LOCAL CON POSTGREES SQL 

export const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Error al conectar con la base de datos PostgreSQL:', err.stack);
    } else {
        console.log('Conexión exitosa a PostgreSQL local. Fecha/Hora del servidor:', res.rows[0].now);
    }
});