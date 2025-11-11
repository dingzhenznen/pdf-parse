# Design: Express API Server for PDF Processing

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Client                               │
│              (Browser / curl / Postman)                      │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        │ HTTP POST /api/pdf/process
                        │ multipart/form-data
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                    Express Server                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Middleware Stack                                       │ │
│  │  - CORS                                                 │ │
│  │  - JSON Parser                                          │ │
│  │  - URL Encoded Parser                                   │ │
│  │  - Multer (File Upload)                                 │ │
│  └────────────────────────────────────────────────────────┘ │
│                        │                                      │
│  ┌────────────────────▼────────────────────────────────────┐│
│  │  Router: /api/pdf                                       ││
│  │  ┌──────────────────────────────────────────────────┐  ││
│  │  │  POST /process                                    │  ││
│  │  │  - Validate request                               │  ││
│  │  │  - Extract files & config                         │  ││
│  │  │  - Call pdf-add-icon.addIconToPdf()              │  ││
│  │  │  - Return PDF file                                │  ││
│  │  │  - Cleanup temp files                             │  ││
│  │  └──────────────────────────────────────────────────┘  ││
│  └─────────────────────────────────────────────────────────┘│
└───────────────────────┬─────────────────────────────────────┘
                        │
                        │ Function Call
                        │
┌───────────────────────▼─────────────────────────────────────┐
│              pdf-add-icon.js Module                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  addIconToPdf(inputPath, iconPath, outputPath, opts)   │ │
│  │  - Load PDF and images                                 │ │
│  │  - Apply icon to all pages                             │ │
│  │  - Replace first page (optional)                       │ │
│  │  - Replace text lines (optional)                       │ │
│  │  - Find and replace text (optional)                    │ │
│  │  - Save modified PDF                                   │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                        │
                        │ Return processed PDF
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                  uploads/ Directory                          │
│  - Temporary uploaded files (deleted after processing)      │
│  - Generated output PDF (deleted after sending)             │
└─────────────────────────────────────────────────────────────┘
```

## Component Design

### 1. server.js (Main Server)
**责任 (Responsibilities)**:
- Initialize Express app
- Configure global middleware (CORS, body parsers)
- Mount API routers
- Start HTTP server on configured port
- Handle graceful shutdown

**关键配置 (Key Configuration)**:
```javascript
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
```

**中间件顺序 (Middleware Order)**:
1. CORS (first, for preflight)
2. express.json()
3. express.urlencoded()
4. API routes (last)

### 2. middleware/upload.js (File Upload Middleware)
**责任 (Responsibilities)**:
- Configure Multer for multipart/form-data handling
- Set temporary storage directory
- Validate file types and sizes
- Generate unique filenames to avoid conflicts

**文件字段 (File Fields)**:
```javascript
multer.fields([
  { name: 'inputPdf', maxCount: 1 },      // Required
  { name: 'icon', maxCount: 1 },          // Required
  { name: 'firstPageImage', maxCount: 1 } // Optional
])
```

**文件验证 (File Validation)**:
- `inputPdf`: Must be `.pdf`
- `icon`: Must be `.png`, `.jpg`, or `.jpeg`
- `firstPageImage`: Must be `.png`, `.jpg`, or `.jpeg`
- Max size: 50MB per file

**文件命名策略 (Filename Strategy)**:
```
{timestamp}-{originalname}
Example: 1638345600000-sample.pdf
```

### 3. routes/pdf.js (PDF API Router)
**责任 (Responsibilities)**:
- Define POST /process endpoint
- Validate request data
- Call pdf-add-icon.addIconToPdf()
- Stream response PDF to client
- Clean up temporary files

**请求处理流程 (Request Flow)**:
```
1. Multer extracts files to req.files
2. Validate required files exist
3. Parse config JSON from req.body.config
4. Validate config parameters
5. Generate output filename
6. Call addIconToPdf(input, icon, output, options)
7. Stream output PDF to client
8. Delete all temporary files
```

**响应格式 (Response Format)**:
- **Success (200)**: PDF file stream with headers
  ```
  Content-Type: application/pdf
  Content-Disposition: attachment; filename="processed-{timestamp}.pdf"
  ```

- **Error (4xx/5xx)**: JSON error object
  ```json
  {
    "success": false,
    "error": "Error message",
    "code": "ERROR_CODE"
  }
  ```

### 4. Error Handling Strategy

**错误类型 (Error Types)**:
1. **Validation Errors (400)**:
   - Missing required files
   - Invalid file types
   - Invalid JSON config
   - Parameter out of range

2. **File Upload Errors (413)**:
   - File size exceeded

3. **Processing Errors (500)**:
   - PDF processing failed
   - File system errors

**错误处理流程 (Error Handling Flow)**:
```javascript
try {
  // Validation
  if (!req.files.inputPdf) throw ValidationError('Missing inputPdf');

  // Processing
  await addIconToPdf(...);

  // Response
  res.download(outputPath);

} catch (error) {
  if (error instanceof ValidationError) {
    res.status(400).json({ success: false, error: error.message });
  } else {
    console.error(error);
    res.status(500).json({ success: false, error: 'Processing failed' });
  }
} finally {
  // Cleanup (always runs)
  cleanupFiles([...tempFiles]);
}
```

## File Cleanup Strategy

**清理时机 (Cleanup Timing)**:
- After successful PDF response is sent
- After error response is sent
- On server shutdown (cleanup all uploads/)

**清理方法 (Cleanup Method)**:
```javascript
function cleanupFiles(filePaths) {
  filePaths.forEach(path => {
    fs.unlink(path, (err) => {
      if (err) console.warn('Cleanup failed:', path, err.message);
    });
  });
}
```

**优雅关闭 (Graceful Shutdown)**:
```javascript
process.on('SIGINT', async () => {
  console.log('Shutting down...');

  // Close server
  server.close();

  // Cleanup uploads directory
  const files = fs.readdirSync('uploads/');
  files.forEach(file => fs.unlinkSync(`uploads/${file}`));

  process.exit(0);
});
```

## Configuration Parameter Mapping

**API 请求 → addIconToPdf 参数 (API Request → Function Args)**:

| API Request Body (config JSON) | addIconToPdf options | Default |
|--------------------------------|---------------------|---------|
| `iconWidth` | `options.iconWidth` | 10 |
| `iconHeight` | `options.iconHeight` | 10 |
| `margin` | `options.margin` | 10 |
| `firstPageImage` (file) | `options.firstPageImagePath` | null |
| `replaceFirstLineFromPage2` | `options.replaceFirstLineFromPage2` | null |
| `findAndReplace` | `options.findAndReplace` | null |

**配置示例 (Config Example)**:
```json
{
  "iconWidth": 15,
  "iconHeight": 15,
  "margin": 5,
  "findAndReplace": {
    "enabled": true,
    "replacements": [
      {
        "pageNumber": 4,
        "findContent": "Old Text",
        "replaceContent": "New Text",
        "fontSize": 12,
        "fontPath": "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
      }
    ]
  }
}
```

## Security Considerations

**文件上传安全 (Upload Security)**:
1. **File Type Validation**: Whitelist approach (only .pdf, .png, .jpg)
2. **File Size Limit**: 50MB max to prevent DoS
3. **Filename Sanitization**: Use timestamp + original name, no user-controlled paths
4. **Temporary Storage**: Files stored in isolated uploads/ directory
5. **Immediate Cleanup**: Delete files after processing

**路径遍历防护 (Path Traversal Protection)**:
- Never use user-provided filenames directly in file paths
- Multer handles file storage with safe paths
- Use path.basename() if constructing paths from user input

**CORS 配置 (CORS Config)**:
- Default: Allow all origins (development)
- Production: Set `CORS_ORIGIN` env var to restrict origins

## Performance Considerations

**并发处理 (Concurrency)**:
- First version: No request queue, handles concurrent requests naturally
- Potential issue: High memory usage with many simultaneous large PDFs
- Future: Add queue system (Bull/Bee-Queue) for better resource management

**内存管理 (Memory Management)**:
- Multer streams files to disk (no memory buffering)
- pdf-lib loads entire PDF into memory (limitation)
- Cleanup temp files immediately after response

**可扩展性 (Scalability)**:
- Stateless design allows horizontal scaling
- Shared uploads/ directory would need network storage (NFS/S3)
- Consider adding Redis for distributed locking if needed

## Testing Strategy

**单元测试 (Unit Tests)** - Not in this iteration:
- File validation logic
- Config parsing and validation
- Cleanup function

**集成测试 (Integration Tests)** - Manual:
1. Success case: Upload PDF + icon → receive processed PDF
2. Error cases: Missing files, invalid types, oversized files
3. Optional features: First page replacement, text replacement
4. Concurrent requests: Multiple simultaneous uploads

**测试工具 (Testing Tools)**:
- curl for command-line testing
- Postman for interactive testing
- Manual verification of PDF output

## Future Enhancements (Out of Scope)

1. **Authentication**: JWT tokens, API keys
2. **Rate Limiting**: Prevent abuse
3. **Job Queue**: Bull/Redis for async processing
4. **File Storage**: S3/MinIO for persistent storage
5. **API Documentation**: Swagger/OpenAPI spec
6. **Webhooks**: Notify client when processing complete
7. **Batch Processing**: Multiple PDFs in one request
8. **Progress Tracking**: WebSocket for real-time progress
9. **Docker**: Containerization for deployment
10. **Health Checks**: Liveness/readiness probes for k8s

## Trade-offs and Decisions

**决策记录 (Decision Log)**:

| Decision | Rationale | Trade-off |
|----------|-----------|-----------|
| Use Multer for uploads | Well-maintained, integrates with Express | Vendor lock-in to Express ecosystem |
| Store files in uploads/ | Simple, no external dependencies | Not scalable for multi-instance deployment |
| Sync file cleanup | Immediate deletion after response | Potential delay if cleanup fails |
| No authentication | Simplifies initial implementation | Security risk in production |
| 50MB file size limit | Balance usability and resource usage | May reject legitimate large PDFs |
| Allow all CORS origins | Ease of development and testing | Security risk if deployed publicly |
| No request queue | Simpler implementation | Poor performance under high load |

## Deployment Recommendations

**环境变量 (Environment Variables)**:
```bash
PORT=3000                    # Server port
CORS_ORIGIN=*                # CORS allowed origins
NODE_ENV=production          # Environment
MAX_FILE_SIZE=52428800       # 50MB in bytes (future)
```

**生产环境检查清单 (Production Checklist)**:
- [ ] Set `NODE_ENV=production`
- [ ] Configure `CORS_ORIGIN` to specific domains
- [ ] Set up reverse proxy (nginx) for SSL
- [ ] Configure file upload limits at proxy level
- [ ] Set up monitoring (PM2, logs)
- [ ] Implement health checks
- [ ] Add rate limiting
- [ ] Review security headers
