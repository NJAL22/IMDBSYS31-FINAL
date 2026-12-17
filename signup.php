
<?php

require_once 'db.php';

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Location: signin.html");
    exit;
}

// Get registration information
$name = trim($_POST['name'] ?? '');
$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

// Validate required fields
if (
    empty($name) ||
    empty($email) ||
    empty($password)
) {
    echo "<script>
        alert('Please complete all fields.');
        window.history.back();
    </script>";
    exit;
}

// Validate email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo "<script>
        alert('Please enter a valid email address.');
        window.history.back();
    </script>";
    exit;
}

// Validate password
if (strlen($password) < 8) {
    echo "<script>
        alert('Password must be at least 8 characters.');
        window.history.back();
    </script>";
    exit;
}

// Check if email already exists
$check = $conn->prepare(
    "SELECT id FROM users WHERE email = ?"
);

if (!$check) {
    die("Database query failed.");
}

$check->bind_param("s", $email);
$check->execute();

$result = $check->get_result();

if ($result->num_rows > 0) {

    $check->close();

    echo "<script>
        alert('Email is already registered.');
        window.history.back();
    </script>";

    exit;
}

$check->close();

// Hash password
$hashed_password = password_hash(
    $password,
    PASSWORD_DEFAULT
);

// Insert new account without role selection
$stmt = $conn->prepare(
    "INSERT INTO users (name, email, password)
     VALUES (?, ?, ?)"
);

if (!$stmt) {
    die("Unable to prepare registration.");
}

$stmt->bind_param(
    "sss",
    $name,
    $email,
    $hashed_password
);

if ($stmt->execute()) {

    echo "<script>
        alert('Account created successfully! You can now log in.');
        window.location.href = 'signin.html';
    </script>";

} else {

    echo "<script>
        alert('Unable to create account. Please try again.');
        window.history.back();
    </script>";

}

$stmt->close();
$conn->close();

?>
