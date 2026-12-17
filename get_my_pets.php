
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

// Check login
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    respond(false, 'Please log in first.');
}

$user_id = (int) $_SESSION['user_id'];
$role = $_SESSION['user_role'] ?? '';

// Admin can view all pets
if ($role === 'admin') {

    $sql = "SELECT
        id, user_id, pet_type, name, breed, age,
        age_category, gender, size, coat,
        good_with, description, image_url,
        status, created_at
        FROM pets
        ORDER BY created_at DESC";

    $stmt = $conn->prepare($sql);

} else {

    // Other users can only view their own pets
    $sql = "SELECT
        id, user_id, pet_type, name, breed, age,
        age_category, gender, size, coat,
        good_with, description, image_url,
        status, created_at
        FROM pets
        WHERE user_id = ?
        ORDER BY created_at DESC";

    $stmt = $conn->prepare($sql);

    if ($stmt) {
        $stmt->bind_param("i", $user_id);
    }
}

if (!$stmt) {
    http_response_code(500);
    respond(false, 'Unable to prepare database query.');
}

if (!$stmt->execute()) {
    http_response_code(500);
    respond(false, 'Unable to retrieve pets.');
}

$result = $stmt->get_result();
$pets = [];

while ($row = $result->fetch_assoc()) {
    $pets[] = $row;
}

$stmt->close();
$conn->close();

respond(true, 'Pets retrieved successfully.', [
    'pets' => $pets
]);
?>
