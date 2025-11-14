# pdf-api-server Specification

## Purpose
TBD - created by archiving change add-express-api-server. Update Purpose after archive.
## Requirements
### Requirement: Express Server Initialization
The system SHALL provide an Express server that can be started and stopped programmatically or via npm scripts to expose PDF processing capabilities through HTTP API.

#### Scenario: Server startup
- **WHEN** the server is started via `npm start` or `node server.js`
- **THEN** the Express server SHALL listen on the configured port (default 3000)
- **AND** log a confirmation message with the port number
- **AND** initialize all middleware (CORS, JSON parser, file upload)
- **AND** register all API routes

#### Scenario: Port configuration
- **WHEN** the `PORT` environment variable is set
- **THEN** the server SHALL use that port number
- **AND** if the port is already in use, SHALL log an error and exit gracefully
- **OTHERWISE** use the default port 3000

#### Scenario: Graceful shutdown
- **WHEN** the server receives a SIGINT or SIGTERM signal
- **THEN** the server SHALL close all active connections
- **AND** clean up temporary files in the uploads directory
- **AND** exit with status code 0

### Requirement: PDF Processing API Endpoint
The system SHALL provide a POST endpoint `/api/pdf/process` that accepts PDF files, icon images, and configuration parameters to process PDFs using the addIconToPdf functionality.

#### Scenario: Successful PDF processing
- **WHEN** a valid POST request is made to `/api/pdf/process` with required files and parameters
- **GIVEN** the request includes a PDF file (field: `inputPdf`)
- **AND** the request includes an icon PNG file (field: `icon`)
- **AND** the request includes optional configuration JSON (field: `config`)
- **THEN** the system SHALL call `addIconToPdf` with the provided files and configuration
- **AND** return the processed PDF file as a download with status 200
- **AND** set the `Content-Type` header to `application/pdf`
- **AND** set the `Content-Disposition` header to suggest a filename

#### Scenario: Optional first page image
- **WHEN** the request includes an optional first page replacement image (field: `firstPageImage`)
- **THEN** the system SHALL pass the file path to `addIconToPdf` in the options
- **AND** the first page SHALL be replaced with the uploaded image

#### Scenario: Configuration parameter parsing
- **WHEN** the `config` field contains a JSON string
- **THEN** the system SHALL parse it and merge with default values
- **AND** validate all numeric parameters are within valid ranges
- **AND** validate all required string parameters are non-empty
- **AND** return 400 error if validation fails

#### Scenario: Missing required files
- **WHEN** the request is missing the `inputPdf` file
- **OR** the request is missing the `icon` file
- **THEN** the system SHALL return HTTP 400 Bad Request
- **AND** include a JSON error message indicating which file is missing

#### Scenario: Invalid file types
- **WHEN** the `inputPdf` file is not a PDF (MIME type check)
- **OR** the `icon` or `firstPageImage` files are not PNG/JPEG
- **THEN** the system SHALL return HTTP 400 Bad Request
- **AND** include a JSON error message indicating the invalid file type

#### Scenario: File size limit enforcement
- **WHEN** any uploaded file exceeds 50MB
- **THEN** the system SHALL reject the request with HTTP 413 Payload Too Large
- **AND** include a JSON error message with the size limit

#### Scenario: PDF processing error
- **WHEN** `addIconToPdf` throws an error during processing
- **THEN** the system SHALL catch the error
- **AND** return HTTP 500 Internal Server Error
- **AND** include a JSON error message with sanitized error details
- **AND** log the full error stack trace to the console

#### Scenario: Temporary file cleanup
- **WHEN** PDF processing completes successfully
- **OR** PDF processing fails with an error
- **THEN** the system SHALL delete all temporary uploaded files
- **AND** delete the temporary output PDF file
- **AND** log cleanup actions to the console

### Requirement: File Upload Middleware
The system SHALL provide middleware using Multer to handle multipart/form-data file uploads with proper validation and temporary storage.

#### Scenario: Multer configuration
- **WHEN** the server initializes
- **THEN** Multer SHALL be configured with a temporary directory `uploads/`
- **AND** file size limit SHALL be set to 50MB per file
- **AND** file naming SHALL use unique timestamps to avoid conflicts

#### Scenario: Multiple file fields
- **WHEN** processing a request with multiple file fields
- **THEN** Multer SHALL accept the following fields:
  - `inputPdf` (required, max 1 file)
  - `icon` (required, max 1 file)
  - `firstPageImage` (optional, max 1 file)
- **AND** reject requests with extra files or misnamed fields

#### Scenario: File type validation
- **WHEN** a file is uploaded
- **THEN** the middleware SHALL check the file extension
- **AND** for `inputPdf`, only accept `.pdf` extension
- **AND** for `icon` and `firstPageImage`, only accept `.png` or `.jpg`/`.jpeg` extensions
- **AND** reject files with invalid extensions with HTTP 400

### Requirement: Error Handling and Logging
The system SHALL provide comprehensive error handling and logging for all API operations to facilitate debugging and monitoring.

#### Scenario: Request validation errors
- **WHEN** a validation error occurs (missing files, invalid types, etc.)
- **THEN** the system SHALL return a JSON response with:
  - `success: false`
  - `error: string` (descriptive error message)
  - `code: string` (error code like "MISSING_FILE", "INVALID_TYPE")
- **AND** use appropriate HTTP status codes (400 for client errors)

#### Scenario: Processing errors
- **WHEN** PDF processing fails
- **THEN** the system SHALL return a JSON response with:
  - `success: false`
  - `error: string` (user-friendly error message)
  - `details: string` (optional, sanitized technical details)
- **AND** use HTTP 500 for server errors
- **AND** log the full error stack trace to console.error

#### Scenario: Request logging
- **WHEN** any request is received
- **THEN** the system SHALL log:
  - HTTP method and path
  - Client IP address
  - Request timestamp
  - Response status code
  - Processing duration
- **AND** use a standard log format for parsing

### Requirement: CORS Support
The system SHALL provide CORS middleware to allow cross-origin requests from web applications.

#### Scenario: CORS headers
- **WHEN** a request is received from any origin
- **THEN** the response SHALL include:
  - `Access-Control-Allow-Origin: *` (or configured origin)
  - `Access-Control-Allow-Methods: GET, POST, OPTIONS`
  - `Access-Control-Allow-Headers: Content-Type`
- **AND** handle preflight OPTIONS requests

#### Scenario: CORS configuration
- **WHEN** the `CORS_ORIGIN` environment variable is set
- **THEN** CORS SHALL be restricted to that origin
- **OTHERWISE** allow all origins (default)

### Requirement: Integration with Existing PDF Module
The PDF processing API SHALL seamlessly integrate with the existing pdf-add-icon.js module without requiring modifications to the core functionality.

#### Scenario: Module import
- **WHEN** the server starts
- **THEN** the system SHALL import `addIconToPdf` from pdf-add-icon.js
- **AND** verify the function is available and callable

#### Scenario: Parameter mapping
- **WHEN** converting API request parameters to function arguments
- **THEN** the system SHALL map:
  - Uploaded file paths to `inputPdfPath`, `iconPath`, `outputPdfPath`
  - JSON config to the `options` object
  - All configuration fields to their corresponding option keys
- **AND** preserve default values from pdf-add-icon.js when not specified

#### Scenario: Backward compatibility
- **WHEN** pdf-add-icon.js is used directly (command line or require)
- **THEN** the existing functionality SHALL work without any changes
- **AND** the module export SHALL remain unchanged

