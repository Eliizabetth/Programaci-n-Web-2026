<?php
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    $stmt = $pdo->query('SELECT * FROM reservaciones ORDER BY fecha DESC, hora DESC');
    responder($stmt->fetchAll());
}

if ($metodo === 'POST') {
    $entrada = json_decode(file_get_contents('php://input'), true) ?? [];
    $nombre = trim($entrada['nombre'] ?? '');
    $telefono = trim($entrada['telefono'] ?? '');
    $fecha = trim($entrada['fecha'] ?? '');
    $hora = trim($entrada['hora'] ?? '');
    $personas = (int) ($entrada['personas'] ?? 0);
    $zona = trim($entrada['zona'] ?? 'Salón principal');

    if (strlen($nombre) < 3 || strlen($telefono) < 7 || $fecha === '' || $hora === '' || $personas < 1) {
        responder(['error' => 'Completa todos los campos correctamente (mínimo 1 persona)'], 422);
    }

    $stmt = $pdo->prepare('CALL sp_crear_reservacion(:nombre, :telefono, :fecha, :hora, :personas, :zona, @reserva_id)');
    $stmt->execute([
        'nombre' => $nombre,
        'telefono' => $telefono,
        'fecha' => $fecha,
        'hora' => $hora,
        'personas' => $personas,
        'zona' => $zona,
    ]);
    $idGenerado = (int) $pdo->query('SELECT @reserva_id AS id')->fetchColumn();

    responder([
        'id' => $idGenerado,
        'mensaje' => "¡Mesa reservada para $personas personas el $fecha a las $hora!"
    ], 201);
}

responder(['error' => 'Método no permitido'], 405);