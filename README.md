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
* **Contenedorización y Orquestación:** Docker Engine y Docker Compose (aislamiento de servicios en la red virtual interna `red_aternos`).
* **Reverse Proxy:** Nginx (expuesto en el puerto `80`, redirigiendo el tráfico internamente hacia `127.0.0.1:3000`).
* **Firewall:** UFW (*Uncomplicated Firewall*) bajo política por defecto `deny incoming`, permitiendo únicamente los puertos `22/tcp` (SSH con *rate-limiting*) y `80/tcp` (HTTP).
* **Red de Desarrollo Colaborativo:** Tailscale VPN (para conexión remota segura sin exposición pública a Internet durante el desarrollo).
* **Backend:** Node.js (`node:20-alpine`) utilizando el framework Express.js.
* **Base de Datos:** PostgreSQL 16 (`postgres:16-alpine`). El modelo relacional consta de las tablas `usuario`, `factura`, `detalleFactura`, `producto` y `metodoPago`.
* **Dependencias Principales del Backend:** `cors`, `dotenv`, `express`, `jsonwebtoken`, `pg` y `bcrypt`.

### 2.2. Estructura de Carpetas del Proyecto

```text
[PENDIENTE: Agregar el árbol de directorios definitivo del proyecto (Frontend, Backend, Dockerfile y docker-compose.yml)]
```

### 2.3. Diagrama de Arquitectura de Red y Contenedores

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
|                                             +=====================|=|=========+   |
|                                             | RED INTERNA DOCKER (red_aternos)|   |
|                                             |                     | v         |   |
|                                             |          IP: 172.18.0.2         |   |
|                                             |   +-------------------------+   |   |
|                                             |   |   Contenedor 1: Web     |   |   |
|                                             |   |   (Node.js / Express)   |   |   |
|                                             |   +------------+------------+   |   |
|                                             |                |  ^             |   |
|                                             |     3. Consulta|  |4. Respuesta |   |
|                                             |        SQL     |  |   de datos  |   |
|                                             |    (Puerto 5432)  |             |   |
|                                             |                v  |             |   |
|                                             |          IP: 172.18.0.3         |   |
|                                             |   +------------+------------+   |   |
|                                             |   |   Contenedor 2: DB      |   |   |
|                                             |   |      (PostgreSQL)       |   |   |
|                                             |   +-------------------------+   |   |
|                                             +=================================+   |
+===================================================================================+
```

### 2.4. Diagrama Entidad-Relación de la Base de Datos

> **[PENDIENTE: Insertar el diagrama actualizado de la base de datos (`usuario`, `factura`, `detalleFactura`, `producto`, `metodoPago`)]**

---

## 3. Guía de Instalación y Despliegue Paso a Paso

El despliegue se realiza en la máquina virtual Debian (`Aternos-srv`). Durante la fase de desarrollo colaborativo se utiliza la red privada de Tailscale (y red local en el entorno de laboratorio) para evitar la exposición pública en Internet.

### Paso 1. Acceso Seguro al Servidor (SSH)
La autenticación en la máquina virtual se realiza exclusivamente mediante llaves criptográficas públicas (`Public Keys`), habiendo deshabilitado el acceso por contraseña y el login directo como `root`:
```bash
ssh maestro@100.85.81.100
```

### Paso 2. Clonación del Repositorio
Descargar el código fuente de la aplicación dentro del directorio de despliegue en el servidor:
```bash
cd ~/aternos-docker
git clone https://github.com/EduardoDoradea/ProyectoSeguridad.git
```

### Paso 3. Configuración del Entorno y Contenedores (`Docker`)
El proyecto se empaqueta y aísla en dos contenedores gestionados mediante `docker-compose.yml`:
1. **Contenedor de Aplicación (`aternos_web`):** Construye la imagen a partir del `Dockerfile`, instala las dependencias del proyecto (`pnpm install` / `npm install` para `express`, `pg`, `cors`, `dotenv`, `jsonwebtoken` y `bcrypt`), configura las variables de entorno de conexión y publica el puerto exclusivamente en el bucle local (`127.0.0.1:3000:3000`).
2. **Contenedor de Base de Datos (`aternos_db`):** Levanta una instancia de PostgreSQL 16 conectada únicamente a la red virtual interna `red_aternos` (puerto `5432` sin exposición al exterior) y respaldada por el volumen persistente `datos_db`.

### Paso 4. Despliegue de Contenedores e Inicialización de la Base de Datos
Construir las imágenes, levantar los contenedores en segundo plano y ejecutar el script SQL para crear las tablas `usuario`, `factura`, `detalleFactura`, `producto` y `metodoPago`:
```bash
# 1. Construir y levantar los contenedores de aplicación y base de datos
sudo docker compose up -d --build

# 2. Verificar que ambos contenedores estén activos
sudo docker ps

# 3. (Si aplica) Ejecutar el script SQL de inicialización en el contenedor PostgreSQL
sudo docker exec -i aternos_db psql -U aternos_admin -d aternos_db < init.sql
```

### Paso 5. Configuración del Servidor Web (Nginx) y Firewall (UFW)
1. **Nginx (`Reverse Proxy`):** Configurado en `/etc/nginx/sites-available/default` para escuchar peticiones HTTP en el puerto `80` y redirigirlas internamente mediante `proxy_pass http://localhost:3000;`.
2. **Firewall (`UFW`):** Configurado para bloquear todo el tráfico entrante no autorizado y permitir únicamente la administración por SSH (`22/tcp` con `LIMIT`) y el tráfico web (`80/tcp`).
3. **Verificación del servicio:**
   ```bash
   curl http://localhost
   ```

---

## 4. Usuarios y Credenciales de Prueba por Rol

La autenticación mediante JWT es obligatoria para acceder a todas las vistas y rutas restringidas según el rol del usuario:

| Rol del Sistema | Usuario | Correo | Contraseña |
| :--- | :--- | :--- | :--- |
| **Comprador** | Pedrito | 00098723@uca.edu.sv | pedrito123 |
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
* **Vulnerabilidad:** `PENDIENTE`
* **Ubicación:** `PENDIENTE`
* **Método de introducción:** `PENDIENTE`

---

## 6. Flujo de Trabajo en GitHub (`GitFlow`)

El desarrollo colaborativo del equipo se gestionó aplicando la metodología **GitFlow**:
* **Ramas permanentes:**
  * `main`: Rama de producción y entrega final estable.
  * `develop`: Rama principal de integración continua del equipo.
* **Ramas de apoyo (`Features`):** El proyecto se modularizó mediante las ramas específicas `feature/Back`, `feature/Front`, `feature/baseDatos`, `feature/conexionBackFront` y `feature/facturacion`, integrando los avances hacia la rama `develop` a través de *Pull Requests* revisados por el equipo.
