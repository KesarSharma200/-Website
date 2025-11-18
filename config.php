<?php
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "invoice_system";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Database connection failed: " . $conn->connect_error);
}
?>
