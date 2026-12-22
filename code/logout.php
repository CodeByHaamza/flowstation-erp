<?php
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

ouvrir_session();
$_SESSION = [];
session_destroy();
header('Location: index.php');
