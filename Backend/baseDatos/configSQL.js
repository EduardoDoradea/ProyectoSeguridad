const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',           
    host: 'localhost',          
    database: 'proyecto_seguridad',
    password: '...', // COLOCAR LA PASS DE LA BD 
    port: 666,  // CREAR VARIABLES DE ENTORNO PARA DATOS CRITICOS O OCULTARLO CON GIT IGNORE                
});

pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Error al conectar con la base de datos PostgreSQL:', err.stack);
    } else {
        console.log('Conexión exitosa a PostgreSQL. Fecha/Hora del servidor:', res.rows[0].now);
    }
});

module.exports = pool;