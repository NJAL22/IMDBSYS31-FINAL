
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
    respond(false, 'Your account does not have permission to update pets.');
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

// GET EXISTING PET
if ($role === 'admin') {
    $check = $conn->prepare(
        "SELECT image_url FROM pets WHERE id = ?"
    );

    $check->bind_param("i", $pet_id);

} else {
    $check = $conn->prepare(
        "SELECT image_url FROM pets WHERE id = ? AND user_id = ?"
    );

    $check->bind_param("ii", $pet_id, $user_id);
}

$check->execute();

$result = $check->get_result();
$existingPet = $result->fetch_assoc();

$check->close();

if (!$existingPet) {
    http_response_code(404);
    respond(false, 'Pet not found or you do not have permission to update this pet.');
}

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
$status = trim($_POST['status'] ?? 'Available');

// KEEP EXISTING IMAGE
$image_url = $existingPet['image_url'] ?? '';

// VALIDATE REQUIRED FIELDS
if (
    $pet_type === '' ||
    $name === '' ||
    $breed === '' ||
    $age === '' ||
    $gender === ''
) {
    respond(false, 'Please complete all required fields.');
}

if (!in_array($pet_type, ['Dog', 'Cat'], true)) {
    respond(false, 'Invalid pet type.');
}

if (!in_array($gender, ['Male', 'Female'], true)) {
    respond(false, 'Invalid gender.');
}

if (!in_array($status, ['Available', 'Adopted', 'Unavailable'], true)) {
    respond(false, 'Invalid pet status.');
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

// =====================================
// IMAGE UPLOAD
// =====================================

$newImagePath = '';

if (
    isset($_FILES['pet_image']) &&
    $_FILES['pet_image']['error'] !== UPLOAD_ERR_NO_FILE
) {
    $file = $_FILES['pet_image'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        respond(false, 'Image upload failed.');
    }

    // MAXIMUM 5MB
    if ($file['size'] > 5 * 1024 * 1024) {
        respond(false, 'Image must not exceed 5MB.');
    }

    // CHECK IMAGE MIME TYPE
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

    // CREATE UPLOAD DIRECTORY
    $uploadDirectory = __DIR__ . '/uploads/pets/';

    if (!is_dir($uploadDirectory)) {
        if (!mkdir($uploadDirectory, 0755, true)) {
            respond(false, 'Unable to create upload directory.');
        }
    }

    // GENERATE UNIQUE FILE NAME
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

    $newImagePath = 'uploads/pets/' . $fileName;
    $image_url = $newImagePath;
}

// =====================================
// UPDATE PET DATABASE
// =====================================

if ($role === 'admin') {
    $sql = "UPDATE pets SET
        pet_type = ?,
        name = ?,
        breed = ?,
        age = ?,
        age_category = ?,
        gender = ?,
        size = ?,
        coat = ?,
        good_with = ?,
        description = ?,
        image_url = ?,
        status = ?
        WHERE id = ?";

    $stmt = $conn->prepare($sql);

} else {
    $sql = "UPDATE pets SET
        pet_type = ?,
        name = ?,
        breed = ?,
        age = ?,
        age_category = ?,
        gender = ?,
        size = ?,
        coat = ?,
        good_with = ?,
        description = ?,
        image_url = ?,
        status = ?
        WHERE id = ? AND user_id = ?";

    $stmt = $conn->prepare($sql);
}

if (!$stmt) {
    if ($newImagePath !== '') {
        @unlink(__DIR__ . '/' . $newImagePath);
    }

    http_response_code(500);
    respond(false, 'Unable to prepare database query.');
}

if ($role === 'admin') {
    $stmt->bind_param(
        "ssssssssssssi",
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
        $image_url,
        $status,
        $pet_id
    );

} else {
    $stmt->bind_param(
        "ssssssssssssii",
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
        $image_url,
        $status,
        $pet_id,
        $user_id
    );
}

if ($stmt->execute()) {
    $stmt->close();

    // DELETE OLD IMAGE ONLY AFTER SUCCESSFUL UPDATE
    $oldImage = $existingPet['image_url'] ?? '';

    if (
        $newImagePath !== '' &&
        $oldImage !== '' &&
        strpos($oldImage, 'uploads/pets/') === 0
    ) {
        $oldImageFile = __DIR__ . '/' . $oldImage;

        if (is_file($oldImageFile)) {
            @unlink($oldImageFile);
        }
    }

    respond(true, 'Pet updated successfully.', [
        'pet_id' => $pet_id,
        'image_url' => $image_url
    ]);
}

$stmt->close();

if ($newImagePath !== '') {
    @unlink(__DIR__ . '/' . $newImagePath);
}

http_response_code(500);
respond(false, 'Unable to update pet.');

?>
