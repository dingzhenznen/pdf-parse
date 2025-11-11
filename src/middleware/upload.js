const multer = require('multer');
const path = require('path');

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        // Use timestamp + original name to avoid conflicts
        const uniqueSuffix = Date.now();
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

// File filter function
const fileFilter = function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();

    // Validate file types based on field name
    if (file.fieldname === 'inputPdf') {
        // Only accept PDF files
        if (ext === '.pdf') {
            cb(null, true);
        } else {
            cb(new Error(`Invalid file type for ${file.fieldname}: must be .pdf`), false);
        }
    } else if (file.fieldname === 'icon' || file.fieldname === 'firstPageImage') {
        // Accept PNG, JPG, JPEG files
        if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
            cb(null, true);
        } else {
            cb(new Error(`Invalid file type for ${file.fieldname}: must be .png, .jpg, or .jpeg`), false);
        }
    } else {
        cb(new Error(`Unknown field: ${file.fieldname}`), false);
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024  // 50MB in bytes
    }
});

// Export configured multer instance with multiple file fields
module.exports = upload.fields([
    { name: 'inputPdf', maxCount: 1 },      // Required
    { name: 'icon', maxCount: 1 },          // Required
    { name: 'firstPageImage', maxCount: 1 } // Optional
]);
