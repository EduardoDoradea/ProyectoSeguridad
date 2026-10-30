const { Pool } = require('pg');

// Configuración de la conexión a la base de datos local
const pool = new Pool({
    user: 'postgres',           
    host: 'localhost',          
    database: 'proyecto_seguridad',
    password: 'azed4406/bdoradea', 
    port: 5432,                 
});

// Prueba de conexión rápida para verificar que funciona
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Error al conectar con la base de datos PostgreSQL:', err.stack);
    } else {
        console.log('Conexión exitosa a PostgreSQL. Fecha/Hora del servidor:', res.rows[0].now);
    }
});

// Exportamos el pool para usarlo en los controladores y poder hacer Inyección SQL
module.exports = pool;