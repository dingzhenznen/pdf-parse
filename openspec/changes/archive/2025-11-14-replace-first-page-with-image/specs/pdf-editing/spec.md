## ADDED Requirements

### Requirement: First Page Replacement with Image
The system SHALL provide functionality to completely replace the first page of a PDF document with a specified image.

#### Scenario: Replace first page with PNG image
- **WHEN** a valid PDF file and a first-page replacement PNG image are provided
- **THEN** the system SHALL remove all content from the first page
- **AND** replace it entirely with the specified image
- **AND** preserve the remaining pages unchanged

#### Scenario: Image scaling to fit page
- **WHEN** replacing the first page with an image
- **THEN** the system SHALL automatically scale the image to fit within the page dimensions
- **AND** maintain the image's aspect ratio (no distortion)
- **AND** center the image on the page if there is remaining space

#### Scenario: Aspect ratio calculation
- **WHEN** calculating the scaled image dimensions
- **THEN** the system SHALL compare the image aspect ratio with the page aspect ratio
- **AND** scale to page width if the image is wider relative to its height
- **AND** scale to page height if the image is taller relative to its width
- **AND** center the image horizontally or vertically as appropriate

#### Scenario: Page replacement process
- **WHEN** replacing the first page
- **THEN** the system SHALL create a new blank page with the same dimensions as the original first page
- **AND** insert the new page at index 0
- **AND** remove the original first page (now at index 1)
- **AND** draw the scaled image on the new first page

#### Scenario: Error handling for missing first page image
- **WHEN** a first page image path is provided but the file does not exist
- **THEN** the system SHALL provide a descriptive error message
- **AND** not proceed with PDF processing
- **AND** suggest the correct file path

#### Scenario: Error handling for invalid first page image
- **WHEN** the first page image file is not a valid PNG format
- **THEN** the system SHALL detect the format error
- **AND** provide a clear error message indicating PNG is required
- **AND** not attempt to replace the first page

#### Scenario: Single-page PDF handling
- **WHEN** the input PDF contains only one page
- **THEN** the system SHALL still allow first page replacement
- **AND** the resulting PDF SHALL contain one page with the replacement image
- **AND** preserve the original page dimensions

## MODIFIED Requirements

### Requirement: Icon Overlay on PDF
The system SHALL provide functionality to add icon images to existing PDF documents at specified positions, and optionally replace the first page with a full-page image.

#### Scenario: Add PNG icon to PDF right corner
- **WHEN** a valid PDF file and a PNG icon file are provided as input
- **THEN** the system SHALL embed the icon into the PDF document
- **AND** place the icon at the top-right corner of each page
- **AND** output a new PDF file with the icon overlay

#### Scenario: Combined first page replacement and icon addition
- **WHEN** both a first page replacement image and an icon are provided
- **THEN** the system SHALL first replace the first page with the specified image
- **AND** then add the icon to all pages including the new first page
- **AND** ensure the execution order is: replace first page, then add icons

#### Scenario: Optional first page replacement
- **WHEN** the first page image path is not provided
- **THEN** the system SHALL skip the first page replacement step
- **AND** proceed directly to icon addition (backward compatible behavior)
- **AND** maintain all existing functionality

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
- **AND** preserve the original page content and structure (except the replaced first page if specified)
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
