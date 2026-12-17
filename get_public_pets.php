
<?php
header('Content-Type: application/json');

require_once 'db.php';

function respond($success, $message, $extra = []) {
    echo json_encode(array_merge([
        'success' => $success,
        'message' => $message
    ], $extra));
    exit;
}

$type = trim($_GET['type'] ?? '');

if (!in_array($type, ['Dog', 'Cat'], true)) {
    http_response_code(400);
    respond(false, 'Invalid pet type.');
}

$sql = "SELECT
    id, pet_type, name, breed, age,
    age_category, gender, size, coat,
    good_with, description, image_url,
    status, created_at
    FROM pets
    WHERE pet_type = ?
    AND status = 'Available'
    ORDER BY created_at DESC";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    respond(false, 'Unable to prepare database query.');
}

$stmt->bind_param("s", $type);
$stmt->execute();

$result = $stmt->get_result();
$pets = [];

while ($row = $result->fetch_assoc()) {
    $pets[] = $row;
}

$stmt->close();

respond(true, 'Public pets retrieved successfully.', [
    'pets' => $pets
]);
?>
