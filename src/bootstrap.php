<?php
declare(strict_types=1);

/* Chargé par toutes les pages et toute l'API. Ce dossier n'est pas servi par Apache. */

date_default_timezone_set('Europe/Paris');
ini_set('display_errors', '0');

require __DIR__ . '/base.php';
require __DIR__ . '/session.php';
require __DIR__ . '/api.php';
