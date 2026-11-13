# Plataforma de Comercio Electrónico — Laboratorio de Seguridad (`Aternos-srv`)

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
* **Reverse Proxy:** Nginx `1.26.3` (expuesto en el puerto `80`, redirigiendo el tráfico internamente hacia `127.0.0.1:3000`, ocultando su versión con `server_tokens off;` e incluyendo la cabecera `X-Content-Type-Options: nosniff`).
* **Firewall:** UFW (*Uncomplicated Firewall*) bajo política por defecto `deny incoming`, permitiendo los puertos `22/tcp` (SSH con *rate-limiting*), `80/tcp` (HTTP) y `3000/tcp` (expuesto deliberadamente como vulnerabilidad de servidor).
* **Red de Desarrollo Colaborativo:** Tailscale VPN (para conexión remota segura sin exposición pública a Internet durante el desarrollo) y Adaptador Puente (*Bridged*) para la red local del laboratorio.
* **Backend (Host):** Node.js (`v20.19.2`) utilizando el framework Express.js y el gestor de paquetes `pnpm` (`12.18.0`), ejecutándose directamente sobre el servidor anfitrión en el puerto `3000`. Incluye *hardening* nativo de cabeceras HTTP (`X-Content-Type-Options: nosniff` y desactivación de `X-Powered-By`).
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

![alt text](image-1.png)

---

## 3. Guía de Instalación y Despliegue Paso a Paso

El despliegue se realiza en la máquina virtual Debian (`Aternos-srv`). Durante la fase de desarrollo colaborativo se utiliza la red privada de Tailscale, y para el entorno de evaluación se conecta mediante **Adaptador Puente (*Bridged*)** a la red local del laboratorio (o importando directamente el archivo `.ova` preconfigurado).

### Paso 0. Creación de la Máquina Virtual e Instalación de Paquetes Base
1. **Especificaciones de la VM (VirtualBox):**
   * **Sistema Operativo:** Debian GNU/Linux 13 (`trixie` — 64-bit) sin entorno gráfico (servidor minimalista).
   * **Recursos asignados:** 2 GB de memoria RAM, 2 vCPU y 20 GB de almacenamiento dinámico.
   * **Configuración de Red:** Adaptador 1 en modo **Adaptador Puente (*Bridged Adapter*)** conectado a la interfaz física del laboratorio para permitir la visibilidad en la subred local sin exponer el equipo a Internet público.
2. **Instalación de servicios y dependencias del sistema operativo:**
   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y nginx ufw curl git ca-certificates docker.io docker-compose-v2 nodejs npm
   sudo npm install -g pnpm
   sudo systemctl enable --now nginx docker
   ```

### Paso 1. Acceso Seguro al Servidor (SSH)
La autenticación remota en la máquina virtual se realiza exclusivamente mediante llaves criptográficas públicas (`Public Keys`), habiendo deshabilitado el acceso por contraseña (`PasswordAuthentication no`) y el login directo como `root` (`PermitRootLogin no`) en `/etc/ssh/sshd_config`:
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

### Paso 4. Configuración del Entorno Backend y *Hardening* de Cabeceras
1. Navegar al directorio del backend, instalar las dependencias del proyecto utilizando `pnpm` (`express`, `pg`, `cors`, `dotenv`, `jsonwebtoken`, `multer` y `bcrypt`) y configurar las variables de entorno (`.env`) apuntando a `127.0.0.1:5432`:
   ```bash
   cd Backend
   pnpm install
   ```
2. **Protección de cabeceras HTTP en Express.js:** Para evitar el filtrado de tecnologías del servidor y prevenir ataques de *MIME-sniffing* sin utilizar librerías externas restringidas (como `Helmet`), el archivo principal `Backend/index.js` implementa de forma nativa el siguiente *middleware* de seguridad antes de declarar las rutas:
   ```javascript
   app.disable('x-powered-by');
   app.use((req, res, next) => {
     res.setHeader('X-Content-Type-Options', 'nosniff');
     next();
   });
   ```
3. Iniciar el servicio en el puerto `3000`:
   ```bash
   pnpm start
   ```

### Paso 5. Configuración del Servidor Web (Nginx) y Firewall (UFW)
1. **Nginx (`Reverse Proxy`):** Configurado en `/etc/nginx/sites-available/default` para escuchar peticiones HTTP en el puerto `80` y redirigirlas internamente mediante `proxy_pass http://localhost:3000;`, contando además con protección de cabeceras (`X-Content-Type-Options: nosniff`) y ocultamiento de versión (`server_tokens off;`) en `/etc/nginx/nginx.conf`.
2. **Firewall (`UFW`):** Configurado con política por defecto denegada entrante (`default deny incoming`), habilitando la administración por SSH (`22/tcp` con `LIMIT`), el tráfico web principal (`80/tcp`) y exponiendo deliberadamente el puerto del backend (`3000/tcp`):
   ```bash
   sudo ufw default deny incoming
   sudo ufw default allow outgoing
   sudo ufw limit 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 3000/tcp
   sudo ufw enable
   ```
3. **Verificación del servicio:**
   ```bash
   curl -I http://localhost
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
* **Clasificación MITRE:**
  * **MITRE CWE (Debilidad):** `CWE-307` (*Improper Restriction of Excessive Authentication Attempts*).
  * **MITRE ATT&CK (Técnica):** `T1110` (*Brute Force*) / `T1110.001` (*Password Guessing*).
  * **MITRE CAPEC (Patrón de Ataque):** `CAPEC-49` (*Password Brute Forcing*).
* **Ubicación:**
  * Enrutador de autenticación: `Backend/rutas/authRuta.js` (definición del *endpoint* `POST` de login sin *middleware* limitador de tasa de peticiones).
  * Controlador de autenticación: `Backend/controladores/authControlador.js` y acceso a datos en `Backend/baseDatos/DAOs/authDao.js` (verificación de credenciales sin registro ni contador de intentos fallidos).
* **Método de introducción:** Se omitió deliberadamente la implementación de un *middleware* de límite de peticiones (*rate-limiting*) en la ruta de inicio de sesión y no se programó ningún mecanismo de bloqueo temporal de cuenta, retardo progresivo (*throttling*) ni validación por CAPTCHA tras múltiples intentos fallidos.
* **Vectores de explotación e impacto potencial:** Permite que un atacante utilice herramientas automatizadas de fuerza bruta o ataques de diccionario (como `Hydra`, `Burp Suite Intruder`, `ffuf` o scripts personalizados) enviando cientos de combinaciones de contraseñas por minuto hacia el *endpoint* de login (tanto por el puerto `80` como directamente al puerto `3000`) hasta descubrir credenciales válidas y obtener un token JWT legítimo, logrando incluso escalar privilegios si compromete una cuenta con rol de **Administrador**.

### 5.2. A Nivel de Servidor (Infraestructura)
* **Vulnerabilidad:** Puertos abiertos innecesarios (servicios expuestos que no deberían estarlo).
* **Clasificación MITRE:**
  * **MITRE CWE (Debilidad):** `CWE-16` (*Configuration*) / `CWE-284` (*Improper Access Control*) y `CWE-400` (*Uncontrolled Resource Consumption* al carecer de la intermediación del proxy).
  * **MITRE ATT&CK (Técnicas):** `T1046` (*Network Service Discovery* — detección del puerto `3000/tcp` expuesto) y `T1499` (*Endpoint Denial of Service* — saturación directa del servicio backend).
* **Ubicación:** Reglas del firewall UFW del servidor (`sudo ufw allow 3000/tcp`) y servicio de Node.js escuchando en todas las interfaces de red (`0.0.0.0:3000` en `Backend/index.js`).
* **Método de introducción:** Aunque la arquitectura dispone de Nginx como *Reverse Proxy* en el puerto `80/tcp` para gestionar, filtrar y centralizar el acceso web, se abrió deliberadamente el puerto `3000/tcp` en el firewall UFW hacia la red externa. Esto deja expuesto directamente el motor backend de Node.js/Express ante escaneos de reconocimiento (`nmap`), permitiendo a un atacante evadir por completo el proxy inverso Nginx para interactuar o atacar directamente el proceso de la aplicación en el puerto `3000` (manteniendo sus cabeceras HTTP aseguradas mediante `X-Content-Type-Options: nosniff` y `app.disable('x-powered-by')` para aislar la exposición del puerto como única vulnerabilidad de infraestructura).
* **Vectores de explotación e impacto potencial (Evasión de Reverse Proxy):** Al atacar directamente `http://<IP_SERVIDOR>:3000` sin la protección ni amortiguación de Nginx, un atacante puede degradar o derribar el servicio mediante:
  1. **Agotamiento de sockets (*Slowloris* directo al backend):** Envío de cabeceras HTTP fragmentadas o conexiones lentas (`slowhttptest` / `slowloris`) directamente contra el servidor HTTP nativo de Node.js, saturando sus sockets disponibles e impidiendo que responda a usuarios legítimos.
  2. **Bloqueo del *Event Loop* (Saturación de un solo hilo):** Dado que Node.js opera sobre un único hilo de ejecución (*single-threaded*), una inundación de peticiones concurrentes (`ab`, `wrk`, `siege`) o ráfagas de *hashing* sobre rutas con `bcrypt` directo al puerto `3000` satura el uso de CPU del proceso y congela la aplicación.
  3. **Evasión de límites de carga útil (*Payload Crash*):** Al saltarse el límite de tamaño de petición de Nginx (`client_max_body_size`), el atacante puede enviar cuerpos de petición masivos o malformados directamente a Express.js para agotar la memoria del proceso (`Out of Memory`) o provocar una caída del servicio (`502 Bad Gateway` en el puerto `80`).

---

## 6. Flujo de Trabajo en GitHub (`GitFlow`)

El desarrollo colaborativo del equipo se gestionó aplicando la metodología **GitFlow**:
* **Ramas permanentes:**
  * `main`: Rama de producción y entrega final estable.
  * `develop`: Rama principal de integración continua del equipo.
* **Ramas de apoyo (`Features`):** El proyecto se modularizó mediante las ramas específicas `feature/Back`, `feature/Front`, `feature/baseDatos`, `feature/conexionBackFront` y `feature/facturacion`, integrando los avances hacia la rama `develop` a través de *Pull Requests* revisados por el equipo.
