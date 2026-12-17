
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

// CHECK LOGIN ONLY
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    respond(false, 'Please log in first.');
}

// CHECK REQUEST METHOD
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    respond(false, 'Invalid request method.');
}

$user_id = (int) $_SESSION['user_id'];

// GET FORM DATA
$pet_type = trim($_POST['pet_type'] ?? '');
$name = trim($_POST['name'] ?? '');
$breed = trim($_POST['breed'] ?? '');
$age = trim($_POST['age'] ?? '');
$age_category = trim($_POST['age_category'] ?? '');
$gender = trim($_POST['gender'] ?? '');
$size = trim($_POST['size'] ?? '');
$coat = trim($_POST['coat'] ?? '');
$good_with = trim($_POST['good_with'] ?? '');
$description = trim($_POST['description'] ?? '');

$image_url = '';

// REQUIRED FIELDS
if (
    $pet_type === '' ||
    $name === '' ||
    $breed === '' ||
    $age === '' ||
    $gender === ''
) {
    respond(false, 'Please complete all required fields.');
}

// VALIDATE PET TYPE
if (!in_array($pet_type, ['Dog', 'Cat'], true)) {
    respond(false, 'Invalid pet type.');
}

// VALIDATE GENDER
if (!in_array($gender, ['Male', 'Female'], true)) {
    respond(false, 'Invalid gender.');
}

// VALIDATE FIELD LENGTHS
if (
    strlen($name) > 100 ||
    strlen($breed) > 100 ||
    strlen($age) > 50 ||
    strlen($age_category) > 50 ||
    strlen($size) > 50 ||
    strlen($coat) > 100 ||
    strlen($good_with) > 255
) {
    respond(false, 'One or more fields are too long.');
}

// IMAGE UPLOAD
if (
    isset($_FILES['pet_image']) &&
    $_FILES['pet_image']['error'] !== UPLOAD_ERR_NO_FILE
) {
    $file = $_FILES['pet_image'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        respond(false, 'Image upload failed.');
    }

    if ($file['size'] > 5 * 1024 * 1024) {
        respond(false, 'Image must not exceed 5MB.');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);

    $allowedTypes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp'
    ];

    if (!isset($allowedTypes[$mime])) {
        respond(false, 'Only JPG, PNG, and WEBP images are allowed.');
    }

    if (getimagesize($file['tmp_name']) === false) {
        respond(false, 'Invalid image file.');
    }

    $uploadDirectory = __DIR__ . '/uploads/pets/';

    if (!is_dir($uploadDirectory)) {
        if (!mkdir($uploadDirectory, 0755, true)) {
            respond(false, 'Unable to create upload directory.');
        }
    }

    try {
        $fileName = bin2hex(random_bytes(16)) .
                    '.' . $allowedTypes[$mime];
    } catch (Exception $e) {
        respond(false, 'Unable to generate image filename.');
    }

    $destination = $uploadDirectory . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        respond(false, 'Unable to save uploaded image.');
    }

    $image_url = 'uploads/pets/' . $fileName;
}

// INSERT PET INTO DATABASE
$sql = "INSERT INTO pets (
    user_id,
    pet_type,
    name,
    breed,
    age,
    age_category,
    gender,
    size,
    coat,
    good_with,
    description,
    image_url
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    if ($image_url !== '') {
        @unlink(__DIR__ . '/' . $image_url);
    }

    http_response_code(500);
    respond(false, 'Unable to prepare database query.');
}

$stmt->bind_param(
    "isssssssssss",
    $user_id,
    $pet_type,
    $name,
    $breed,
    $age,
    $age_category,
    $gender,
    $size,
    $coat,
    $good_with,
    $description,
    $image_url
);

if ($stmt->execute()) {
    $pet_id = $stmt->insert_id;
    $stmt->close();

    respond(true, 'Pet added successfully!', [
        'pet_id' => $pet_id,
        'image_url' => $image_url
    ]);
}

$stmt->close();

if ($image_url !== '') {
    @unlink(__DIR__ . '/' . $image_url);
}

http_response_code(500);
respond(false, 'Unable to add pet.');

?>
