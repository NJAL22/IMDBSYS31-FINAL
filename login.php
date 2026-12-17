
<?php
session_start();

require_once 'db.php';

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Location: signin.html");
    exit;
}

$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if (empty($email) || empty($password)) {
    echo "<script>
        alert('Please fill in all fields!');
        window.history.back();
    </script>";
    exit;
}

// Find user by email
$stmt = $conn->prepare(
    "SELECT id, name, password
     FROM users
     WHERE email = ?"
);

if (!$stmt) {
    die("Database query failed.");
}

$stmt->bind_param("s", $email);
$stmt->execute();

$result = $stmt->get_result();

if ($row = $result->fetch_assoc()) {

    if (password_verify($password, $row['password'])) {

        // Regenerate session ID
        session_regenerate_id(true);

        // Save user information
        $_SESSION['user_id'] = $row['id'];
        $_SESSION['user_name'] = $row['name'];

        // Redirect to homepage
        header("Location: index.html");
        exit;

    } else {

        echo "<script>
            alert('Invalid password!');
            window.history.back();
        </script>";
    }

} else {

    echo "<script>
        alert('No account found with that email!');
        window.history.back();
    </script>";
}

$stmt->close();
$conn->close();
?>
