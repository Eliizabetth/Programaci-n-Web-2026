<?php
session_start();
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    if (isset($_SESSION['admin'])) {
        responder(['autenticado' => true, 'user' => $_SESSION['admin']]);
    }
    responder(['autenticado' => false], 401);
}

if ($metodo === 'POST') {
    $entrada = json_decode(file_get_contents('php://input'), true) ?? [];
    $email = trim($entrada['email'] ?? '');
    $password = $entrada['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
        responder(['error' => 'Ingresa un correo autorizado y tu contraseña'], 422);
    }

    $pdo = conectar();
    $stmt = $pdo->prepare('SELECT id, nombre, email, password, rol, puede_publicar FROM usuarios WHERE email = :e');
    $stmt->execute(['e' => $email]);
    $user = $stmt->fetch();

   if (!$user || !password_verify($password, $user['password'])) {
        responder(['error' => 'Correo no autorizado o contraseña incorrecta'], 401);
    }

    unset($user['password']);
    $_SESSION['admin'] = $user;
    responder(['mensaje' => 'Bienvenido', 'user' => $user]);
}

if ($metodo === 'DELETE') {
    session_destroy();
    responder(['mensaje' => 'Sesión cerrada']);
}

responder(['error' => 'Método no permitido'], 405);