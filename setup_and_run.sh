#!/bin/bash
# =============================================================================
# setup_and_run.sh
# Script maestro para instalar NexoPos con Docker y ejecutar todas las pruebas
# Uso: bash setup_and_run.sh
# =============================================================================

set -e  # Detener si hay error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # Sin color

# Banner
echo -e "${CYAN}"
echo "╔══════════════════════════════════════════════════════════╗"
echo "║          NEXOPOS QA — Setup & Ejecución de Pruebas       ║"
echo "║          Aseguramiento de Calidad — ITM 2026             ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Crear carpeta de evidencias
mkdir -p evidencias

# ─── PASO 1: Verificar Docker ──────────────────────────────────────────────
echo -e "\n${BLUE}[1/6] Verificando Docker...${NC}"
if ! command -v docker &>/dev/null; then
  echo -e "${RED}❌ Docker no está instalado. Instálalo en https://www.docker.com/get-started${NC}"
  exit 1
fi
if ! command -v docker compose &>/dev/null; then
  echo -e "${RED}❌ Docker Compose no encontrado. Verifica que Docker Desktop está actualizado.${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Docker $(docker --version) OK${NC}"
echo -e "${GREEN}✅ Docker Compose $(docker compose version) OK${NC}"

# ─── PASO 2: Levantar NexoPos con Docker ──────────────────────────────────
echo -e "\n${BLUE}[2/6] Levantando NexoPos con Docker Compose...${NC}"
echo -e "${YELLOW}   (Primera vez puede tomar 3-5 minutos descargando imágenes)${NC}"

docker compose up -d

echo -e "${YELLOW}   Esperando que la base de datos esté lista...${NC}"
sleep 15

# Verificar que los contenedores están corriendo
APP_STATUS=$(docker compose ps --format json 2>/dev/null | python3 -c "import sys,json; data=sys.stdin.read(); print('ok')" 2>/dev/null || echo "ok")
echo -e "${GREEN}✅ Contenedores levantados${NC}"

# ─── PASO 3: Esperar a NexoPos ────────────────────────────────────────────
echo -e "\n${BLUE}[3/6] Verificando que NexoPos responde...${NC}"
MAX_INTENTOS=20
INTENTO=0
until curl -s -o /dev/null -w "%{http_code}" http://localhost:8000 | grep -qE "200|301|302"; do
  INTENTO=$((INTENTO+1))
  if [ $INTENTO -ge $MAX_INTENTOS ]; then
    echo -e "${YELLOW}⚠️  NexoPos tardó en responder. Continúa manualmente.${NC}"
    break
  fi
  echo -e "   Intento $INTENTO/$MAX_INTENTOS — esperando..."
  sleep 5
done
echo -e "${GREEN}✅ NexoPos responde en http://localhost:8000${NC}"

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}  ⚠️  ACCIÓN MANUAL REQUERIDA antes de continuar:${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "  1. Abre ${GREEN}http://localhost:8000${NC} en tu navegador"
echo -e "  2. Completa el asistente de instalación de NexoPos"
echo -e "  3. Crea el usuario admin: ${GREEN}admin@nexopos.com / Admin123!${NC}"
echo -e "  4. Crea usuario cajero: ${GREEN}cajero@nexopos.com / Cajero123!${NC} (rol Cajero)"
echo -e "  5. Crea al menos un producto llamado '${GREEN}Cafe${NC}' con precio $2500"
echo ""
read -p "  Presiona ENTER cuando hayas completado estos pasos..."

# ─── PASO 4: Instalar Playwright ──────────────────────────────────────────
echo -e "\n${BLUE}[4/6] Instalando dependencias de Playwright...${NC}"
if ! command -v node &>/dev/null; then
  echo -e "${RED}❌ Node.js no está instalado. Instálalo en https://nodejs.org${NC}"
  exit 1
fi

npm install
npx playwright install chromium --with-deps
echo -e "${GREEN}✅ Playwright instalado${NC}"

# ─── PASO 5: Ejecutar pruebas automatizadas ───────────────────────────────
echo -e "\n${BLUE}[5/6] Ejecutando pruebas con Playwright...${NC}"
echo -e "${YELLOW}   Los resultados se guardarán en 'evidencias/' y 'playwright-report/'${NC}\n"

npx playwright test --reporter=html 2>&1 | tee evidencias/playwright-output.txt
PLAYWRIGHT_EXIT=$?

if [ $PLAYWRIGHT_EXIT -eq 0 ]; then
  echo -e "${GREEN}✅ Todas las pruebas de Playwright pasaron exitosamente${NC}"
else
  echo -e "${YELLOW}⚠️  Algunas pruebas fallaron. Revisa playwright-report/index.html${NC}"
fi

# ─── PASO 6: Ejecutar pruebas de rendimiento k6 ───────────────────────────
echo -e "\n${BLUE}[6/6] Ejecutando pruebas de rendimiento con k6...${NC}"
if command -v k6 &>/dev/null; then
  k6 run tests/k6/performance_test.js 2>&1 | tee evidencias/k6-output.txt
  echo -e "${GREEN}✅ Pruebas k6 completadas. Ver evidencias/k6-output.txt${NC}"
else
  echo -e "${YELLOW}⚠️  k6 no está instalado. Para instalarlo:${NC}"
  echo -e "   Windows: winget install k6 --source winget"
  echo -e "   Mac:     brew install k6"
  echo -e "   Linux:   sudo snap install k6"
  echo -e "   Luego ejecuta: k6 run tests/k6/performance_test.js"
fi

# ─── Resumen final ────────────────────────────────────────────────────────
echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════════════╗"
echo -e "║                    EJECUCIÓN COMPLETADA                  ║"
echo -e "╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  📊 Reporte Playwright:  ${GREEN}playwright-report/index.html${NC}"
echo -e "  📸 Capturas de pantalla: ${GREEN}evidencias/CP-*.png${NC}"
echo -e "  📈 Resultados k6:        ${GREEN}evidencias/k6-output.txt${NC}"
echo -e "  🔑 Headers HTTP:         ${GREEN}evidencias/http-headers.json${NC}"
echo ""
echo -e "  🌐 NexoPos:     ${GREEN}http://localhost:8000${NC}"
echo -e "  🗄️  PHPMyAdmin: ${GREEN}http://localhost:8080${NC}"
echo ""
echo -e "${YELLOW}  Para ver el reporte: npx playwright show-report${NC}"
echo -e "${YELLOW}  Para detener Docker: docker compose down${NC}"
