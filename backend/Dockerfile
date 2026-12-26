
FROM php:8.4-apache

# Install system dependencies and PHP extensions
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    zip \
    curl \
    libpq-dev \
    libzip-dev \
    libicu-dev \
    libxml2-dev \
    libonig-dev \
    && docker-php-ext-install \
        pdo_pgsql \
        mbstring \
        bcmath \
        intl \
        zip \
        opcache \
    && a2enmod rewrite headers \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Configure Apache document root directly
RUN sed -ri 's!/var/www/html!/var/www/html/public!g' \
    /etc/apache2/sites-available/000-default.conf \
    /etc/apache2/apache2.conf

# Configure Apache to listen on Render port 10000
RUN sed -ri 's/Listen 80/Listen 10000/' /etc/apache2/ports.conf \
    && sed -ri 's/:80/:10000/' /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Copy Laravel backend
COPY . .

# Create Laravel rewrite rules
RUN printf '%s\n' \
'<IfModule mod_rewrite.c>' \
'    <IfModule mod_negotiation.c>' \
'        Options -MultiViews -Indexes' \
'    </IfModule>' \
'    RewriteEngine On' \
'    RewriteCond %{HTTP:Authorization} .' \
'    RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]' \
'    RewriteCond %{HTTP:X-XSRF-TOKEN} .' \
'    RewriteRule .* - [E=HTTP_X_XSRF_TOKEN:%{HTTP:X-XSRF-TOKEN}]' \
'    RewriteCond %{REQUEST_FILENAME} !-d' \
'    RewriteCond %{REQUEST_URI} (.+)/$' \
'    RewriteRule ^ %1 [L,R=301]' \
'    RewriteCond %{REQUEST_FILENAME} !-d' \
'    RewriteCond %{REQUEST_FILENAME} !-f' \
'    RewriteRule ^ index.php [L]' \
'</IfModule>' \
> public/.htaccess

# Ensure Apache can use the Laravel public directory
RUN printf '<Directory /var/www/html/public>\n\
    AllowOverride All\n\
    Require all granted\n\
</Directory>\n' > /etc/apache2/conf-available/laravel.conf \
    && a2enconf laravel

# Create required Laravel directories before Composer
RUN mkdir -p \
    bootstrap/cache \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    && chmod -R 775 bootstrap/cache storage

# Install production dependencies
RUN composer install \
    --no-dev \
    --optimize-autoloader \
    --no-interaction \
    --prefer-dist

# Set Laravel permissions
RUN chown -R www-data:www-data \
    /var/www/html/storage \
    /var/www/html/bootstrap/cache \
    && chmod -R 775 \
    /var/www/html/storage \
    /var/www/html/bootstrap/cache

EXPOSE 10000

CMD ["apache2-foreground"]
