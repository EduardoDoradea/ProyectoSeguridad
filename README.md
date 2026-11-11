<img width="1010" height="681" alt="image" src="https://github.com/user-attachments/assets/b8a1f3ed-748d-4525-a9c4-801d3d0ad935" /># Plataforma de Comercio Electrónico — Laboratorio de Seguridad (`Aternos-srv`)

**Integrantes del Equipo:**
* Gerardo Cornejo Orellana
* Eduardo Jose Melendez Doradea 
* Diego Antonio Renata Saravia
* Fernando Josue Escamilla Rivera
* Christian Adonay Penado Diaz

---

## 1. Descripción del Proyecto y Roles del Sistema

Aplicación web desarrollada para un entorno de laboratorio académico que simula una plataforma de comercio electrónico. El sistema cuenta con medidas de *hardening* y aislamiento a nivel de infraestructura, junto con vulnerabilidades de seguridad documentadas e introducidas deliberadamente para prácticas de auditoría.

### Roles Implementados
* **Público:** Acceso libre a la página de inicio (`index`), inicio de sesión (`login`) y registro de nuevos usuarios.
* **Comprador:** Navegación en el catálogo, selección de productos y generación de facturas detalladas de compra.
* **Vendedor:** Publicación y carga de productos en la plataforma (nombre, descripción, precio, carnet institucional, stock e imagen).
* **Administrador:** Gestión integral y operaciones CRUD completas sobre el inventario de productos y los usuarios del sistema.

---

## 2. Arquitectura del Sistema

### 2.1. Tecnologías y Herramientas Utilizadas
* **Sistema Operativo Anfitrión:** Distribución Debian 13 Linux (`trixie`) ejecutada en máquina virtual (`hostname: Aternos-srv`).
* **Reverse Proxy:** Nginx `1.26.3` (expuesto en el puerto `80`, redirigiendo el tráfico internamente hacia `127.0.0.1:3000` y ocultando su versión con `server_tokens off;`).
* **Firewall:** UFW (*Uncomplicated Firewall*) bajo política por defecto `deny incoming`, permitiendo únicamente los puertos `22/tcp` (SSH con *rate-limiting*) y `80/tcp` (HTTP).
* **Red de Desarrollo Colaborativo:** Tailscale VPN (para conexión remota segura sin exposición pública a Internet durante el desarrollo).
* **Backend (Host):** Node.js (`v20.19.2`) utilizando el framework Express.js y el gestor de paquetes `pnpm` (`12.18.0`), ejecutándose directamente sobre el servidor anfitrión en el puerto `3000`.
* **Base de Datos (Contenedorizada en Docker):** PostgreSQL `16.15` (`postgres:16-alpine`) orquestado mediante Docker Compose en el contenedor `aternos_db` y expuesto únicamente en el bucle local (`127.0.0.1:5432`). El modelo relacional consta de las tablas `usuario`, `factura`, `detalleFactura`, `producto` y `metodoPago`.
* **Dependencias Principales del Backend:** `cors`, `dotenv`, `express`, `jsonwebtoken`, `pg` y `bcrypt`.

### 2.2. Estructura de Carpetas del Proyecto

```text
[PENDIENTE: Agregar el árbol de directorios definitivo del proyecto (Frontend, Backend y docker-compose.yml)]
```

### 2.3. Diagrama de Arquitectura del Servidor y Base de Datos

```text
+-----------------+
|     Browser     |  (Cliente externo)
+--------+--------+
         |
         |  1. Petición HTTP (Puerto 80) — Filtrado por Firewall UFW
         v
+===================================================================================+
| SERVIDOR DEBIAN (Aternos-srv)                                                     |
|                                                                                   |
|   +--------------------+         2. Tráfico Interno (127.0.0.1:3000)              |
|   |       Nginx        | -------------------------------------------+             |
|   |  (Reverse Proxy)   | <----------------------------------------+ |             |
|   | [Máx 10 conexiones]|                                          | v             |
|   +--------------------+                  +-----------------------+-+---------+   |
|                                           |   Aplicación Web (Host Debian)    |   |
|                                           |   Node.js v20.19.2 / Express.js   |   |
|                                           |           (Puerto 3000)           |   |
|                                           +-----------------+-----------------+   |
|                                                             |  ^                  |
|                                                  3. Consulta|  |4. Respuesta      |
|                                                     SQL     |  |   de datos       |
|                                               (127.0.0.1:5432) |                  |
|                                                             v  |                  |
|                                           +=================|==|==============+   |
|                                           | CONTENEDOR DOCKER (aternos_db)    |   |
|                                           |                 v  |              |   |
|                                           |   +-------------+-------------+   |   |
|                                           |   |     PostgreSQL 16.15      |   |   |
|                                           |   |  (Volumen: datos_db)      |   |   |
|                                           |   +---------------------------+   |   |
|                                           +===================================+   |
+===================================================================================+
```

### 2.4. Diagrama Entidad-Relación de la Base de Datos

<img width="1010" height="681" alt="image" src="https://github.com/user-attachments/assets/89903ab8-a1bf-4ce4-a952-763bd453a718" />

---

## 3. Guía de Instalación y Despliegue Paso a Paso

El despliegue se realiza en la máquina virtual Debian (`Aternos-srv`). Durante la fase de desarrollo colaborativo se utiliza la red privada de Tailscale (y red local en el entorno de laboratorio) para evitar la exposición pública en Internet.

### Paso 1. Acceso Seguro al Servidor (SSH)
La autenticación en la máquina virtual se realiza exclusivamente mediante llaves criptográficas públicas (`Public Keys`), habiendo deshabilitado el acceso por contraseña y el login directo como `root`:
```bash
ssh maestro@100.85.81.100
```

### Paso 2. Despliegue de la Base de Datos en Docker (`PostgreSQL`)
La base de datos se aísla en un contenedor gestionado mediante `docker-compose.yml` (`aternos_db`), el cual levanta una instancia de PostgreSQL 16 mapeada exclusivamente a la interfaz local (`127.0.0.1:5432:5432`, sin exposición directa al exterior) y respaldada por el volumen persistente `datos_db`:
```bash
# 1. Levantar el contenedor de la base de datos en segundo plano
cd ~/aternos-docker
sudo docker compose up -d

# 2. Verificar que el contenedor esté activo
sudo docker ps

# 3. (Si aplica) Ejecutar el script SQL de inicialización en el contenedor PostgreSQL
sudo docker exec -i aternos_db psql -U aternos_admin -d aternos_db < init.sql
```

### Paso 3. Clonación del Repositorio
Descargar el código fuente de la aplicación directamente en el servidor anfitrión:
```bash
cd ~
git clone https://github.com/EduardoDoradea/ProyectoSeguridad.git
cd ProyectoSeguridad
```

### Paso 4. Configuración del Entorno Backend en el Servidor Anfitrión
Navegar al directorio del backend, instalar las dependencias del proyecto utilizando `pnpm` (`express`, `pg`, `cors`, `dotenv`, `jsonwebtoken` y `bcrypt`), configurar las variables de entorno (`.env`) apuntando a `127.0.0.1:5432` e iniciar el servicio en el puerto `3000`:
```bash
pnpm install
pnpm start
```

### Paso 5. Configuración del Servidor Web (Nginx) y Firewall (UFW)
1. **Nginx (`Reverse Proxy`):** Configurado en `/etc/nginx/sites-available/default` para escuchar peticiones HTTP en el puerto `80` y redirigirlas internamente mediante `proxy_pass http://localhost:3000;`.
2. **Firewall (`UFW`):** Configurado para bloquear todo el tráfico entrante no autorizado y permitir únicamente la administración por SSH (`22/tcp` con `LIMIT`) y el tráfico web (`80/tcp`).
3. **Verificación del servicio:**
   ```bash
   curl -i http://localhost
   ```

---

## 4. Usuarios y Credenciales de Prueba por Rol

La autenticación mediante JWT es obligatoria para acceder a todas las vistas y rutas restringidas según el rol del usuario:

| Rol del Sistema | Usuario | Correo | Contraseña |
| :--- | :--- | :--- | :--- |
| **Comprador** | kevin | kevin@uca.edu.sv | hola |
|  | eduardo | eduardo@uca.edu.sv | camaron |
|  | mauricio | mauricio@uca.edu.sv | sincola |
| **Vendedor** | gerardo | 00043524@uca.edu.sv | pecado |
|  | fernando | 00053324@uca.edu.sv | github | 
| **Administrador** | doradea | 00086224@uca.edu.sv | azed |
|  | diego | 00229524@uca.edu.sv | tentacion |
|  | adonay | 00046724@uca.edu.sv | lujuria |

---

## 5. Vulnerabilidades Implementadas

### 5.1. A Nivel de Código (Aplicación)
* **Vulnerabilidad:** Fuerza bruta en autenticación (ausencia de límite de intentos o bloqueo de cuenta en el inicio de sesión).
* **Ubicación:** `[PENDIENTE: Especificar la ruta del archivo y línea exacta de código del controlador de login en el backend]`
* **Método de introducción:** Se omitió deliberadamente la implementación de un *middleware* de límite de peticiones (*rate-limiting*) y no se programó ningún mecanismo de bloqueo temporal de cuenta tras múltiples intentos fallidos. Esto permite que un atacante envíe credenciales de forma automatizada, masiva y continua hacia el *endpoint* de autenticación.

### 5.2. A Nivel de Servidor (Infraestructura)
* **Vulnerabilidad:** Denegación de Servicio (DoS) por agotamiento de conexiones en el servidor web Nginx.
* **Ubicación:** Archivo de configuración principal `/etc/nginx/nginx.conf` (directivas `worker_processes`, `worker_connections` y `keepalive_timeout`).
* **Método de introducción:** Se restringió deliberadamente la capacidad de concurrencia de Nginx limitando el servidor a un único proceso de trabajo (`worker_processes 1;`) con un máximo de `10` conexiones simultáneas (`worker_connections 10;`) y un tiempo de espera de conexión elevado (`keepalive_timeout 120;`). Esto permite que cualquier ataque de inundación de peticiones HTTP, *Slowloris* o ráfaga de conexiones concurrentes sature de inmediato los descriptores disponibles del servidor web y deje el servicio inoperativo para los usuarios legítimos.

---

## 6. Flujo de Trabajo en GitHub (`GitFlow`)

El desarrollo colaborativo del equipo se gestionó aplicando la metodología **GitFlow**:
* **Ramas permanentes:**
  * `main`: Rama de producción y entrega final estable.
  * `develop`: Rama principal de integración continua del equipo.
* **Ramas de apoyo (`Features`):** El proyecto se modularizó mediante las ramas específicas `feature/Back`, `feature/Front`, `feature/baseDatos`, `feature/conexionBackFront` y `feature/facturacion`, integrando los avances hacia la rama `develop` a través de *Pull Requests* revisados por el equipo.
