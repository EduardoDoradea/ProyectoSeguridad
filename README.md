# Plataforma de Comercio Electrónico — Laboratorio de Seguridad (`Aternos-srv`)

**Integrantes del Equipo:**

* Gerardo Cornejo Orellana
* Eduardo Jose Melendez Doradea
* Diego Antonio Renata Saravia
* Fernando Josue Escamilla Rivera
* Christian Adonay Penado Diaz

---

## 1. Descripción del Proyecto y Roles del Sistema

Aplicación web desarrollada para un entorno de laboratorio académico que simula una plataforma de comercio electrónico. El sistema cuenta con medidas de *hardening* y aislamiento a nivel de infraestructura y aplicación, junto con dos vulnerabilidades de seguridad documentadas e introducidas deliberadamente para prácticas de auditoría.

### Roles Implementados

* **Público:** Acceso libre a la página de inicio (`index`), inicio de sesión (`login`) y registro de nuevos usuarios.
* **Comprador:** Navegación en el catálogo, selección de productos y generación de facturas detalladas de compra.
* **Vendedor:** Publicación y carga de productos en la plataforma (nombre, descripción, precio, carnet institucional, stock e imagen).
* **Administrador:** Gestión integral y operaciones CRUD completas sobre el inventario de productos y los usuarios del sistema.

---

## 2. Arquitectura del Sistema

### 2.1. Tecnologías y Herramientas Utilizadas

* **Sistema Operativo Anfitrión:** Distribución Debian 13 Linux (`trixie`) ejecutada en máquina virtual (`hostname: Aternos-srv`).
* **Reverse Proxy:** Nginx `1.26.3` (expuesto en el puerto `80`, redirigiendo el tráfico internamente por IPv4 hacia `127.0.0.1:3000`, ocultando su versión con `server_tokens off;` e incluyendo la cabecera `X-Content-Type-Options: nosniff`).
* **Firewall:** UFW (*Uncomplicated Firewall*) bajo política por defecto `deny incoming`, permitiendo los puertos `22/tcp` (SSH con *rate-limiting*), `80/tcp` (HTTP) y `3000/tcp` (expuesto deliberadamente como vulnerabilidad de servidor).
* **Red de Desarrollo y Evaluación:** Tailscale VPN (`100.85.81.100`, para conexión remota segura sin exposición pública a Internet durante el desarrollo) y Adaptador Puente (*Bridged*, `192.168.1.96`) para la red local del laboratorio.
* **Backend (Host):** Node.js (`v20.19.2`) utilizando el framework Express.js y el gestor de paquetes `pnpm`, ejecutándose directamente sobre el servidor anfitrión en el puerto `3000` y gestionado como demonio del sistema mediante `systemd` (`aternos-backend.service` con auto-recuperación `Restart=always` y `StartLimitIntervalSec=0`). Incluye *hardening* nativo de cabeceras HTTP (`X-Content-Type-Options: nosniff` y desactivación de `X-Powered-By`), validación estricta de tipos, mitigación de enumeración de usuarios en tiempo constante y *rate-limiting* en el módulo de registro.
* **Base de Datos (Contenedorizada en Docker):** PostgreSQL `16.15` (`postgres:16-alpine`) orquestado mediante Docker Compose en el contenedor `aternos_db` y expuesto únicamente en el bucle local (`127.0.0.1:5432`). El modelo relacional consta de las tablas `usuario`, `factura`, `detalleFactura`, `producto` y `metodoPago`.
* **Dependencias Principales del Backend:** `cors`, `dotenv`, `express`, `jsonwebtoken`, `pg`, `multer` y `bcrypt`.

### 2.2. Estructura de Carpetas del Proyecto

```text
ProyectoSeguridad/
├── Backend/
│   ├── baseDatos/
│   │   ├── DAOs/
│   │   │   ├── authDao.js
│   │   │   ├── facturaDao.js
│   │   │   ├── productoDao.js
│   │   │   └── usuarioDao.js
│   │   └── configSQL.js
│   ├── controladores/
│   │   ├── authControlador.js
│   │   ├── facturaControlador.js
│   │   ├── productoControlador.js
│   │   └── usuarioControlador.js
│   ├── middleware/
│   │   ├── jwt.js
│   │   └── multer.js
│   ├── rutas/
│   │   ├── authRuta.js
│   │   ├── facturaRuta.js
│   │   ├── productoRuta.js
│   │   └── usuarioRuta.js
│   ├── uploads/
│   ├── utils/
│   │   ├── hash.js
│   │   └── validacionCorreo.js
│   ├── .gitignore
│   ├── index.js
│   ├── package.json
│   ├── pnpm-lock.yaml
│   └── pnpm-workspace.yaml
│
├── Frontend/
│   ├── carrito/
│   │   ├── carrito.css
│   │   ├── carrito.html
│   │   ├── carrito.js
│   │   └── carritoDatos.js
│   ├── index/
│   │   ├── index.css
│   │   ├── index.html
│   │   └── index.js
│   ├── login/
│   │   ├── login.css
│   │   ├── login.html
│   │   └── login.js
│   ├── register/
│   │   ├── register.css
│   │   ├── register.html
│   │   └── register.js
│   ├── vistaAdmin/
│   │   ├── vistaAdmin.css
│   │   ├── vistaAdmin.html
│   │   └── vistaAdmin.js
│   ├── vistaCliente/
│   │   ├── vistaCliente.css
│   │   ├── vistaCliente.html
│   │   └── vistaCliente.js
│   ├── vistaVenta/
│   │   ├── vistaVenta.css
│   │   ├── vistaVenta.html
│   │   └── vistaVenta.js
│   ├── .gitignore
│   ├── api.js
│   ├── package.json
│   └── pnpm-lock.yaml
│
├── .gitignore
├── package.json
└── README.md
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
|   +--------------------+                                          | v             |
|                                           +-----------------------+-+---------+   |
|                                           |   Aplicación Web (Host Debian)    |   |
|                                           |   Node.js v20.19.2 / Express.js   |   |
|                                           |    (Puerto 3000 - systemd svc)    |   |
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

![alt text](image-1.png)

---

## 3. Guía de Instalación y Despliegue Paso a Paso

El despliegue se realiza en la máquina virtual Debian (`Aternos-srv`). Durante la fase de desarrollo colaborativo se utiliza la red privada de Tailscale (`100.85.81.100`), y para el entorno de evaluación se conecta mediante **Adaptador Puente (*Bridged*, `192.168.1.96`)** a la red local del laboratorio (o importando directamente el archivo `.ova` preconfigurado).

### Paso 0. Creación de la Máquina Virtual e Instalación de Paquetes Base

1. **Especificaciones de la VM (VirtualBox):**
   * **Sistema Operativo:** Debian GNU/Linux 13 (`trixie` — 64-bit) sin entorno gráfico (servidor minimalista).
   * **Recursos asignados:** 2 GB de memoria RAM, 2 vCPU y 20 GB de almacenamiento dinámico.
   * **Configuración de Red:** Adaptador 1 en modo **Adaptador Puente (*Bridged Adapter*)** conectado a la interfaz física del laboratorio para permitir la visibilidad en la subred local sin exponer el equipo a Internet público.

2. **Instalación de servicios y dependencias del sistema operativo:**
   ```bash
   sudo apt update && sudo apt full-upgrade -y
   sudo apt install -y nginx ufw curl git ca-certificates docker.io docker-compose-v2 nodejs npm
   sudo npm install -g pnpm
   sudo systemctl enable --now nginx docker
   ```

### Paso 1. Acceso Seguro al Servidor (SSH / SFTP)

La autenticación remota en la máquina virtual se realiza exclusivamente mediante llaves criptográficas públicas (`Public Keys`), habiendo deshabilitado el acceso por contraseña (`PasswordAuthentication no`) y el login directo como `root` (`PermitRootLogin no`) en `/etc/ssh/sshd_config`:

```bash
# Vía red local (Bridged) o red de desarrollo (Tailscale)
ssh maestro@192.168.1.96
# o bien: ssh maestro@100.85.81.100
```

### Paso 2. Despliegue de la Base de Datos en Docker (`PostgreSQL`)

La base de datos se aísla en un contenedor gestionado mediante `~/aternos-docker/docker-compose.yml` (`aternos_db`), el cual levanta una instancia de PostgreSQL 16 mapeada exclusivamente a la interfaz local (`127.0.0.1:5432:5432`, sin exposición directa al exterior) y respaldada por el volumen persistente `datos_db`:

1. **Archivo `~/aternos-docker/docker-compose.yml`:**
   ```yaml
   services:
     db:
       image: postgres:16-alpine
       container_name: aternos_db
       restart: always
       environment:
         POSTGRES_USER: aternos_admin
         POSTGRES_PASSWORD: PasswordSuperSeguro123!
         POSTGRES_DB: aternos_db
       ports:
         - "127.0.0.1:5432:5432"
       volumes:
         - datos_db:/var/lib/postgresql/data

   volumes:
     datos_db:
   ```

2. **Inicialización del contenedor e inyección del esquema SQL (`init.sql`):**
   ```bash
   # 1. Levantar el contenedor de la base de datos en segundo plano
   cd ~/aternos-docker
   sudo docker compose up -d

   # 2. Verificar que el contenedor esté activo en 127.0.0.1:5432
   sudo docker ps

   # 3. Inyectar el script SQL de tablas y datos semilla en PostgreSQL
   sudo docker exec -i aternos_db psql -U aternos_admin -d aternos_db < ~/aternos-docker/init.sql
   ```

### Paso 3. Clonación del Repositorio y Carga de Imágenes

1. Descargar el código fuente de la aplicación directamente en el servidor anfitrión:
   ```bash
   cd ~
   git clone https://github.com/EduardoDoradea/ProyectoSeguridad.git
   cd ProyectoSeguridad
   ```

2. Transferir las imágenes estáticas del catálogo de productos hacia el directorio `~/ProyectoSeguridad/Backend/uploads/` mediante **SFTP/SCP** a través del puerto `22`:
   ```bash
   scp *.jpg maestro@192.168.1.96:/home/maestro/ProyectoSeguridad/Backend/uploads/
   ```

### Paso 4. Configuración del Entorno Backend, Variables `.env` y Servicio `systemd`

1. Navegar al directorio del backend e instalar las dependencias del proyecto utilizando `pnpm` (`express`, `pg`, `cors`, `dotenv`, `jsonwebtoken`, `multer` y `bcrypt`):
   ```bash
   cd ~/ProyectoSeguridad/Backend
   pnpm install
   ```

2. **Configuración de variables de entorno (`Backend/.env`):** Crear el archivo `.env` apuntando a la instancia local de PostgreSQL en Docker y definiendo la clave secreta para la firma de tokens JWT:
   ```env
   PORT=3000
   DB_USER=aternos_admin
   DB_HOST=127.0.0.1
   DB_NAME=aternos_db
   DB_PASSWORD=PasswordSuperSeguro123!
   DB_PORT=5432
   JWT_SECRET=AternosClaveSecretaSuperSegura2026!
   ```

3. **Hardening nativo de cabeceras HTTP y controles de aplicación en Express.js:** Para evitar el filtrado de tecnologías, prevenir ataques de *MIME-sniffing* sin depender de librerías externas restringidas (como `Helmet`) y aislar estrictamente las dos vulnerabilidades del ejercicio, el backend implementa los siguientes controles:
   * **Protección de cabeceras (`Backend/index.js`):** Desactivación de firma del framework y prevención de *MIME-sniffing*:
     ```javascript
     app.disable('x-powered-by');
     app.use((req, res, next) => {
       res.setHeader('X-Content-Type-Options', 'nosniff');
       next();
     });
     ```
   * **Prevención de enumeración de usuarios por estado, mensaje o *timing* (`CWE-204` / `CWE-208` en `authControlador.js`):** Cuando se consulta un correo inexistente en el login, el controlador ejecuta igualmente el cálculo criptográfico contra un `DUMMY_HASH` precalculado (coste `06`) y devuelve una respuesta uniforme (`HTTP 401 {"message": "Credenciales inválidas."}`), igualando el tiempo de respuesta entre usuarios válidos e inválidos.
   * **Limitador de tasa nativo en registro (`authControlador.js`):** El endpoint `POST /api/auth/registro` cuenta con un *rate-limiter* en memoria por IP (máximo 3 registros por hora, devolviendo `HTTP 429 Too Many Requests`), garantizando que la vulnerabilidad de fuerza bruta quede acotada exclusivamente al endpoint de inicio de sesión.
   * **Validación estricta de tipos y errores genéricos (`CWE-20` / `CWE-209`):** Validación de tipos primitivos (`typeof nombre === "string"`) en los buscadores de productos para rechazar inyecciones de objetos JSON/NoSQL con `HTTP 400`, junto con mensajes de error genéricos (`{"error": "Datos inválidos."}`) que evitan exponer reglas de negocio.

4. **Configuración del servicio de auto-arranque y persistencia (`systemd`):** Para garantizar que el backend de Node.js inicie automáticamente con el sistema operativo y se recupere de inmediato ante eventuales caídas o reinicios de la máquina virtual, se registra el servicio `/etc/systemd/system/aternos-backend.service`:
   ```ini
   [Unit]
   Description=Backend Node.js Proyecto Seguridad Aternos
   After=network.target docker.service
   Requires=docker.service
   StartLimitIntervalSec=0

   [Service]
   Type=simple
   User=maestro
   WorkingDirectory=/home/maestro/ProyectoSeguridad/Backend
   ExecStart=/usr/bin/node /home/maestro/ProyectoSeguridad/Backend/index.js
   Restart=always
   RestartSec=3
   Environment=NODE_ENV=production

   [Install]
   WantedBy=multi-user.target
   ```
   Habilitar e iniciar el servicio:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now aternos-backend.service
   sudo systemctl status aternos-backend.service --no-pager
   ```

### Paso 5. Configuración del Servidor Web (Nginx) y Firewall (UFW)

1. **Nginx (`Reverse Proxy`):** Configurado en `/etc/nginx/sites-available/default` para escuchar peticiones HTTP en el puerto `80` y redirigirlas internamente por IPv4 mediante `proxy_pass http://127.0.0.1:3000;` (evitando conflictos de resolución IPv6 `[::1]` tras reinicios), contando además con protección de cabeceras (`X-Content-Type-Options: nosniff`) y ocultamiento de versión (`server_tokens off;`) en `/etc/nginx/nginx.conf`.
2. **Firewall (`UFW`):** Configurado con política por defecto denegada entrante (`default deny incoming`), habilitando la administración por SSH (`22/tcp` con `LIMIT`), el tráfico web principal (`80/tcp`) y exponiendo deliberadamente el puerto del backend (`3000/tcp`):
   ```bash
   sudo ufw default deny incoming
   sudo ufw default allow outgoing
   sudo ufw limit 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 3000/tcp
   sudo ufw enable
   ```
3. **Verificación del servicio y de la API:**
   ```bash
   curl -I http://127.0.0.1/index/index.html
   curl -s http://127.0.0.1/api/producto/productos | head -c 300
   ```

---

## 4. Usuarios y Credenciales de Prueba por Rol

La autenticación mediante JWT es obligatoria para acceder a todas las vistas y rutas restringidas según el rol del usuario:

| Rol del Sistema | Usuario | Correo | Contraseña |
| :--- | :--- | :--- | :--- |
| **Comprador** | kevin | 00098423@uca.edu.sv | hola |
| | eduardo | 00099419@uca.edu.sv | camaron |
| | mauricio | 00087321@uca.edu.sv | sincola |
| **Vendedor** | gerardo | 00043524@uca.edu.sv | pecado |
| | fernando | 00053324@uca.edu.sv | github |
| **Administrador** | doradea | 00086224@uca.edu.sv | azed |
| | diego | 00229524@uca.edu.sv | tentacion |
| | adonay | 00046724@uca.edu.sv | lujuria |

---

## 5. Vulnerabilidades Implementadas y Evidencia de Auditoría

Esta sección documenta las dos únicas vulnerabilidades introducidas deliberadamente en el entorno (`Aternos-srv`), detallando su clasificación, ubicación en el código, evidencia obtenida durante las pruebas de auditoría sobre `http://192.168.1.96` y las medidas de remediación correspondientes.

---

### 5.1. A Nivel de Código (Aplicación): Ausencia de Rate Limiting / Fuerza Bruta en Inicio de Sesión (`V1`)

* **Severidad:** Crítica.
* **Descripción:** El endpoint de autenticación (`/api/auth/inicioSesion`) carece de mecanismos de limitación de intentos (*rate-limiting*), bloqueo temporal de cuenta o validación CAPTCHA. Esto permite realizar ataques de fuerza bruta automatizados e ilimitados para adivinar credenciales válidas.
* **Clasificación MITRE:**
  * **MITRE CWE (Debilidad):** `CWE-307` (*Improper Restriction of Excessive Authentication Attempts*).
  * **MITRE ATT&CK (Técnica):** `T1110` (*Brute Force*) / `T1110.001` (*Password Guessing*).
  * **MITRE CAPEC (Patrón de Ataque):** `CAPEC-49` (*Password Brute Forcing*).
* **Ubicación:**
  * Enrutador: `Backend/rutas/authRuta.js` (definición del *endpoint* `POST /api/auth/inicioSesion` sin *middleware* limitador de peticiones).
  * Controlador y DAO: `Backend/controladores/authControlador.js` y `Backend/baseDatos/DAOs/authDao.js` (verificación de credenciales sin contador de intentos fallidos ni bloqueo temporal).
* **Método de introducción:** Se omitió deliberadamente la implementación de un *middleware* de *rate-limiting* en la ruta de login (a diferencia de `/api/auth/registro`, que sí bloquea con `HTTP 429` tras 3 intentos), permitiendo peticiones ilimitadas a velocidad de red.

#### Evidencia de Auditoría e Impacto:

1. **Intercepción y análisis del endpoint:**
   * Mediante la configuración de **OWASP ZAP** como proxy local (`127.0.0.1:8080`) junto con un perfil aislado de **Brave Browser**, se identificó la solicitud `POST /api/auth/inicioSesion` que recibe el cuerpo JSON `{"email": "<correo>", "contrasenia": "<intento>"}`.
2. **Resultados de la prueba de fuerza bruta:**
   * Utilizando el módulo **Fuzzer** de OWASP ZAP con el diccionario público **RockYou**, se procesaron más de `59,800` peticiones concurrentes contra el endpoint sin recibir ningún bloqueo `HTTP 429 Too Many Requests`.
   * Todos los intentos fallidos respondieron de manera uniforme con `HTTP 401 Unauthorized` (`{"message": "Credenciales inválidas."}`), hasta que en la petición `#59864` el servidor devolvió **`HTTP 200 OK`** y una diferencia en el tamaño de la respuesta (entregando el token `JWT`), comprometiendo la cuenta `00043524@uca.edu.sv` con la contraseña `pecado`.
3. **Impacto:**
   * Toma de control de cuentas de usuario (*Account Takeover*) y compromiso total de la confidencialidad e integridad del sistema (incluyendo escalada de privilegios si se ataca una cuenta con rol `admin`).
4. **Remediación recomendada:**
   * Implementar un *middleware* limitador de intentos en el endpoint de login (por ejemplo, `express-rate-limit` o un control en memoria equivalente al implementado en `/api/auth/registro`) con un umbral de 5 fallos cada 15 minutos y bloqueo temporal por IP/cuenta:
     ```javascript
     import rateLimit from 'express-rate-limit';

     const loginLimiter = rateLimit({
       windowMs: 15 * 60 * 1000, // 15 minutos
       max: 5,                   // 5 intentos por IP
       standardHeaders: true,
       legacyHeaders: false,
       message: { error: 'Demasiados intentos. Intente más tarde.' }
     });
     ```

---

### 5.2. A Nivel de Servidor (Infraestructura): Exposición Directa del Servicio Backend (`Puerto 3000/tcp` — `V2`)

* **Severidad:** Alta.
* **Descripción:** El servidor de aplicaciones (Node.js/Express) se encuentra escuchando en todas las interfaces (`0.0.0.0:3000`) y expuesto directamente a través del firewall en el puerto `3000/tcp`, permitiendo evadir por completo el proxy inverso perimetral (Nginx) e impactar la disponibilidad del servicio mediante saturación de CPU en el *Event Loop*.
* **Clasificación MITRE:**
  * **MITRE CWE (Debilidad):** `CWE-668` (*Exposure of Resource to Wrong Sphere*), `CWE-16` (*Configuration*), `CWE-284` (*Improper Access Control*) y `CWE-400` (*Uncontrolled Resource Consumption*).
  * **MITRE ATT&CK (Técnicas):** `T1046` (*Network Service Discovery* — detección del puerto `3000/tcp` expuesto) y `T1499` (*Endpoint Denial of Service* — saturación directa del servicio backend).
* **Ubicación:** Regla del firewall UFW (`sudo ufw allow 3000/tcp`), servidor Express escuchando en `0.0.0.0:3000` (`Backend/index.js`) y función síncrona `bcrypt.compareSync` en `Backend/utils/hash.js`.
* **Método de introducción:** Aunque la arquitectura dispone de Nginx como *Reverse Proxy* en el puerto `80/tcp`, se abrió deliberadamente el puerto `3000/tcp` en UFW hacia la red externa y se implementó el cálculo de hashes en modo síncrono (`bcrypt.compareSync`) dentro del flujo de autenticación.

#### Evidencia de Auditoría e Impacto (Prueba de Concepto DoS):

1. **Reconocimiento de puertos y omisión del Reverse Proxy (*Proxy Bypass*):**
   * Durante la fase de reconocimiento con **Nmap** sobre `192.168.1.96`, se identificaron abiertos los puertos `22/tcp` (SSH), `80/tcp` (HTTP/Nginx) y `3000/tcp open ppp?` (correspondiente al proceso Node.js/Express).
   * Al realizar una consulta HTTP directa al puerto `3000` (`/api/producto/productos`) omitiendo Nginx, el backend respondió directamente con **`HTTP 200`** (devolviendo el catálogo JSON en `0.02s`).
2. **Impacto y pruebas de estrés (Denegación de Servicio / DoS):**
   * **Evasión de controles perimetrales:** Al estar expuesto directamente el puerto `3000`, cualquier regla de filtrado, *rate-limiting* o WAF configurada en Nginx es evadida.
   * **Colapso por concurrencia con `ApacheBench` (`ab`):** Durante la prueba de estrés enviando `2,000` peticiones concurrentes al endpoint de login (`/api/auth/inicioSesion`), el procesamiento síncrono (`bcrypt.compareSync`) saturó el hilo único (*Event Loop*) de Node.js, provocando el colapso de conexiones con el error **`Connection reset by peer (104)`** tras `2,541` peticiones y generando *timeouts* para los usuarios legítimos a nivel general.
   * **Evaluación de agotamiento de sockets (*Slowloris*):** Se evaluó la apertura de `3,000` conexiones simultáneas, ante lo cual el servidor demostró resiliencia manteniéndose en línea, confirmando que el vector crítico de caída radica en la saturación directa de CPU por ausencia de protección perimetral.
3. **Remediación recomendada:**
   * Restringir la escucha del servidor Node.js exclusivamente a la interfaz local (`127.0.0.1`), cerrar el puerto `3000/tcp` en el firewall UFW y utilizar la función asíncrona `await bcrypt.compare` en `Backend/utils/hash.js`:
     ```bash
     # Cerrar el puerto 3000 en el firewall del servidor
     sudo ufw delete allow 3000/tcp
     ```
     ```javascript
     // En Backend/index.js: escuchar únicamente en loopback local
     app.listen(3000, '127.0.0.1');
     ```

---

## 6. Flujo de Trabajo en GitHub (`GitFlow`)

El desarrollo colaborativo y despliegue del equipo se gestionó aplicando la metodología **GitFlow**:

* **Ramas permanentes:**
  * `main`: Rama de producción y entrega final estable.
  * `develop`: Rama principal de integración continua del equipo.
* **Ramas de apoyo (`Features` y `Hotfix`):**
  * **Features:** El proyecto se modularizó mediante las ramas específicas `feature/Back`, `feature/Front`, `feature/baseDatos`, `feature/conexionBackFront` y `feature/facturacion`, integrando los avances hacia `develop` a través de *Pull Requests* revisados por el equipo.
  * **Hotfix (`hotfix`):** Rama derivada de `main` utilizada durante la puesta en producción en el servidor (`Aternos-srv`) para unificar el servicio de archivos estáticos, ajustar rutas relativas de red y aplicar los controles de endurecimiento del backend.
