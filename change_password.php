
<?php
session_start();

header("Content-Type: application/json");

require_once "db.php";

function respond($success, $message, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode([
        "success" => $success,
        "message" => $message
    ]);
    exit;
}

if (!isset($_SESSION["user_id"])) {
    respond(false, "Please log in first.", 401);
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(false, "Invalid request method.", 405);
}

$user_id = (int) $_SESSION["user_id"];

$current_password = $_POST["current_password"] ?? "";
$new_password = $_POST["new_password"] ?? "";
$confirm_password = $_POST["confirm_password"] ?? "";

if ($current_password === "" || $new_password === "" || $confirm_password === "") {
    respond(false, "Please complete all password fields.", 400);
}

if (strlen($new_password) < 8) {
    respond(false, "New password must be at least 8 characters.", 400);
}

if ($new_password !== $confirm_password) {
    respond(false, "New password and confirmation do not match.", 400);
}

if ($current_password === $new_password) {
    respond(false, "Your new password must be different from your current password.", 400);
}

$stmt = $conn->prepare(
    "SELECT password FROM users WHERE id = ? LIMIT 1"
);

if (!$stmt) {
    respond(false, "Unable to check account password.", 500);
}

$stmt->bind_param("i", $user_id);
$stmt->execute();

$result = $stmt->get_result();
$user = $result->fetch_assoc();
$stmt->close();

if (!$user) {
    respond(false, "User account not found.", 404);
}

if (!password_verify($current_password, $user["password"])) {
    respond(false, "Your current password is incorrect.", 400);
}

$new_password_hash = password_hash(
    $new_password,
    PASSWORD_DEFAULT
);

$update = $conn->prepare(
    "UPDATE users SET password = ? WHERE id = ?"
);

if (!$update) {
    respond(false, "Unable to prepare password update.", 500);
}

$update->bind_param("si", $new_password_hash, $user_id);

if (!$update->execute()) {
    $update->close();
    respond(false, "Unable to update password. Please try again.", 500);
}

$update->close();
$conn->close();

respond(true, "Password changed successfully.");
?>
