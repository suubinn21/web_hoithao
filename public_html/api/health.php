<?php
/**
 * ITFTMS 2026 - Kiểm tra tình trạng PHP & MySQL trên Hosting
 * Chỉ trả về trạng thái kết nối, KHÔNG lộ thông tin nhạy cảm.
 */
require_once __DIR__ . '/bootstrap.php';

requireMethod('GET');
$pdo = getDb();
$user = currentSessionUser($pdo);
$isAdmin = $user && isOrganizerOrAdminRole($user['role']);

if (!$isAdmin) {
    try {
        $stmt = $pdo->query('SELECT 1');
        if ($stmt) {
            $stmt->closeCursor();
        }
        jsonResponse([
            'ok' => true,
            'status' => 'healthy',
        ]);
    } catch (\Throwable $e) {
        jsonResponse([
            'ok' => false,
            'status' => 'error',
        ], 500);
    } catch (Exception $e) {
        jsonResponse([
            'ok' => false,
            'status' => 'error',
        ], 500);
    }
}

$phpOk = version_compare(PHP_VERSION, '7.4.0', '>=');
$pdoAvailable = extension_loaded('pdo_mysql');
$tables = [];
$requiredTables = ['users', 'tournaments', 'auth_audit_logs', 'login_attempts'];
$hasUsers = false;
$tournamentsCount = 0;

try {
    $tblStmt = $pdo->prepare(
        'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
    );
    $tblStmt->execute();
    $existingTables = array_flip($tblStmt->fetchAll(PDO::FETCH_COLUMN));
    $tblStmt->closeCursor();

    foreach ($requiredTables as $tbl) {
        $tables[$tbl] = isset($existingTables[$tbl]);
    }

    if (!empty($tables['users'])) {
        $cntStmt = $pdo->query('SELECT COUNT(*) FROM users');
        $cnt = (int)$cntStmt->fetchColumn();
        $cntStmt->closeCursor();
        $hasUsers = $cnt > 0;
    }
    if (!empty($tables['tournaments'])) {
        $tourStmt = $pdo->query('SELECT COUNT(*) FROM tournaments');
        $tournamentsCount = (int)$tourStmt->fetchColumn();
        $tourStmt->closeCursor();
    }
} catch (\Throwable $e) {
    jsonResponse([
        'ok' => false,
        'code' => 'HEALTH_QUERY_FAILED',
        'error' => 'Lỗi truy vấn kiểm tra CSDL.',
    ], 500);
} catch (Exception $e) {
    jsonResponse([
        'ok' => false,
        'code' => 'HEALTH_QUERY_FAILED',
        'error' => 'Lỗi truy vấn kiểm tra CSDL.',
    ], 500);
}

jsonResponse([
    'ok' => true,
    'status' => 'healthy',
    'phpSupported' => $phpOk,
    'pdoMysql' => $pdoAvailable,
    'tables' => $tables,
    'hasAnyUsers' => $hasUsers,
    'tournamentsCount' => $tournamentsCount,
]);
