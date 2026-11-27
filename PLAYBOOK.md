# Playbook de Auditoría y Explotación — Proyecto Aternos

**Integrantes del Equipo:**
* Gerardo Cornejo Orellana
* Eduardo Jose Melendez Doradea
* Diego Antonio Retana Saravia
* Fernando Josue Escamilla Rivera
* Christian Adonay Penado Diaz

---

## 1. Requerimientos, Herramientas y Software Utilizado

### 1.1. Stack del Servidor, Virtualización y Dependencias del Proyecto
Para la construcción, aislamiento y despliegue de la plataforma (`Aternos-srv`) se emplearon las siguientes tecnologías y librerías:

* **Hipervisor y Red:** VirtualBox (exportación `.ova` con Adaptador Puente *Bridged* en `192.168.1.96`) y Tailscale VPN (exclusivamente para administración remota durante el desarrollo, deshabilitado en producción).
* **Sistema Operativo y Seguridad del Host:** Debian GNU/Linux 13.8 (`trixie`, Kernel `6.12.118+deb13-amd64`), `ufw` (*Uncomplicated Firewall*), `systemd` (con directivas de *sandboxing*), `apparmor`, `unattended-upgrades` y endurecimiento de red mediante `sysctl`.
* **Servidor Web Perimetral:** Nginx `1.26.3` configurado como *Reverse Proxy* hacia loopback IPv4.
* **Contenedorización y Base de Datos:** Docker y Docker Compose v2 ejecutando PostgreSQL `16` (`postgres:16-alpine`) con límites de recursos y `no-new-privileges`.
* **Entorno Backend y Paquetes (`pnpm`):** Node.js `v20.19.2` con los módulos `express` (`^5.3.0`), `pg` (`^8.23.1`), `jsonwebtoken` (`^9.0.3`), `bcrypt` (`^6.0.0`), `multer` (`^2.5.0`), `cors` (`^2.8.6`) y `dotenv` (`^18.0.9`).
* **Frontend:** HTML5, CSS3 y JavaScript Vanilla servidos de forma unificada en el mismo origen.

### 1.2. Herramientas de Auditoría y Evaluación
Para replicar las pruebas de auditoría documentadas en este playbook, se utilizaron las siguientes herramientas sobre un entorno Linux (Arch Linux / CachyOS):

**Software Base y de Red:**
* **Sistema Operativo Atacante:** Linux (Kernel 6.12+).
* **Nmap:** Utilizado para el escaneo de puertos y descubrimiento de servicios (`nmap -p- --min-rate 1000 -T4`).
* **cURL:** Utilizado para pruebas manuales de endpoints y validación de respuestas HTTP directas.
* **Python 3:** Utilizado para la ejecución de scripts de agotamiento de sockets (Slowloris).
* **ApacheBench (ab):** Herramienta de estrés web utilizada para pruebas de Denegación de Servicio (DoS).

**Herramientas de Intercepción y Ataque Web:**
* **OWASP ZAP (v2.17.0):** Proxy de intercepción utilizado para analizar el tráfico, descubrir endpoints y ejecutar el ataque de fuerza bruta mediante su módulo *Fuzzer*.
* **Brave Browser:** Navegador basado en Chromium, configurado con un perfil aislado y enrutado forzosamente a través del proxy de ZAP.
* **Diccionario RockYou:** Lista pública de contraseñas filtradas, utilizada como payload para el ataque de fuerza bruta.

**Plugins / Extensiones:**
* No se requirieron extensiones externas; se utilizaron las capacidades nativas del *Fuzzer* de OWASP ZAP y las opciones de línea de comandos de ApacheBench y Python.

---

## 2. Infraestructura del Servidor

El entorno de laboratorio simula una arquitectura de comercio electrónico en capas endurecida, desplegada sobre una máquina virtual con **2 GB de RAM, 2 vCPU y 20 GB de almacenamiento** en modo **Adaptador Puente (`192.168.1.96`)**:

* **Servidor Web (Reverse Proxy):** Nginx `1.26.3` escuchando en el puerto `80/tcp`. Oculta su versión (`server_tokens off;`), reenvía la IP real (`X-Real-IP` / `X-Forwarded-For`), bloquea archivos ocultos (`location ~ /\.`), aplica cabeceras defensivas (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `CSP: sandbox` en `/uploads/`) y limita el tamaño de carga a `2M` con *timeouts* de `10s`.
* **Aplicación (Backend):** Node.js `v20.19.2` / Express.js desplegado en `/opt/aternos/ProyectoSeguridad`. Se ejecuta bajo el usuario dedicado sin privilegios ni shell `aternos` mediante `systemd` (`NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome=true`, `PrivateTmp=true`). **Escucha deliberadamente en `0.0.0.0:3000`**.
* **Base de Datos:** PostgreSQL `16` orquestado mediante Docker (`aternos_db`). Expuesto únicamente en `127.0.0.1:5432`, con cuotas estrictas (`512 MB` RAM, `1.0` CPU, `pids_limit: 100`), `no-new-privileges:true` y restricciones `CHECK` de integridad sobre roles, precios y stock.
* **Firewall (UFW) y SSH:** Política `deny incoming` por defecto y acceso SSH exclusivo por llave pública (`PasswordAuthentication no`, `PermitRootLogin no`, `AllowUsers maestro`), permitiendo únicamente `22/tcp` (con `LIMIT`), `80/tcp` (Nginx) y **`3000/tcp` (Backend expuesto deliberadamente)**.

```text
[ Cliente / Auditor ]
         |
         +---> Puerto 80/tcp (UFW) ---> [ Nginx Reverse Proxy ] ---> 127.0.0.1:3000
         |                                                                 |
         +---> Puerto 3000/tcp (UFW - V2 Bypass) --------------------------+
                                                                           v
                                                       [ Node.js / Express (Usuario: aternos) ]
                                                                           |
                                                                    127.0.0.1:5432
                                                                           v
                                                       [ Docker: PostgreSQL 16 (aternos_db) ]
```

---

## 3. Vulnerabilidad V1: Ausencia de Rate Limiting en Inicio de Sesión (Fuerza Bruta)

* **Severidad:** Crítica.
* **Clasificación MITRE:**
  * **CWE:** `CWE-307` (*Improper Restriction of Excessive Authentication Attempts*).
  * **MITRE ATT&CK:** `T1110` (*Brute Force*) / `T1110.001` (*Password Guessing*).
  * **CAPEC:** `CAPEC-49` (*Password Brute Forcing*).
* **Ubicación e Implementación en el Código:**
  * En `Backend/rutas/authRuta.js` y `Backend/controladores/authControlador.js` (`POST /api/auth/inicioSesion`), se omitió deliberadamente cualquier *middleware* limitador de intentos por IP/cuenta, bloqueo temporal o CAPTCHA (a diferencia del endpoint `POST /api/auth/registro`, el cual sí cuenta con un *rate-limiter* en memoria de máximo 3 registros por hora por IP real que responde `HTTP 429`).
  * Adicionalmente, `inicioSesionCliente` implementa validación en tiempo constante mediante un `DUMMY_HASH` precalculado (`$2a$06$...`) y mensajes genéricos (`HTTP 401 {"message": "Credenciales inválidas."}`), eliminando la enumeración de usuarios para aislar limpiamente el vector de fuerza bruta por diccionario.

### Pasos para Explotar (Generar el Golpe):

<img width="4840" height="3288" alt="flujograma-v1-ausencia-de-rate-limiting-en-inicio-de-sesión-cwe-307" src="https://github.com/user-attachments/assets/ae0a4c2d-e0bf-4035-964d-3e7589c351af" />

**Paso 1: Configurar el Proxy e Interceptar**
1. Abrir OWASP ZAP y verificar que escuche en `127.0.0.1:8080`.
2. Abrir Brave con un perfil temporal forzando el tráfico por ZAP:
~~~bash
brave --proxy-server="http://127.0.0.1:8080" --user-data-dir=/tmp/zap-brave
~~~
3. Navegar a `http://192.168.1.96/login/login.html` e intentar un login fallido (ej. usuario `00043524@uca.edu.sv` y contraseña `x`).

**Paso 2: Enviar al Fuzzer**
1. En ZAP, ir a la pestaña **History**.
2. Buscar la petición `POST /api/auth/inicioSesion`.
3. Clic derecho -> **Attack** -> **Fuzz...**
4. Seleccionar la palabra `x` de la contraseña en el JSON y hacer clic en **Add**.
5. En **Type**, seleccionar **File** y cargar la lista `rockyou.txt`.
6. En la pestaña **Options** del Fuzzer, configurar los hilos a `100` para acelerar el ataque.
7. Clic en **Start Fuzzer**.

**Evidencia de Éxito (El Golpe):**
El ataque enviará decenas de miles de peticiones sin recibir bloqueos (HTTP 429). Al procesar el diccionario RockYou, la herramienta encontrará la contraseña correcta.
* **Petición exitosa:** `#59864`
* **Status:** `200 OK`
* **Payload (Contraseña):** `pecado`
* **Respuesta:** Tamaño mayor (incluye el token `JWT`, rol y nombre del usuario), diferenciándose claramente de las respuestas fallidas uniformes (`{"message": "Credenciales inválidas."}`), logrando la toma de control de la cuenta (*Account Takeover*).

### Remediación Recomendada (`V1`)
Implementar un *middleware* limitador de intentos en `POST /api/auth/inicioSesion` (por ejemplo con `express-rate-limit` o un control en memoria por IP y correo electrónico) que bloquee temporalmente tras **5 intentos fallidos en una ventana de 15 minutos** devolviendo `HTTP 429 Too Many Requests`.

---

## 4. Vulnerabilidad V2: Exposición Directa del Puerto 3000 y Denegación de Servicio (DoS)

* **Severidad:** Alta.
* **Clasificación MITRE:**
  * **CWE:** `CWE-668` (*Exposure of Resource to Wrong Sphere*), `CWE-16` (*Configuration*), `CWE-284` (*Improper Access Control*) y `CWE-400` (*Uncontrolled Resource Consumption*).
  * **MITRE ATT&CK:** `T1046` (*Network Service Discovery*) y `T1499` (*Endpoint Denial of Service*).
* **Ubicación e Implementación en Servidor y Código:**
  La vulnerabilidad se compone de tres elementos combinados deliberadamente:
  1. **Exposición en Firewall (`UFW`):** Regla explícita `sudo ufw allow 3000/tcp` hacia la red externa.
  2. **Escucha abierta en Express (`Backend/index.js`):** Uso de `app.listen(PORT, '0.0.0.0')` en lugar de `127.0.0.1`, permitiendo conectarse directamente al proceso Node.js omitiendo el proxy inverso Nginx (identificable en reconocimiento porque en `3000/tcp` desaparece `Server: nginx` y aparece `Keep-Alive: timeout=5`, firma nativa del motor HTTP de Node.js).
  3. **Procesamiento criptográfico síncrono (`Backend/utils/hash.js`):** Uso de `bcrypt.compareSync` dentro del flujo de login. Dado que Node.js opera sobre un único hilo de ejecución (*Event Loop*) y la VM dispone de `2 vCPU`, una ráfaga concurrente de cálculos síncronos bloquea por completo el hilo principal e impide atender al resto de usuarios legítimos en cualquier ruta del sitio.

### Pasos para Explotar (Generar el Golpe):

<img width="3882" height="2460" alt="flujograma-v2-exposición-del-puerto-3000-y-saturación-del-event-loop-cwe-668-cwe-400" src="https://github.com/user-attachments/assets/a86b9ddc-4373-41e4-8e42-2bb943154a09" />

**Paso 1: Confirmar el Bypass del Proxy**
Ejecutar una petición directa al puerto 3000 desde la terminal:
~~~bash
curl -s -w "\n[HTTP %{http_code}]\n" http://192.168.1.96:3000/api/producto/productos
~~~
*Si responde `HTTP 200`, se confirma que se está evadiendo el Nginx del puerto 80.*

**Paso 2: Ataque de Estrés (DoS) con ApacheBench**
El siguiente comando envía 2,000 peticiones concurrentes al endpoint de login, forzando el cálculo síncrono de `bcrypt` y saturando la CPU del servidor. *(Nota: Asegúrate de tener subido el límite de archivos con `ulimit -n 100000` en tu terminal).*

~~~bash
ab -n 1000000 -c 2000 -p /tmp/payload.json -T application/json http://192.168.1.96:3000/api/auth/inicioSesion
~~~
*(Si no tienes el archivo payload, créalo antes con: `echo '{"email":"00043524@uca.edu.sv","contrasenia":"x"}' > /tmp/payload.json`)*

**Evidencia de Éxito (El Golpe):**
El servidor colapsará y cortará las conexiones. Verás el error:
~~~text
apr_socket_recv: Connection reset by peer (104)
Total of 2541 requests completed
~~~
Durante este escenario, la página web (`http://192.168.1.96`) se vuelve inaccesible o extremadamente lenta para los usuarios legítimos (*Timeouts*).

* **Mecánica del colapso y justificación de impacto (Tríada CIA — Disponibilidad):** El socket de escucha de Node.js dispone de una cola TCP (`backlog`) de `511` conexiones pendientes. Mientras `bcrypt.compareSync` mantiene bloqueado el único hilo del *Event Loop* procesando cada cálculo criptográfico de forma secuencial en una máquina de `2 vCPU`, la cola del kernel se llena rápidamente y rechaza nuevas conexiones entrantes (`Connection reset by peer`), provocando *timeouts* transversales en todo el comercio electrónico (catálogo, carrito y paneles). Bajo el estándar **MITRE `T1499` (*Endpoint Denial of Service*)**, impedir el acceso legítimo durante la ventana de saturación constituye un compromiso efectivo de la **Disponibilidad** sin requerir el apagado permanente del sistema operativo; al cesar la ráfaga, el servicio retoma la atención (respaldado por `Restart=always` en `systemd`), garantizando que el entorno de laboratorio continúe evaluable.

**Nota sobre Evaluación Complementaria de Agotamiento de Sockets (*Slowloris*):**
Como contraste técnico durante la auditoría (y en concordancia con la evidencia documentada en `README.md`), se evaluó la apertura sostenida de hasta `3,000` conexiones simultáneas incompletas contra el servicio. Ante esta prueba, el motor asíncrono de E/S y los *timeouts* nativos de cabeceras de Node.js `v20` demostraron resiliencia manteniéndose en línea, lo que confirmó empíricamente que el vector real de caída radica en la **saturación síncrona de CPU sobre el *Event Loop*** al carecer de protección perimetral en el puerto `3000/tcp`.

### Remediación Recomendada (`V2`)
1. **Cerrar la exposición directa en el firewall:** `sudo ufw delete allow 3000/tcp`.
2. **Restringir Express a la interfaz local:** Cambiar `app.listen(PORT, '0.0.0.0')` por `app.listen(PORT, '127.0.0.1')` en `Backend/index.js` para forzar que todo el tráfico pase obligatoriamente por Nginx (`80/tcp`).
3. **Desbloquear el *Event Loop*:** Reemplazar `bcrypt.compareSync(...)` por la versión asíncrona no bloqueante `await bcrypt.compare(...)` en `Backend/utils/hash.js` (delegando el cómputo al *thread pool* de `libuv`).

---

## 5. Conclusión del Playbook

Este documento demuestra empíricamente que las dos únicas vulnerabilidades introducidas deliberadamente en el entorno `Aternos-srv` están correctamente acotadas y generan un impacto verificable:
1. **`V1` (`CWE-307`):** La ausencia de *Rate Limiting* en `/api/auth/inicioSesion` compromete la confidencialidad e integridad mediante toma de control de cuentas (*Account Takeover*).
2. **`V2` (`CWE-668` / `CWE-400`):** La exposición directa del puerto `3000/tcp` permite evadir los controles perimetrales de Nginx y degradar severamente la disponibilidad global del sitio mediante bloqueo síncrono de CPU en el *Event Loop*.
