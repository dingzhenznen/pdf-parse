const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const pdfRouter = require('./routes/pdf');

// Initialize Express app
const app = express();

// Get configuration from environment variables
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// ========== Middleware Configuration ==========

// CORS middleware (first, to handle preflight requests)
app.use(cors({
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));

// Static files serving - 静态资源目录
app.use('/static', express.static(path.join(__dirname, '../public')));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    const start = Date.now();
    const timestamp = new Date().toISOString();

    // Log request
    console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${req.ip}`);

    // Log response after it's finished
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[${timestamp}] ${req.method} ${req.path} - Status: ${res.statusCode} - Duration: ${duration}ms`);
    });

    next();
});

// ========== Routes ==========

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'PDF API Server',
        version: '1.0.0',
        endpoints: {
            health: 'GET /',
            process: 'POST /api/pdf/process',
            merge: 'POST /api/pdf/merge'
        }
    });
});

// Mount PDF processing router
app.use('/api/pdf', pdfRouter);

// ========== Error Handling ==========

// Handle 404 - Not Found
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        code: 'NOT_FOUND',
        path: req.path
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('[Error Handler]', err.stack);

    // Handle Multer errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            success: false,
            error: 'File too large (max 50MB)',
            code: 'FILE_TOO_LARGE'
        });
    }

    if (err.message && err.message.includes('Invalid file type')) {
        return res.status(400).json({
            success: false,
            error: err.message,
            code: 'INVALID_FILE_TYPE'
        });
    }

    // Generic error response
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
    });
});

// ========== Server Startup ==========

const server = app.listen(PORT, () => {
    console.log('========================================');
    console.log('  PDF API Server');
    console.log('========================================');
    console.log(`Server running on port ${PORT}`);
    console.log(`CORS enabled for: ${CORS_ORIGIN}`);
    console.log(`Static files: ${path.join(__dirname, '../public')}`);
    console.log(`\nEndpoints:`);
    console.log(`  GET  /              - Health check`);
    console.log(`  GET  /static/*      - Static files`);
    console.log(`  POST /api/pdf/process - Process PDF`);
    console.log(`  POST /api/pdf/merge   - Merge PDFs/Insert Images`);
    console.log(`\nPress Ctrl+C to stop`);
    console.log('========================================\n');
});

// ========== Graceful Shutdown ==========

function gracefulShutdown(signal) {
    console.log(`\n[${signal}] Shutting down gracefully...`);

    // Close server
    server.close(() => {
        console.log('[Shutdown] HTTP server closed');

        // Cleanup uploads directory
        try {
            const uploadsDir = 'uploads/';
            if (fs.existsSync(uploadsDir)) {
                const files = fs.readdirSync(uploadsDir);
                files.forEach(file => {
                    const filePath = path.join(uploadsDir, file);
                    try {
                        fs.unlinkSync(filePath);
                        console.log(`[Shutdown] Deleted: ${filePath}`);
                    } catch (err) {
                        console.warn(`[Shutdown] Failed to delete ${filePath}:`, err.message);
                    }
                });
                console.log('[Shutdown] Uploads directory cleaned');
            }
        } catch (err) {
            console.error('[Shutdown] Cleanup error:', err.message);
        }

        console.log('[Shutdown] Server stopped');
        process.exit(0);
    });

    // Force exit after 10 seconds if graceful shutdown fails
    setTimeout(() => {
        console.error('[Shutdown] Forcing exit after timeout');
        process.exit(1);
    }, 10000);
}

// Listen for termination signals
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions - Log but don't shutdown
process.on('uncaughtException', (err) => {
    console.error('❌ [Uncaught Exception]', err);
    console.error('📋 [Stack Trace]', err.stack);
    // Don't shutdown, just log and continue
});

// Handle unhandled promise rejections - Log but don't shutdown
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ [Unhandled Rejection] at:', promise, 'reason:', reason);
    // Don't shutdown, just log and continue
});

// Export app for testing
module.exports = app;
