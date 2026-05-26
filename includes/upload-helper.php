<?php
// Multi-purpose safe file uploader helper
// Sanitizes file extensions, checks MIME signatures, enforces 2MB limits and renames files to completely block injection of PHP scripts.

require_once __DIR__ . '/helpers.php';

/**
 * Handle multipart form file upload safely
 * 
 * @param array $fileObj $_FILES['file_input'] array object
 * @param string $category Folder category under uploads e.g. 'chat', 'payment', 'welcome', 'banners'
 * @return array ['success' => bool, 'message' => string, 'file_url' => string|null]
 */
function uploadFileSafely($fileObj, $category = 'chat') {
    if (!isset($fileObj) || $fileObj['error'] !== UPLOAD_ERR_OK) {
        return ['success' => false, 'message' => 'Tidak ada file yang diunggah atau terdapat gangguan pengunggahan.', 'file_url' => null];
    }
    
    // Define base root uploads directories
    $baseDir = __DIR__ . '/../uploads';
    $targetDir = "$baseDir/$category";
    
    // Lazy create target folder path
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0755, true);
    }
    
    // 1. Enforce size bounds (Max size: 2MB)
    $maxSize = 2 * 1024 * 1024; // 2 MB
    if ($fileObj['size'] > $maxSize) {
        return ['success' => false, 'message' => 'Ukuran file terlalu besar. Maksimal diperbolehkan adalah 2MB.', 'file_url' => null];
    }
    
    // 2. Validate strict list of permitted extensions
    $filename = $fileObj['name'];
    $extension = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
    
    if (!in_array($extension, $allowedExtensions)) {
        return ['success' => false, 'message' => 'Tipe file tidak diperbolehkan. Hanya diperbolehkan JPG, JPEG, PNG, WEBP, dan PDF.', 'file_url' => null];
    }
    
    // 3. Dual verification: Verify corresponding MIME type signature
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $fileObj['tmp_name']);
    finfo_close($finfo);
    
    $allowedMimes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf'
    ];
    
    if (!in_array($mimeType, $allowedMimes)) {
        return ['success' => false, 'message' => 'Validasi tanda tangan berkas ditolak (MIME type mismatch).', 'file_url' => null];
    }
    
    // 4. Rename uniquely to prevent index traversal and executable execution
    $newFilename = 'NX_' . bin2hex(random_bytes(10)) . '.' . $extension;
    $destination = "$targetDir/$newFilename";
    
    if (move_uploaded_file($fileObj['tmp_name'], $destination)) {
        // Construct public URL representation relative to root
        $publicUrl = "/uploads/$category/$newFilename";
        writeLog('uploads.log', "Successfully uploaded asset: {$filename} -> {$publicUrl}");
        return ['success' => true, 'message' => 'Berkas berhasil diunggah.', 'file_url' => $publicUrl];
    } else {
        writeLog('uploads_error.log', "Failed writing upload file to destination: {$destination}");
        return ['success' => false, 'message' => 'Gagal menulis berkas ke direktori server.', 'file_url' => null];
    }
}
