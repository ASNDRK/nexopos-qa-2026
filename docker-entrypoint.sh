#!/bin/bash
# docker-entrypoint.sh
# Configura Laravel/NexoPos la primera vez que arranca el contenedor

set -e

echo "🚀 Iniciando configuración de NexoPos..."

# Esperar a que MySQL esté listo
echo "⏳ Esperando base de datos..."
until php -r "
new PDO(
  'mysql:host=' . getenv('DB_HOST') . ';port=' . getenv('DB_PORT') . ';dbname=' . getenv('DB_DATABASE'),
  getenv('DB_USERNAME'),
  getenv('DB_PASSWORD')
);
echo 'OK';
" 2>/dev/null | grep -q OK; do
  echo "   DB no disponible aún, reintentando..."
  sleep 3
done
echo "✅ Base de datos lista"

# Configurar .env con variables de entorno
cat > /var/www/html/.env << ENVEOF
APP_NAME=NexoPos
APP_ENV=${APP_ENV:-local}
APP_DEBUG=${APP_DEBUG:-true}
APP_URL=${APP_URL:-http://localhost:8000}

LOG_CHANNEL=stack
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=${DB_HOST:-db}
DB_PORT=${DB_PORT:-3306}
DB_DATABASE=${DB_DATABASE:-nexopos}
DB_USERNAME=${DB_USERNAME:-nexopos}
DB_PASSWORD=${DB_PASSWORD:-nexopos123}

BROADCAST_DRIVER=log
CACHE_DRIVER=file
FILESYSTEM_DISK=local
QUEUE_CONNECTION=sync
SESSION_DRIVER=file
SESSION_LIFETIME=120
ENVEOF

# Generar clave de aplicación si no existe
if ! grep -q "APP_KEY=base64:" /var/www/html/.env; then
  echo "🔑 Generando APP_KEY..."
  php artisan key:generate --force
fi

# Ejecutar migraciones
echo "📦 Ejecutando migraciones..."
php artisan migrate --force 2>/dev/null || echo "   (Las migraciones se aplicarán durante el setup web)"

# Limpiar caché
php artisan config:clear 2>/dev/null || true
php artisan cache:clear 2>/dev/null || true

# Asegurar permisos
chown -R www-data:www-data /var/www/html/storage
chown -R www-data:www-data /var/www/html/bootstrap/cache

echo "✅ NexoPos listo en http://localhost:8000"
echo "📋 Completa el asistente de instalación en el navegador"

# Iniciar Apache
exec "$@"
