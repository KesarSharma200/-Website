<?php
// save_invoice.php

$servername = "localhost";
$username = "root"; // default in XAMPP
$password = ""; // leave blank
$dbname = "invoice_db";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}

// Get data from POST request
$invoiceNo = $_POST['invoiceNo'];
$invoiceDate = $_POST['invoiceDate'];
$billTo = $_POST['billTo'];
$shipTo = $_POST['shipTo'];
$total = $_POST['total'];

// Insert query
$sql = "INSERT INTO invoices (invoice_no, invoice_date, bill_to, ship_to, total_amount)
        VALUES ('$invoiceNo', '$invoiceDate', '$billTo', '$shipTo', '$total')";

if ($conn->query($sql) === TRUE) {
  echo "✅ Invoice saved successfully in MySQL!";
} else {
  echo "Error: " . $sql . "<br>" . $conn->error;
}

$conn->close();
?>
