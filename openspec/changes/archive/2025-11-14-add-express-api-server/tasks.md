# Tasks

## Phase 1: Dependencies and Project Setup
### Task 1.1: Install Express dependencies
- Install `express@^4.18.0`, `multer@^1.4.0`, `cors@^2.8.0` via pnpm
- Verify all dependencies are added to package.json
- Run `pnpm install` to update lockfile
- **Validation**: `pnpm list express multer cors` shows installed versions

### Task 1.2: Create uploads directory and gitignore
- Create `uploads/` directory for temporary file storage
- Add `uploads/` to `.gitignore` (create .gitignore if not exists)
- Add `*.log` to `.gitignore` for future log files
- **Validation**: `ls -la` shows uploads/ directory, `cat .gitignore` shows entry

### Task 1.3: Add server start script to package.json
- Add `"start": "node server.js"` to scripts section
- Add `"server": "node server.js"` as alias
- **Validation**: `npm run start --dry-run` shows the command

## Phase 2: File Upload Middleware
### Task 2.1: Create middleware/upload.js
- Import multer
- Configure storage destination to `uploads/`
- Set filename to use timestamp + original extension
- Set file size limit to 50MB (52428800 bytes)
- Export configured multer instance
- **Validation**: File exists at `middleware/upload.js`, no syntax errors

### Task 2.2: Add file type validation
- Create fileFilter function in upload.js
- For `inputPdf` field, validate extension is `.pdf`
- For `icon` and `firstPageImage`, validate extension is `.png`, `.jpg`, or `.jpeg`
- Reject invalid files with descriptive error
- **Validation**: Read file, verify fileFilter logic is present

## Phase 3: API Route Implementation
### Task 3.1: Create routes/pdf.js
- Import express.Router
- Import upload middleware
- Import `addIconToPdf` from pdf-add-icon.js
- Create router instance
- Export router
- **Validation**: File exists, imports are correct, no syntax errors

### Task 3.2: Implement POST /process endpoint
- Define route handler for POST /process
- Use multer.fields for multiple file uploads (inputPdf, icon, firstPageImage)
- Extract files and config from req.files and req.body
- **Validation**: Route is defined, middleware is applied

### Task 3.3: Add request validation
- Check req.files.inputPdf exists, return 400 if missing
- Check req.files.icon exists, return 400 if missing
- Parse req.body.config JSON if present, return 400 if invalid
- Validate numeric parameters are within ranges (iconWidth > 0, fontSize 1-72, etc.)
- **Validation**: Validation logic is complete, error messages are clear

### Task 3.4: Implement PDF processing logic
- Generate unique output filename using timestamp
- Construct options object from parsed config
- Set firstPageImagePath from req.files.firstPageImage if present
- Call addIconToPdf with file paths and options
- Handle async/await properly
- **Validation**: Processing logic is complete, awaits are correct

### Task 3.5: Implement file response
- Use res.download() to send processed PDF file
- Set Content-Type header to application/pdf
- Set Content-Disposition with filename
- Handle res.download callback for cleanup
- **Validation**: Response handling is complete

### Task 3.6: Add temporary file cleanup
- Create cleanup function to delete uploaded files
- Delete inputPdf, icon, firstPageImage files
- Delete output PDF file
- Use fs.unlink with error handling
- Call cleanup in finally block or res.download callback
- **Validation**: Cleanup logic is present, handles errors

### Task 3.7: Add error handling
- Wrap all logic in try-catch
- Catch validation errors, return 400 with JSON error
- Catch processing errors, return 500 with JSON error
- Ensure cleanup runs even on errors
- Log errors to console.error with stack trace
- **Validation**: Error handling covers all paths

## Phase 4: Express Server Setup
### Task 4.1: Create server.js
- Import express
- Import cors
- Import pdfRouter from routes/pdf.js
- Create Express app instance
- **Validation**: File exists, imports are correct

### Task 4.2: Configure middleware
- Use cors middleware (allow all origins by default)
- Use express.json() for JSON body parsing
- Use express.urlencoded({ extended: true }) for form data
- Mount pdfRouter at /api/pdf
- **Validation**: Middleware configuration is complete

### Task 4.3: Add health check endpoint
- Create GET / endpoint that returns { status: 'ok', message: 'PDF API Server' }
- **Validation**: Health check endpoint exists

### Task 4.4: Implement server startup
- Get PORT from environment variable or default to 3000
- Call app.listen(PORT)
- Log startup message with port number
- Export app for testing (optional)
- **Validation**: Server starts without errors

### Task 4.5: Add graceful shutdown
- Listen for SIGINT and SIGTERM signals
- Implement cleanup on shutdown (close server, clean temp files)
- Log shutdown message
- **Validation**: Ctrl+C gracefully shuts down server

## Phase 5: Testing and Validation
### Task 5.1: Manual API testing - Success case
- Start server with `npm start`
- Use curl or Postman to POST to /api/pdf/process with sample.pdf and icon.png
- Verify response is a valid PDF file
- Verify temporary files are deleted
- **Validation**: API returns PDF successfully, cleanup works

### Task 5.2: Manual API testing - Error cases
- Test missing inputPdf file → expect 400 error
- Test missing icon file → expect 400 error
- Test invalid file type → expect 400 error
- Test file size over 50MB → expect 413 error
- Test invalid JSON config → expect 400 error
- **Validation**: All error cases return correct status and messages

### Task 5.3: Manual API testing - Optional features
- Test with firstPageImage → verify first page is replaced
- Test with findAndReplace config → verify text replacement works
- Test with replaceFirstLineFromPage2 config → verify first line replacement
- **Validation**: Optional features work via API

### Task 5.4: Concurrent request testing
- Send 3 simultaneous requests to /api/pdf/process
- Verify all requests complete successfully
- Verify no file conflicts or race conditions
- **Validation**: Concurrent requests work correctly

### Task 5.5: Create example API usage documentation
- Create `API-USAGE.md` with endpoint documentation
- Include curl examples for common use cases
- Document all configuration parameters
- Document error responses
- **Validation**: Documentation is clear and complete

## Dependencies Between Tasks
- Task 2.1-2.2 (upload middleware) must complete before Task 3.2
- Task 3.1-3.7 (API routes) must complete before Task 4.2
- Task 4.1-4.4 (server setup) must complete before Task 5.1-5.5
- Tasks within each phase can be parallelized if desired

## Parallel Work Opportunities
- Phase 1 (setup) and Phase 2 (middleware) can start together
- Task 3.1-3.2 can be done while Task 2.2 is in progress
- Documentation (Task 5.5) can be written in parallel with testing

## Estimated Time per Phase
- Phase 1: 30 minutes
- Phase 2: 45 minutes
- Phase 3: 2 hours
- Phase 4: 1 hour
- Phase 5: 1.5 hours
- **Total**: ~6 hours
