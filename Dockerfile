FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf 'upload_max_filesize = 5M\npost_max_size = 30M\n' > "$PHP_INI_DIR/conf.d/envois.ini" \
    && sed -ri 's!/var/www/html!/var/www/html/code!g' /etc/apache2/sites-available/000-default.conf \
    && printf 'ServerName localhost\nServerTokens Prod\n<Directory /var/www/html/code>\n    Options -Indexes\n</Directory>\n' > /etc/apache2/conf-available/station.conf \
    && a2enconf station \
    && install -d -o www-data -g www-data -m 700 /var/lib/flowstation

ENV DATA_DIR=/var/lib/flowstation
WORKDIR /var/www/html
# Seul code/ est servi : src/ reste hors de portée du navigateur
COPY src/ ./src/
COPY code/ ./code/
