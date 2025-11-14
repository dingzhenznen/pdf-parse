# pdf-editing Specification

## Purpose
TBD - created by archiving change add-icon-to-pdf. Update Purpose after archive.
## Requirements
### Requirement: Icon Overlay on PDF
The system SHALL provide functionality to add icon images to existing PDF documents at specified positions.

#### Scenario: Add PNG icon to PDF right corner
- **WHEN** a valid PDF file and a PNG icon file are provided as input
- **THEN** the system SHALL embed the icon into the PDF document
- **AND** place the icon at the top-right corner of each page
- **AND** output a new PDF file with the icon overlay

#### Scenario: Icon size configuration
- **WHEN** the icon is added to the PDF
- **THEN** the system SHALL resize the icon to the specified dimensions (default 10×10 points)
- **AND** maintain the icon's aspect ratio if needed
- **AND** ensure the icon does not exceed page boundaries

#### Scenario: Position calculation
- **WHEN** calculating the icon position on each page
- **THEN** the system SHALL read the page dimensions (width and height)
- **AND** calculate the top-right position as: x = pageWidth - iconWidth - margin, y = pageHeight - iconHeight - margin
- **AND** apply a default margin of 10 points from the page edge

#### Scenario: Multi-page support
- **WHEN** the input PDF contains multiple pages
- **THEN** the system SHALL add the icon to every page
- **AND** preserve the original page content and structure
- **AND** maintain consistent icon positioning across all pages

#### Scenario: Error handling for missing files
- **WHEN** the input PDF file or icon file does not exist
- **THEN** the system SHALL provide a descriptive error message
- **AND** not crash the application
- **AND** suggest the correct file path to the user

#### Scenario: Error handling for invalid PDF
- **WHEN** the input PDF is corrupted or password-protected
- **THEN** the system SHALL detect the error and provide appropriate error messages
- **AND** not proceed with icon addition
- **AND** suggest possible solutions (e.g., remove password protection)

#### Scenario: Error handling for invalid icon
- **WHEN** the icon file is not a valid PNG format
- **THEN** the system SHALL detect the format error
- **AND** provide a clear error message indicating the expected format
- **AND** not attempt to embed the invalid icon

#### Scenario: Output file generation
- **WHEN** icon addition is complete
- **THEN** the system SHALL save the modified PDF to the specified output path
- **AND** preserve all original PDF metadata and properties
- **AND** not modify the original input PDF file

### Requirement: Integration with Existing Document Processing
The PDF icon addition functionality SHALL integrate seamlessly with the existing document processing workflow.

#### Scenario: Modular design consistency
- **WHEN** implementing PDF icon addition
- **THEN** the system SHALL create a separate pdf-add-icon.js module
- **AND** follow the same code patterns as existing modules (pdf2md.js, pdf2img.js)
- **AND** use consistent variable naming and comment style (Chinese for domain, English for code)

#### Scenario: Dependency management
- **WHEN** adding PDF editing capabilities
- **THEN** the system SHALL add pdf-lib dependency to package.json
- **AND** use pnpm for dependency management consistency
- **AND** ensure compatibility with existing dependencies

#### Scenario: Promise-based async operations
- **WHEN** implementing the icon addition function
- **THEN** the system SHALL use async/await pattern
- **AND** return Promise for asynchronous operations
- **AND** provide proper error propagation through Promise rejection

