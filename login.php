<?php
include 'config.php';

$email = $_POST['email'];
$password = $_POST['password'];

$stmt = $conn->prepare("SELECT * FROM users WHERE email = ? AND password = ?");
$stmt->bind_param("ss", $email, $password);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 1) {
    session_start();
    $_SESSION['user'] = $email;
    header("Location: invoice.html");
    exit();
} else {
    echo "<script>alert('Invalid Email or Password!'); window.location='login.html';</script>";
}

$stmt->close();
$conn->close();
?>
