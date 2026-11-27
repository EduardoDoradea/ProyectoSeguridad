# Plataforma de Comercio Electrónico — Laboratorio de Seguridad (`Aternos-srv`)

**Integrantes del Equipo:**

* Gerardo Cornejo Orellana
* Eduardo Jose Melendez Doradea
* Diego Antonio Retana Saravia
* Fernando Josue Escamilla Rivera
* Christian Adonay Penado Diaz

---

## 1. Descripción del Proyecto y Roles del Sistema

Aplicación web desarrollada para un entorno de laboratorio académico que simula una plataforma de comercio electrónico. El sistema cuenta con medidas de *hardening* y aislamiento en profundidad a nivel de infraestructura, sistema operativo, motor de base de datos y aplicación (Backend/Frontend), junto con dos vulnerabilidades de seguridad documentadas e introducidas deliberadamente para prácticas de auditoría.

### Roles Implementados

* **Público:** Acceso libre a la página de inicio (`index`), inicio de sesión (`login`) y registro de nuevos usuarios.
* **Comprador:** Navegación en el catálogo, selección de productos y generación de facturas detalladas de compra.
* **Vendedor:** Publicación y carga de productos en la plataforma (nombre, descripción, precio, carnet institucional, stock e imagen validada).
* **Administrador:** Gestión integral y operaciones CRUD completas sobre el inventario de productos, facturas y usuarios del sistema.

---

## 2. Arquitectura del Sistema

### 2.1. Tecnologías y Herramientas Utilizadas

* **Sistema Operativo Anfitrión:** Distribución Debian 13.8 Linux (`trixie`, Kernel `6.12.118+deb13-amd64`) ejecutada en máquina virtual (`hostname: Aternos-srv`), con paquetería de seguridad actualizada (`sudo`, `openssl`, `libc6`, `docker-ce`), actualizaciones automáticas habilitadas (`unattended-upgrades`) y endurecimiento de red a nivel de kernel (`/etc/sysctl.d/99-hardening.conf`).
* **Reverse Proxy:** Nginx `1.26.3` (parcheado vía `trixie-security`, expuesto en el puerto `80`, redirigiendo el tráfico internamente por IPv4 hacia `127.0.0.1:3000`). Cuenta con ocultamiento de versión (`server_tokens off;`), reenvío confiable de IP real (`X-Real-IP` y `X-Forwarded-For`), límite de carga (`client_max_body_size 2M`), *timeouts* contra clientes lentos, bloqueo de archivos ocultos (`location ~ /\.`), cabeceras defensivas (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) y política CSP restrictiva (`sandbox`) sobre `/uploads/`.
* **Firewall:** UFW (*Uncomplicated Firewall*) bajo política por defecto `deny incoming`, permitiendo los puertos `22/tcp` (SSH con *rate-limiting* y acceso restringido mediante `AllowUsers maestro`), `80/tcp` (HTTP) y `3000/tcp` (expuesto deliberadamente como vulnerabilidad de servidor).
* **Red de Desarrollo y Evaluación:** Tailscale VPN (`100.85.81.100`, utilizado exclusivamente para conexión remota segura durante el desarrollo y deshabilitado antes de la entrega final) y Adaptador Puente (*Bridged*, `192.168.1.96`) para la red local del laboratorio.
* **Backend (Host):** Node.js (`v20.19.2`) utilizando el framework Express.js y el gestor de paquetes `pnpm`, desplegado en `/opt/aternos/ProyectoSeguridad` y ejecutado como demonio aislado mediante `systemd` (`aternos-backend.service`) bajo el usuario de sistema sin privilegios ni shell `aternos` (separado del usuario administrativo `maestro` y del grupo `docker`) con directivas de *sandboxing* (`NoNewPrivileges`, `PrivateTmp`, `ProtectSystem=strict`, `ProtectHome=true`). Incluye *hardening* nativo de cabeceras HTTP, restricción CORS a mismo origen, confianza acotada en proxy local (`trust proxy: 'loopback'`), validación de firma binaria (*magic bytes*) en subida de imágenes, revocación inmediata de JWT en base de datos, integridad transaccional de precios/stock (`SELECT ... FOR UPDATE`), mitigación de enumeración de usuarios en tiempo constante y *rate-limiting* por IP en el módulo de registro.
* **Base de Datos (Contenedorizada en Docker):** PostgreSQL `16` (`postgres:16-alpine`) orquestado mediante Docker Compose en el contenedor `aternos_db`, expuesto únicamente en el bucle local (`127.0.0.1:5432`), endurecido con cuotas de recursos (`mem_limit: 512m`, `cpus: 1.0`, `pids_limit: 100`), `no-new-privileges:true` y restricciones `CHECK` a nivel de motor relacional para garantizar integridad de roles, precios y stock no negativo. El modelo consta de las tablas `usuario`, `factura`, `detalleFactura`, `producto` y `metodoPago`.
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
         |  1. Petición HTTP (Puerto 80) — Filtrado por Firewall UFW + sysctl
         v
+===================================================================================+
| SERVIDOR DEBIAN 13 (Aternos-srv)                                                  |
|                                                                                   |
|   +--------------------+         2. Tráfico Interno (127.0.0.1:3000)              |
|   |       Nginx        | -------------------------------------------+             |
|   |  (Reverse Proxy +  | <----------------------------------------+ |             |
|   |  CSP / Headers)    |                                          | v             |
|   +--------------------+                  +-----------------------+-+---------+   |
|                                           |   Aplicación Web (Host Debian)    |   |
|                                           |   Node.js v20.19.2 / Express.js   |   |
|                                           |  (Usuario: aternos / Sandboxed)   |   |
|                                           |   /opt/aternos/ProyectoSeguridad  |   |
|                                           +-----------------+-----------------+   |
|                                                             |  ^                  |
|                                                  3. Consulta|  |4. Respuesta      |
|                                                     SQL     |  |   de datos       |
|                                               (127.0.0.1:5432) |                  |
|                                                             v  |                  |
|                                           +=================|==|==============+   |
|                                           | CONTENEDOR DOCKER (aternos_db)    |   |
|                                           | [512MB RAM / 1 CPU / no-new-priv] |   |
|                                           |   +-------------+-------------+   |   |
|                                           |   |    PostgreSQL 16-alpine   |   |   |
|                                           |   |    (Volumen: datos_db)    |   |   |
|                                           |   +---------------------------+   |   |
|                                           +===================================+   |
+===================================================================================+
```

### 2.4. Diagrama Entidad-Relación de la Base de Datos

<img width="1037" height="701" alt="image" src="https://github.com/user-attachments/assets/6c29c49c-5658-4837-8f48-396ad67dda9d" />

---

## 3. Guía de Instalación y Despliegue Paso a Paso

El despliegue se realiza en la máquina virtual Debian (`Aternos-srv`). Durante la fase de desarrollo colaborativo se utiliza la red privada de Tailscale (`100.85.81.100`), y para el entorno de evaluación se conecta mediante **Adaptador Puente (*Bridged*, `192.168.1.96`)** a la red local del laboratorio (o importando directamente el archivo `.ova` preconfigurado, con `tailscaled` deshabilitado para minimizar la superficie de exposición).

### Paso 0. Creación de la Máquina Virtual, Paquetes Base y Hardening del SO

1. **Especificaciones de la VM (VirtualBox):**
   * **Sistema Operativo:** Debian GNU/Linux 13 (`trixie` — 64-bit) sin entorno gráfico (servidor minimalista).
   * **Recursos asignados:** 2 GB de memoria RAM, 2 vCPU y 20 GB de almacenamiento dinámico.
   * **Configuración de Red:** Adaptador 1 en modo **Adaptador Puente (*Bridged Adapter*)** conectado a la interfaz física del laboratorio para permitir la visibilidad en la subred local sin exponer el equipo a Internet público.

2. **Instalación de servicios, actualizaciones automáticas y dependencias:**
   ```bash
   sudo apt update && sudo apt full-upgrade -y
   sudo apt install -y nginx ufw curl git ca-certificates docker.io docker-compose-v2 nodejs npm unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   sudo npm install -g pnpm
   sudo systemctl enable --now nginx docker
   ```

3. **Endurecimiento de parámetros de red del Kernel (`/etc/sysctl.d/99-hardening.conf`):**
   Se habilita el filtrado contra *IP spoofing* (`rp_filter`), registro de paquetes anómalos (*martians*) y se deshabilitan redirecciones ICMP y enrutamiento de origen:
   ```ini
   net.ipv4.conf.all.rp_filter = 1
   net.ipv4.conf.default.rp_filter = 1
   net.ipv4.conf.all.send_redirects = 0
   net.ipv4.conf.default.send_redirects = 0
   net.ipv4.conf.all.accept_source_route = 0
   net.ipv4.conf.all.log_martians = 1
   ```
   Aplicar con `sudo sysctl --system`.

### Paso 1. Acceso Seguro al Servidor (SSH / SFTP)

La autenticación remota en la máquina virtual se realiza exclusivamente mediante llaves criptográficas públicas (`Public Keys`), habiendo deshabilitado el acceso por contraseña (`PasswordAuthentication no`), el login directo como `root` (`PermitRootLogin no`) y restringiendo el acceso únicamente a la cuenta autorizada (`AllowUsers maestro`) en `/etc/ssh/sshd_config` (eliminando cualquier cuenta residual del sistema):

```bash
# Vía red local (Bridged) o red de desarrollo (Tailscale)
ssh maestro@192.168.1.96
# o bien: ssh maestro@100.85.81.100
```

### Paso 2. Despliegue de la Base de Datos en Docker (`PostgreSQL`)

La base de datos se aísla en un contenedor gestionado mediante `~/aternos-docker/docker-compose.yml` (protegido con `chmod 600`), el cual levanta una instancia de PostgreSQL 16 mapeada exclusivamente a la interfaz local (`127.0.0.1:5432:5432`), con límites de memoria/CPU/PIDs, restricción `no-new-privileges:true` y volumen persistente `datos_db`:

1. **Archivo `~/aternos-docker/docker-compose.yml`:**
   ```yaml
   services:
     db:
       image: postgres:16-alpine
       container_name: aternos_db
       restart: always
       security_opt:
         - no-new-privileges:true
       mem_limit: 512m
       cpus: 1.0
       pids_limit: 100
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
   *(Nota de despliegue: En la instancia en producción `Aternos-srv`, la contraseña `POSTGRES_PASSWORD` fue rotada por una clave aleatoria distinta a la de ejemplo y sincronizada tanto en el rol de PostgreSQL como en `Backend/.env`).*

2. **Inicialización del contenedor, esquema SQL (`init.sql`) y restricciones `CHECK` de integridad:**
   ```bash
   # 1. Proteger el archivo de configuración y levantar el contenedor
   cd ~/aternos-docker
   chmod 600 docker-compose.yml
   docker compose pull && docker compose up -d

   # 2. Verificar que el contenedor esté activo en 127.0.0.1:5432 con límites aplicados
   docker ps

   # 3. Inyectar el script SQL de tablas y datos semilla en PostgreSQL
   docker exec -i aternos_db psql -U aternos_admin -d aternos_db < ~/aternos-docker/init.sql

   # 4. Aplicar restricciones de integridad de dominio (roles válidos, precios y stock no negativos)
   docker exec -i aternos_db psql -U aternos_admin -d aternos_db << 'EOF'
   ALTER TABLE usuario ALTER COLUMN rol SET DEFAULT 'comprador';
   UPDATE usuario SET rol = LOWER(TRIM(rol));
   ALTER TABLE usuario ADD CONSTRAINT chk_usuario_rol CHECK (rol IN ('comprador', 'vendedor', 'admin'));
   ALTER TABLE producto ADD CONSTRAINT chk_producto_stock CHECK (stock >= 0);
   ALTER TABLE producto ADD CONSTRAINT chk_producto_precio CHECK (precio >= 0);
   ALTER TABLE factura ADD CONSTRAINT chk_factura_total CHECK ("totalPagar" >= 0);
   ALTER TABLE detallefactura ADD CONSTRAINT chk_detalle_cantidad CHECK ("cantidadProducto" > 0);
   ALTER TABLE detallefactura ADD CONSTRAINT chk_detalle_precio CHECK ("precioProducto" >= 0);
   EOF
   ```

### Paso 3. Clonación del Repositorio, Instalación de Dependencias y Aislamiento de Permisos

1. Descargar el código fuente, instalar dependencias del backend y transferir las imágenes iniciales del catálogo hacia `Backend/uploads/`:
   ```bash
   cd ~
   git clone https://github.com/EduardoDoradea/ProyectoSeguridad.git
   cd ~/ProyectoSeguridad/Backend && pnpm install
   scp *.jpg maestro@192.168.1.96:/home/maestro/ProyectoSeguridad/Backend/uploads/
   ```

2. **Separación de privilegios en `/opt/aternos`:** Para evitar que el proceso Node.js se ejecute bajo el usuario `maestro` (miembro de `sudo` y `docker`), se crea una cuenta de sistema sin shell (`aternos`) y se despliega la aplicación en `/opt/aternos/ProyectoSeguridad` en modo solo lectura, habilitando escritura únicamente sobre `Backend/uploads`:
   ```bash
   sudo useradd -r -s /usr/sbin/nologin aternos
   sudo mkdir -p /opt/aternos
   sudo cp -a /home/maestro/ProyectoSeguridad /opt/aternos/
   sudo chown -R root:aternos /opt/aternos/ProyectoSeguridad
   sudo chmod -R g+rX,g-w,o-rwx /opt/aternos/ProyectoSeguridad
   sudo mkdir -p /opt/aternos/ProyectoSeguridad/Backend/uploads
   sudo chown -R aternos:aternos /opt/aternos/ProyectoSeguridad/Backend/uploads
   sudo chmod 750 /opt/aternos/ProyectoSeguridad/Backend/uploads
   ```

### Paso 4. Configuración de Variables `.env`, Hardening de Aplicación y Servicio `systemd`

1. **Configuración de variables de entorno (`/opt/aternos/ProyectoSeguridad/Backend/.env`):** Archivo protegido con permisos `640` (`root:aternos`) y excluido del repositorio mediante `.gitignore`, apuntando a la instancia local de PostgreSQL en Docker y definiendo la clave secreta para la firma de tokens JWT:
   ```env
   PORT=3000
   DB_USER=aternos_admin
   DB_HOST=127.0.0.1
   DB_NAME=aternos_db
   DB_PASSWORD=PasswordSuperSeguro123!
   DB_PORT=5432
   JWT_SECRET=AternosClaveSecretaSuperSegura2026!
   ```
   ```bash
   sudo chown root:aternos /opt/aternos/ProyectoSeguridad/Backend/.env
   sudo chmod 640 /opt/aternos/ProyectoSeguridad/Backend/.env
   ```
   *(Nota de seguridad: En producción sobre `Aternos-srv`, tanto `DB_PASSWORD` como `JWT_SECRET` fueron reemplazados por secretos criptográficos aleatorios exclusivos del servidor).*

2. **Hardening nativo de cabeceras HTTP y controles de aplicación (Express.js y Frontend):** Para evitar filtrado de tecnologías, prevenir ataques de inyección, manipulación de lógica de negocio o escalada de privilegios sin depender de librerías externas restringidas (como `Helmet`), y aislar estrictamente las dos vulnerabilidades del ejercicio, se implementan los siguientes controles:
   * **Protección de cabeceras, CORS a mismo origen, bloqueo de manifiestos y confianza en proxy local (`Backend/index.js`):**
     ```javascript
     app.set('trust proxy', 'loopback');
     app.disable('x-powered-by');
     app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
     app.use((req, res, next) => {
       res.setHeader('X-Content-Type-Options', 'nosniff');
       res.setHeader('X-Frame-Options', 'DENY');
       res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
       res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
       next();
     });
     ```
     Adicionalmente, se bloquea la descarga directa de manifiestos (`package.json`, `pnpm-lock.yaml`, *dotfiles*), se restringe el cuerpo JSON a `16kb`, se aísla `/uploads` con `Content-Security-Policy: default-src 'none'; sandbox` y el manejador global oculta trazas internas.
   * **Prevención de enumeración de usuarios por estado, mensaje o *timing* (`CWE-204` / `CWE-208` en `authControlador.js`):** Cuando se consulta un correo inexistente en el login, el controlador ejecuta igualmente el cálculo criptográfico contra un `DUMMY_HASH` precalculado (coste `06`) y devuelve una respuesta uniforme (`HTTP 401 {"message": "Credenciales inválidas."}`), igualando el tiempo de respuesta entre usuarios válidos e inválidos.
   * **Limitador de tasa nativo en registro (`authControlador.js`):** El endpoint `POST /api/auth/registro` cuenta con un *rate-limiter* en memoria por IP real (máximo 3 registros por hora con purga de entradas expiradas, devolviendo `HTTP 429 Too Many Requests`), garantizando que la vulnerabilidad de fuerza bruta quede acotada exclusivamente al endpoint de inicio de sesión.
   * **Revocación inmediata de sesión y validación de rol en BD (`jwt.js`):** El middleware `verificarToken` exige algoritmo `HS256` y verifica en PostgreSQL en cada petición autenticada que el usuario continúe `activo = true` y mantenga su `rol` vigente, invalidando instantáneamente los tokens de cuentas deshabilitadas.
   * **Integridad transaccional de compras e inventario (`CWE-840` en `facturaDao.js` y `facturaControlador.js`):** `POST /api/factura/crear` restringe el acceso al rol comprador, valida cantidades enteras positivas e ignora precios enviados por el cliente, recalculando `totalPagar` en centavos exactos desde PostgreSQL bajo bloqueo de fila `SELECT ... FOR UPDATE`.
   * **Subida segura de imágenes con verificación de *magic bytes* (`CWE-434` en `multer.js` y `productoRuta.js`):** La autorización de rol (`vendedor` / `admin`) se ejecuta antes de procesar el flujo `multipart`; los archivos se renombran con `crypto.randomUUID()`, se valida extensión por lista blanca y se inspecciona la firma binaria real (PNG/JPEG/WEBP), eliminando del disco cualquier archivo falsificado.
   * **Mitigación de XSS y validación estricta de tipos (`CWE-79` / `CWE-20` / `CWE-209`):** En Frontend se codifican los caracteres `& < > " '`, se emplean *listeners* DOM en lugar de atributos `onclick` dinámicos y se bloquea el renderizado previo a validar sesión; en Backend se validan tipos primitivos, rangos de contraseñas (`8–72` bytes), IDs numéricos y escape de comodines en consultas parametrizadas `ILIKE`.

3. **Configuración del servicio con *Sandboxing* y auto-arranque (`systemd`):** Para garantizar persistencia tras reinicios, recuperación automática y principio de mínimo privilegio, se registra `/etc/systemd/system/aternos-backend.service`:
   ```ini
   [Unit]
   Description=Backend Node.js Proyecto Seguridad Aternos
   After=network.target docker.service

   [Service]
   Type=simple
   User=aternos
   Group=aternos
   WorkingDirectory=/opt/aternos/ProyectoSeguridad/Backend
   ExecStart=/usr/bin/node /opt/aternos/ProyectoSeguridad/Backend/index.js
   Restart=always
   RestartSec=3
   Environment=NODE_ENV=production

   # Directivas de aislamiento (Sandboxing)
   NoNewPrivileges=true
   PrivateTmp=true
   ProtectSystem=strict
   ProtectHome=true
   ProtectKernelTunables=true
   ProtectControlGroups=true
   ReadWritePaths=/opt/aternos/ProyectoSeguridad/Backend/uploads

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

1. **Nginx (`Reverse Proxy` endurecido):** Con `server_tokens off;` en `/etc/nginx/nginx.conf` y la siguiente configuración en `/etc/nginx/sites-enabled/default` (reenvío de IP real, límite de carga de `2 MB`, *timeouts*, cabeceras de seguridad, bloqueo de archivos ocultos y aislamiento de `/uploads/`):
   ```nginx
   server {
       listen 80 default_server;
       listen [::]:80 default_server;
       server_name _;

       client_max_body_size 2M;
       client_body_timeout 10s;
       client_header_timeout 10s;
       send_timeout 10s;

       add_header X-Content-Type-Options "nosniff" always;
       add_header X-Frame-Options "DENY" always;
       add_header Referrer-Policy "strict-origin-when-cross-origin" always;

       # Bloquear cualquier intento de acceso a archivos ocultos (.env, .git, .gitkeep)
       location ~ /\. {
           deny all;
           return 404;
       }

       # Aislar archivos estáticos subidos para impedir ejecución de HTML/SVG
       location /uploads/ {
           proxy_pass http://127.0.0.1:3000;
           add_header X-Content-Type-Options "nosniff" always;
           add_header Content-Security-Policy "default-src 'none'; sandbox" always;
       }

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $remote_addr;
       }
   }
   ```
   Validar y recargar con `sudo nginx -t && sudo systemctl reload nginx`.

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

1. **Reconocimiento de puertos, *fingerprinting* y omisión del Reverse Proxy (*Proxy Bypass*):**
   * Durante la fase de reconocimiento con **Nmap** sobre `192.168.1.96`, se identificaron abiertos los puertos `22/tcp` (SSH), `80/tcp` (HTTP/Nginx) y `3000/tcp open ppp?` (puerto por defecto asociado a aplicaciones Node.js/Express).
   * **Indicio en cabeceras HTTP:** Al realizar una consulta HTTP directa al puerto `3000` (`/api/producto/productos`) omitiendo Nginx, el backend respondió con **`HTTP 200`** (`0.02s`), desapareciendo la cabecera `Server: nginx` presente en el puerto `80` y exponiendo en su lugar **`Keep-Alive: timeout=5`** (firma característica del motor HTTP nativo de Node.js), lo que confirma la exposición directa de un servicio *single-threaded* sin amortiguación perimetral.
   * **Indicio de bloqueo del *Event Loop* por CPU:** Al enviar peticiones concurrentes al endpoint de autenticación (por ejemplo, durante el *fuzzing* de `V1`), se percibe un encolamiento progresivo en la latencia y una degradación transversal en rutas ligeras no relacionadas (`index.html` o `/api/producto/productos`), evidenciando que el cálculo de hashes se ejecuta de forma síncrona bloqueando el único hilo de ejecución del servidor.
2. **Impacto y pruebas de estrés (Denegación de Servicio / DoS):**
   * **Evasión de controles perimetrales:** Al estar expuesto directamente el puerto `3000`, cualquier regla de filtrado, *rate-limiting* o WAF configurada en Nginx es evadida.
   * **Colapso por concurrencia con `ApacheBench` (`ab`):** Durante la prueba de estrés enviando `2,000` peticiones concurrentes al endpoint de login (`/api/auth/inicioSesion`), el procesamiento síncrono (`bcrypt.compareSync`) saturó el hilo único (*Event Loop*) de Node.js, provocando el colapso de conexiones con el error **`Connection reset by peer (104)`** tras `2,541` peticiones y generando *timeouts* para los usuarios legítimos a nivel general.
   * **Mecánica en la cola TCP e impacto en la Tríada CIA (Disponibilidad):** Debido a que el socket de Express opera con un `backlog` TCP de `511` conexiones en espera mientras el único hilo ejecuta hashes síncronos en serie sobre `2 vCPU`, la cola del kernel se desborda y descarta nuevas conexiones, dejando inoperativa toda la plataforma web mientras persiste la carga. Conforme a **MITRE `T1499`**, esta interrupción del servicio a usuarios legítimos materializa el impacto directo sobre la **Disponibilidad**; una vez detenida la prueba, el demonio se estabiliza automáticamente (respaldado por `Restart=always` en `systemd`), permitiendo continuar con el resto de auditorías del laboratorio.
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
