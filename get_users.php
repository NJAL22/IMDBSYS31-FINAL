
<?php
session_start();

header("Content-Type: application/json");

require_once "db.php";

// Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);

    echo json_encode([
        "success" => false,
        "message" => "User is not logged in."
    ]);

    exit;
}

// Get logged-in user's ID
$user_id = (int) $_SESSION['user_id'];

// Retrieve user information including role
$stmt = $conn->prepare(
    "SELECT name, email, role FROM users WHERE id = ?"
);

if (!$stmt) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to prepare database query."
    ]);

    exit;
}

$stmt->bind_param("i", $user_id);
$stmt->execute();

$result = $stmt->get_result();
$user = $result->fetch_assoc();

if ($user) {
    echo json_encode([
        "success" => true,
        "name" => $user['name'],
        "email" => $user['email'],
        "role" => $user['role']
    ]);
} else {
    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "User not found."
    ]);
}

$stmt->close();
$conn->close();
?>
