
<?php
session_start();
header('Content-Type: application/json');

require_once 'db.php';

function respond($success, $message, $extra = []) {
    echo json_encode(array_merge([
        'success' => $success,
        'message' => $message
    ], $extra));
    exit;
}

// CHECK LOGIN
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    respond(false, 'Please log in first.');
}

// CHECK USER ROLE
$role = $_SESSION['user_role'] ?? '';

$allowed_roles = ['pet_owner', 'shelter', 'admin'];

if (!in_array($role, $allowed_roles, true)) {
    http_response_code(403);
    respond(false, 'Your account does not have permission to delete pets.');
}

// CHECK REQUEST METHOD
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    respond(false, 'Invalid request method.');
}

$user_id = (int) $_SESSION['user_id'];
$pet_id = (int) ($_POST['id'] ?? 0);

if ($pet_id <= 0) {
    respond(false, 'Invalid pet ID.');
}

// =====================================
// GET PET IMAGE BEFORE DELETING
// =====================================

if ($role === 'admin') {
    $check = $conn->prepare(
        "SELECT image_url FROM pets WHERE id = ?"
    );

    if (!$check) {
        http_response_code(500);
        respond(false, 'Unable to prepare database query.');
    }

    $check->bind_param("i", $pet_id);

} else {
    $check = $conn->prepare(
        "SELECT image_url FROM pets WHERE id = ? AND user_id = ?"
    );

    if (!$check) {
        http_response_code(500);
        respond(false, 'Unable to prepare database query.');
    }

    $check->bind_param("ii", $pet_id, $user_id);
}

$check->execute();

$result = $check->get_result();
$pet = $result->fetch_assoc();

$check->close();

if (!$pet) {
    http_response_code(404);
    respond(false, 'Pet not found or you do not have permission to delete this pet.');
}

// =====================================
// DELETE PET FROM DATABASE
// =====================================

if ($role === 'admin') {
    $stmt = $conn->prepare(
        "DELETE FROM pets WHERE id = ?"
    );

    if (!$stmt) {
        http_response_code(500);
        respond(false, 'Unable to prepare delete query.');
    }

    $stmt->bind_param("i", $pet_id);

} else {
    $stmt = $conn->prepare(
        "DELETE FROM pets WHERE id = ? AND user_id = ?"
    );

    if (!$stmt) {
        http_response_code(500);
        respond(false, 'Unable to prepare delete query.');
    }

    $stmt->bind_param("ii", $pet_id, $user_id);
}

if (!$stmt->execute()) {
    $stmt->close();

    http_response_code(500);
    respond(false, 'Unable to delete pet.');
}

$deleted = $stmt->affected_rows;
$stmt->close();

if ($deleted <= 0) {
    http_response_code(404);
    respond(false, 'Pet could not be deleted.');
}

// =====================================
// DELETE UPLOADED IMAGE
// =====================================

$image_url = $pet['image_url'] ?? '';

if (
    $image_url !== '' &&
    strpos($image_url, 'uploads/pets/') === 0
) {
    $imagePath = __DIR__ . '/' . $image_url;

    if (is_file($imagePath)) {
        @unlink($imagePath);
    }
}

respond(true, 'Pet deleted successfully.');

?>
