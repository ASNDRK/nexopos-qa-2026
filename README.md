# 🧪 NexoPos QA — Guía de Instalación CORRECTA
## ⚠️ La imagen blair2004/nexopos:latest NO existe en Docker Hub
## ✅ Solución: construir desde código fuente con Dockerfile

---

## 📋 Archivos incluidos

```
nexopos-qa/
├── docker-compose.yml       ← ACTUALIZADO: usa build, no pull
├── Dockerfile               ← NUEVO: construye NexoPos desde GitHub
├── docker-entrypoint.sh     ← NUEVO: configura Laravel al arrancar
├── playwright.config.js
├── package.json
├── tests/
│   ├── playwright/          ← Scripts de pruebas E2E
│   └── k6/                  ← Prueba de rendimiento
└── README.md
```

---

## 🚀 INSTALACIÓN PASO A PASO

### PASO 1 — Abrir terminal en la carpeta nexopos-qa

En Windows, haz clic derecho en la carpeta y selecciona
"Abrir en Terminal" o "Git Bash aquí".

---

### PASO 2 — Construir y levantar NexoPos

```bash
docker compose up -d --build
```

> ⚠️ La PRIMERA vez tarda 10-15 minutos porque:
> - Descarga PHP, Node.js, Apache
> - Clona NexoPos desde GitHub
> - Instala dependencias con Composer y npm
> - Compila los assets de Vue.js

Verás algo así mientras construye:
```
[+] Building 120s (15/15) FINISHED
[+] Running 3/3
  ✔ Container nexopos_db         Started
  ✔ Container nexopos_app        Started
  ✔ Container nexopos_phpmyadmin Started
```

---

### PASO 3 — Verificar que todo está corriendo

```bash
docker compose ps
```

Debes ver los 3 contenedores en estado "running":
```
NAME                  STATUS
nexopos_db            Up (healthy)
nexopos_app           Up
nexopos_phpmyadmin    Up
```

Si `nexopos_app` aparece como "restarting", espera 2 minutos y vuelve a verificar.

Ver logs si algo falla:
```bash
docker compose logs app --tail=50
```

---

### PASO 4 — Configurar NexoPos en el navegador

1. Abre Chrome y ve a: **http://localhost:8000**
2. Verás el asistente de instalación de NexoPos
3. Completa los datos:
   - La base de datos ya está configurada automáticamente
   - **Admin email:** `admin@nexopos.com`
   - **Admin password:** `Admin123!`
4. Finaliza el asistente

---

### PASO 5 — Crear datos de prueba necesarios

Una vez dentro del sistema, crea:

**Usuario Cajero** (para CP-010):
- Menú: Usuarios → Nuevo Usuario
- Email: `cajero@nexopos.com`
- Password: `Cajero123!`
- Rol: Cashier

**Producto de prueba** (para CP-005, CP-006, CP-012):
- Menú: Productos → Nuevo
- Nombre: `Cafe`
- Precio de venta: `2500`
- Stock inicial: `100`

---

### PASO 6 — Ejecutar pruebas Playwright

```bash
# Instalar Node.js primero si no lo tienes:
# https://nodejs.org (versión LTS)

npm install
npx playwright install chromium

# Ejecutar todas las pruebas:
npx playwright test --headed

# Ver reporte con capturas:
npx playwright show-report
```

---

### PASO 7 — Ejecutar prueba de rendimiento k6

**Instalar k6 en Windows:**
```powershell
# PowerShell como Administrador:
winget install k6 --source winget
```

**Ejecutar:**
```bash
k6 run tests/k6/performance_test.js
```

---

## 🗄️ Accesos útiles

| Servicio    | URL                      | Usuario/Contraseña         |
|-------------|--------------------------|----------------------------|
| NexoPos     | http://localhost:8000    | admin@nexopos.com / Admin123! |
| PHPMyAdmin  | http://localhost:8080    | nexopos / nexopos123       |

---

## 🛑 Comandos útiles Docker

```bash
# Detener todo
docker compose down

# Ver logs en tiempo real
docker compose logs -f app

# Reconstruir si cambias el Dockerfile
docker compose up -d --build

# Eliminar todo (incluyendo datos)
docker compose down -v
```

---

## ❓ Problemas frecuentes

| Problema | Solución |
|---|---|
| `failed to resolve reference blair2004/nexopos` | ✅ Ya corregido con el nuevo Dockerfile |
| Build falla en `npm run build` | Espera, tiene ~5 min. Si falla, ejecuta `docker compose logs app` |
| Puerto 8000 ocupado | Cambia `"8000:80"` a `"8001:80"` en docker-compose.yml |
| NexoPos muestra error de DB | Espera que `nexopos_db` diga `healthy` antes de abrir el browser |
| `version is obsolete` warning | Es solo un aviso, no afecta el funcionamiento |
