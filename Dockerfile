# Dockerfile para NexoPos
# Construye la aplicación desde el código fuente de GitHub
# Base: PHP 8.2 + Apache (compatible con Laravel 12 / NexoPos 6.x)

FROM php:8.2-apache

# ─── Variables de entorno ────────────────────────────────────────────────────
ENV COMPOSER_ALLOW_SUPERUSER=1
ENV NODE_VERSION=20

# ─── Instalar dependencias del sistema ──────────────────────────────────────
RUN apt-get update && apt-get install -y \
    git \
    curl \
    unzip \
    zip \
    libpng-dev \
    libjpeg-dev \
    libfreetype6-dev \
    libzip-dev \
    libonig-dev \
    libxml2-dev \
    libpq-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install \
        pdo_mysql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        xml \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# ─── Instalar Node.js 20 ─────────────────────────────────────────────────────
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean

# ─── Instalar Composer ───────────────────────────────────────────────────────
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# ─── Configurar Apache ───────────────────────────────────────────────────────
RUN a2enmod rewrite headers

# Configuración del virtual host
RUN echo '<VirtualHost *:80>\n\
    DocumentRoot /var/www/html/public\n\
    <Directory /var/www/html/public>\n\
        AllowOverride All\n\
        Require all granted\n\
        Options -Indexes\n\
    </Directory>\n\
    ErrorLog ${APACHE_LOG_DIR}/error.log\n\
    CustomLog ${APACHE_LOG_DIR}/access.log combined\n\
</VirtualHost>' > /etc/apache2/sites-available/000-default.conf

# ─── Clonar NexoPos desde GitHub ────────────────────────────────────────────
WORKDIR /var/www/html

RUN git clone --depth=1 --branch master https://github.com/Blair2004/NexoPOS.git . \
    || git clone --depth=1 https://github.com/Blair2004/NexoPOS.git .

# ─── Instalar dependencias PHP ───────────────────────────────────────────────
RUN composer install --no-dev --optimize-autoloader --no-interaction

# ─── Instalar dependencias JS y compilar assets ──────────────────────────────
RUN npm ci && npm run build

# ─── Configurar permisos ─────────────────────────────────────────────────────
RUN chown -R www-data:www-data /var/www/html \
    && chmod -R 755 /var/www/html/storage \
    && chmod -R 755 /var/www/html/bootstrap/cache

# ─── Copiar .env de ejemplo ──────────────────────────────────────────────────
RUN cp .env.example .env

# ─── Script de inicio ─────────────────────────────────────────────────────────
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 80

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["apache2-foreground"]
