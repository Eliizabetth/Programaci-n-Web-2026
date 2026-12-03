<?php
session_start();
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare('SELECT * FROM productos WHERE id = :id');
        $stmt->execute(['id' => (int) $_GET['id']]);
        $prod = $stmt->fetch();
        if (!$prod) responder(['error' => 'No encontrado'], 404);
        responder($prod);
    }
    $stmt = $pdo->query('SELECT * FROM productos ORDER BY id DESC');
    responder($stmt->fetchAll());
}

// Proteger escritura: solo admin logueado
if (!isset($_SESSION['admin'])) {
    responder(['error' => 'No autorizado. Inicia sesión.'], 401);
}

$entrada = json_decode(file_get_contents('php://input'), true) ?? [];

if ($metodo === 'POST') {
    $nombre = trim($entrada['nombre'] ?? '');
    $precio = (float) ($entrada['precio'] ?? 0);
    $categoria = trim($entrada['categoria'] ?? '');
    $imagen = trim($entrada['imagen'] ?? '../img/Frame 1.png');

    if (strlen($nombre) < 3 || $precio <= 0 || $categoria === '') {
        responder(['error' => 'Datos inválidos (nombre min 3 letras, precio > 0)'], 422);
    }

    $stmt = $pdo->prepare('INSERT INTO productos (nombre, precio, categoria, imagen) VALUES (:n, :p, :c, :i)');
    $stmt->execute(['n' => $nombre, 'p' => $precio, 'c' => $categoria, 'i' => $imagen]);
    responder(['id' => (int)$pdo->lastInsertId(), 'nombre' => $nombre, 'precio' => $precio], 201);
}

if ($metodo === 'PUT') {
    $id = (int) ($_GET['id'] ?? 0);
    $nombre = trim($entrada['nombre'] ?? '');
    $precio = (float) ($entrada['precio'] ?? 0);
    $categoria = trim($entrada['categoria'] ?? '');
    $imagen = trim($entrada['imagen'] ?? '../img/Frame 1.png');

    if ($id <= 0 || strlen($nombre) < 3 || $precio <= 0) {
        responder(['error' => 'Datos inválidos para actualizar'], 422);
    }

    $stmt = $pdo->prepare('UPDATE productos SET nombre = :n, precio = :p, categoria = :c, imagen = :i WHERE id = :id');
    $stmt->execute(['n' => $nombre, 'p' => $precio, 'c' => $categoria, 'i' => $imagen, 'id' => $id]);
    responder(['mensaje' => 'Producto actualizado']);
}

if ($metodo === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) responder(['error' => 'ID inválido'], 422);

    $stmt = $pdo->prepare('DELETE FROM productos WHERE id = :id');
    $stmt->execute(['id' => $id]);
    http_response_code(204);
    exit;
}

responder(['error' => 'Método no permitido'], 405);