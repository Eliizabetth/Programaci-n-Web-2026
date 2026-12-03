<?php
session_start();
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

if (!isset($_SESSION['admin'])) {
    responder(['error' => 'No autorizado'], 401);
}

$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];
$modulo = $_GET['modulo'] ?? '';
$entrada = json_decode(file_get_contents('php://input'), true) ?? [];

// MODERACIÓN DE RESEÑAs
if ($modulo === 'resenas') {
    if ($metodo === 'GET') {
        $stmt = $pdo->query('SELECT * FROM resenas ORDER BY id DESC');
        responder($stmt->fetchAll());
    }
    if ($metodo === 'PUT') {
        $id = (int) ($_GET['id'] ?? 0);
        $estado = $entrada['estado'] ?? 'pendiente';
        $stmt = $pdo->prepare('UPDATE resenas SET estado = :e WHERE id = :id');
        $stmt->execute(['e' => $estado, 'id' => $id]);
        responder(['mensaje' => "Reseña marcada como $estado"]);
    }
    if ($metodo === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        $stmt = $pdo->prepare('DELETE FROM resenas WHERE id = :id');
        $stmt->execute(['id' => $id]);
        http_response_code(204);
        exit;
    }
}

// MENSAJERÍA Y AUTO-RESPUESTA
if ($modulo === 'mensajes') {
    if ($metodo === 'GET') {
        $mensajes = $pdo->query('SELECT * FROM mensajes ORDER BY id DESC')->fetchAll();
        $config = $pdo->query('SELECT clave, valor FROM configuracion')->fetchAll(PDO::FETCH_KEY_PAIR);
        responder(['mensajes' => $mensajes, 'config' => $config]);
    }
    if ($metodo === 'PUT') {
        // Responder mensaje directo
        if (isset($_GET['id'])) {
            $id = (int) $_GET['id'];
            $resp = trim($entrada['respuesta'] ?? '');
            if ($resp === '') responder(['error' => 'La respuesta no puede ir vacía'], 422);
            $stmt = $pdo->prepare('UPDATE mensajes SET respuesta = :r, respondido = 1 WHERE id = :id');
            $stmt->execute(['r' => $resp, 'id' => $id]);
            responder(['mensaje' => 'Respuesta enviada al cliente']);
        }
        // Guardar configuración de respuesta automática
        if (isset($entrada['auto_respuesta_texto'])) {
            $activa = !empty($entrada['auto_respuesta_activa']) ? '1' : '0';
            $texto = trim($entrada['auto_respuesta_texto']);
            $pdo->prepare('REPLACE INTO configuracion (clave, valor) VALUES ("auto_respuesta_activa", :v)')->execute(['v' => $activa]);
            $pdo->prepare('REPLACE INTO configuracion (clave, valor) VALUES ("auto_respuesta_texto", :v)')->execute(['v' => $texto]);
            responder(['mensaje' => 'Respuesta automática actualizada']);
        }
    }
}

// USUARIOS Y PERMISOS
if ($modulo === 'usuarios') {
    if ($metodo === 'GET') {
        $stmt = $pdo->query('SELECT id, nombre, email, rol, puede_publicar FROM usuarios');
        responder($stmt->fetchAll());
    }
    if ($metodo === 'POST') {
        if ($_SESSION['admin']['rol'] !== 'superadmin') {
            responder(['error' => 'Solo el Superadmin puede agregar usuarios'], 403);
        }
        $nombre = trim($entrada['nombre'] ?? '');
        $email = trim($entrada['email'] ?? '');
        $pass = trim($entrada['password'] ?? '1234');
        $rol = $entrada['rol'] ?? 'moderador';
        $pub = !empty($entrada['puede_publicar']) ? 1 : 0;

        if ($nombre === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            responder(['error' => 'Nombre y correo válido son obligatorios'], 422);
        }
        $stmt = $pdo->prepare('INSERT INTO usuarios (nombre, email, password, rol, puede_publicar) VALUES (:n, :e, :p, :r, :pub)');
        $stmt->execute(['n' => $nombre, 'e' => $email, 'p' => $pass, 'r' => $rol, 'pub' => $pub]);
        responder(['mensaje' => 'Usuario autorizado agregado'], 201);
    }
    if ($metodo === 'PUT') {
        $id = (int) ($_GET['id'] ?? 0);
        $pub = !empty($entrada['puede_publicar']) ? 1 : 0;
        $stmt = $pdo->prepare('UPDATE usuarios SET puede_publicar = :pub WHERE id = :id');
        $stmt->execute(['pub' => $pub, 'id' => $id]);
        responder(['mensaje' => 'Permisos actualizados']);
    }
}

responder(['error' => 'Operación no válida'], 400);