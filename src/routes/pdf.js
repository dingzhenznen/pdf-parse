const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const uploadMiddleware = require('../middleware/upload');
const { addIconToPdf } = require('../pdf-add-icon');

/**
 * POST /process
 * Process PDF with icon, optional first page replacement, and text replacements
 *
 * Request body (application/json):
 * - inputPdfUrl: PDF file URL (required)
 * - config: Configuration options (optional)
 */
router.post('/process', async (req, res) => {
    const tempFiles = [];

    try {
        // ========== 1. Validate required URL ==========
        const { inputPdfUrl } = req.body;

        if (!inputPdfUrl) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameter: inputPdfUrl',
                code: 'MISSING_PARAMETER'
            });
        }

        // Download PDF from URL
        const https = require('https');
        const http = require('http');
        const url = require('url');

        const parsedUrl = url.parse(inputPdfUrl);
        const protocol = parsedUrl.protocol === 'https:' ? https : http;

        const inputPdfPath = path.join('uploads', `input-${Date.now()}.pdf`);
        tempFiles.push(inputPdfPath);

        console.log(`[API] Downloading PDF from: ${inputPdfUrl}`);

        await new Promise((resolve, reject) => {
            const file = fs.createWriteStream(inputPdfPath);
            protocol.get(inputPdfUrl, (response) => {
                if (response.statusCode !== 200) {
                    reject(new Error(`Failed to download PDF: HTTP ${response.statusCode}`));
                    return;
                }
                response.pipe(file);
                file.on('finish', () => {
                    file.close();
                    console.log(`[API] PDF downloaded: ${inputPdfPath}`);
                    resolve();
                });
            }).on('error', (err) => {
                fs.unlink(inputPdfPath, () => {});
                reject(err);
            });
        });

        // Use default icon path
        const iconPath = path.join(__dirname, '../assets/icon.png');
        if (!fs.existsSync(iconPath)) {
            throw new Error(`Default icon not found: ${iconPath}`);
        }

        // Use default first page image (optional)
        const firstPageImagePath = path.join(__dirname, '../assets/first-page.png');
        const useFirstPageReplacement = fs.existsSync(firstPageImagePath);

        if (useFirstPageReplacement) {
            console.log(`[API] Using default first page image: ${firstPageImagePath}`);
        } else {
            console.log(`[API] First page image not found, skipping first page replacement`);
        }

        // ========== 2. Use default configuration ==========
        const options = {
            iconWidth: 10,
            iconHeight: 10,
            margin: 10,
            firstPageImagePath: useFirstPageReplacement ? firstPageImagePath : null,
            replaceFirstLineFromPage2: {
                enabled: true,
                text: 'Hello World',
                coverHeight: 30,
                coverMargin: 10,
                coverTopMargin: 10,
                textX: 50,
                textY: null,
                fontSize: 12,
                fontPath: null
            },
            findAndReplace: {
                enabled: true,
                replacements: [
                    {
                        pageNumber: 4,
                        replaceWholeLine:false,
                        findContent: '情绪状态分布',
                        replaceContent: '情绪状态分布',
                        fontSize: 12,
                        fontPath: path.join(__dirname, '../assets/Arial Unicode.ttf')
                    }
                ]
            }
        };

        // ========== 3. Generate output filename ==========
        const outputFilename = `processed-${Date.now()}.pdf`;
        const outputPath = path.join('uploads', outputFilename);
        tempFiles.push(outputPath);

        console.log(`[API] Processing PDF: ${inputPdfPath}`);
        console.log(`[API] Using default icon: ${iconPath}`);
        console.log(`[API] First page replacement: ${useFirstPageReplacement ? 'enabled' : 'disabled'}`);
        console.log(`[API] Options:`, JSON.stringify(options, null, 2));

        // ========== 4. Call PDF processing function ==========
        await addIconToPdf(inputPdfPath, iconPath, outputPath, options);

        console.log(`[API] Processing complete: ${outputPath}`);

        // ========== 5. Send response ==========
        res.download(outputPath, outputFilename, (downloadError) => {
            // Cleanup after download completes or fails
            cleanupFiles(tempFiles);

            if (downloadError) {
                console.error('[API] Download error:', downloadError.message);
            } else {
                console.log('[API] File sent successfully, cleanup complete');
            }
        });

    } catch (error) {
        // Cleanup on error
        cleanupFiles(tempFiles);

        console.error('[API] Processing error:', error.message);
        console.error(error.stack);

        // Determine error type and status code
        let statusCode = 500;
        let errorMessage = 'PDF processing failed';
        let errorCode = 'PROCESSING_ERROR';

        // Check for specific error patterns
        if (error.message.includes('找不到') || error.message.includes('not found')) {
            statusCode = 400;
            errorCode = 'FILE_NOT_FOUND';
        } else if (error.message.includes('验证') || error.message.includes('validation')) {
            statusCode = 400;
            errorCode = 'VALIDATION_ERROR';
        }

        res.status(statusCode).json({
            success: false,
            error: errorMessage,
            code: errorCode,
            details: error.message
        });
    }
});

/**
 * Cleanup temporary files
 * @param {Array<string>} filePaths - Array of file paths to delete
 */
function cleanupFiles(filePaths) {
    filePaths.forEach(filePath => {
        if (filePath && fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
                console.log(`[Cleanup] Deleted: ${filePath}`);
            } catch (err) {
                console.warn(`[Cleanup] Failed to delete ${filePath}:`, err.message);
            }
        }
    });
}

module.exports = router;
