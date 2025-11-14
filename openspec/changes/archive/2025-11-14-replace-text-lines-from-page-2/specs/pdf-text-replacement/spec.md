## ADDED Requirements

### Requirement: First Line Text Replacement from Page 2 Onwards
The system SHALL provide functionality to replace the first line of text on PDF pages starting from page 2, while preserving all other page content.

#### Scenario: Cover first line area with white rectangle from page 2
- **WHEN** first line replacement is enabled for pages 2 onwards
- **THEN** the system SHALL draw a white rectangle over the first line area on each page starting at page 2
- **AND** preserve the first page content unchanged (or allow first page image replacement if configured)
- **AND** preserve all other content on each page (other text, images, tables)

#### Scenario: Replace first line text with specified content
- **WHEN** a white rectangle is drawn to cover the first line area
- **THEN** the system SHALL draw the specified replacement text (e.g., "Hello World") on top of the white rectangle
- **AND** position the text at the specified coordinates or default position
- **AND** use the specified font and size

#### Scenario: Fixed cover area configuration
- **WHEN** drawing the white rectangle to cover the first line
- **THEN** the system SHALL use a fixed area configuration with parameters:
  - `coverHeight`: height of the cover rectangle from top (default 30 points)
  - `coverMargin`: left and right margins for the rectangle (default 10 points)
  - `coverTopMargin`: distance from page top to rectangle (default 10 points)
- **AND** calculate rectangle position as: x = coverMargin, y = pageHeight - coverHeight - coverTopMargin
- **AND** calculate rectangle size as: width = pageWidth - 2 * coverMargin, height = coverHeight

#### Scenario: Page iteration from page 2
- **WHEN** replacing first line on pages 2 onwards
- **THEN** the system SHALL iterate through pages starting at index 1 (page 2)
- **AND** for each page:
  - Get page dimensions
  - Draw white rectangle at top
  - Draw replacement text on rectangle
- **AND** skip page iteration if PDF has only 1 page

#### Scenario: Text rendering with default font
- **WHEN** replacement text is drawn
- **THEN** the system SHALL use pdf-lib standard font Helvetica by default
- **AND** support custom font if user provides a font file path
- **AND** embed the font using pdfDoc.embedFont()

#### Scenario: Text position configuration
- **WHEN** drawing replacement text on the cover rectangle
- **THEN** the system SHALL support user-specified x and y coordinates
- **AND** use default position (50pt from left, centered vertically in cover area) if not specified
- **AND** correctly handle PDF coordinate system (origin at bottom-left)
- **AND** calculate y-coordinate from page height

#### Scenario: Text size configuration
- **WHEN** drawing replacement text
- **THEN** the system SHALL support user-specified font size (default 12pt)
- **AND** validate font size is within reasonable range (e.g., 6-72pt)
- **AND** apply the font size consistently across all replaced pages

#### Scenario: Single-page PDF handling
- **WHEN** the input PDF contains only one page
- **THEN** the system SHALL detect there is no page 2
- **AND** skip the first line replacement operation gracefully
- **AND** log a message indicating replacement was skipped (no pages after page 1)
- **AND** proceed with other operations (first page replacement, icon addition)

#### Scenario: Error handling for invalid cover area parameters
- **WHEN** cover area parameters are invalid (e.g., coverHeight <= 0, coverMargin < 0)
- **THEN** the system SHALL provide a descriptive error message
- **AND** not proceed with first line replacement
- **AND** suggest valid parameter ranges

#### Scenario: Error handling for text position out of bounds
- **WHEN** specified text position (textX, textY) is outside page boundaries
- **THEN** the system SHALL detect the invalid position
- **AND** provide a clear error message with page dimensions
- **AND** suggest valid position ranges

#### Scenario: Error handling for font loading failure
- **WHEN** a custom font file path is provided but loading fails
- **THEN** the system SHALL catch the error
- **AND** fall back to default Helvetica font
- **AND** log a warning message about font fallback

## MODIFIED Requirements

### Requirement: Icon Overlay on PDF
The system SHALL provide functionality to add icon images to existing PDF documents at specified positions, optionally replace the first page with a full-page image, and optionally replace the first line of text from page 2 onwards.

#### Scenario: Combined operations execution order
- **WHEN** multiple operations are configured (first page replacement, first line replacement, icon addition)
- **THEN** the system SHALL execute in the following order:
  1. Replace first page with image (if configured)
  2. Replace first line from page 2 onwards (if configured)
  3. Add icon to all pages
- **AND** ensure icons appear on all pages including pages with first line replacement

#### Scenario: Optional first line replacement from page 2
- **WHEN** the replaceFirstLineFromPage2 parameter is not provided
- **THEN** the system SHALL skip the first line replacement step
- **AND** proceed directly to icon addition (backward compatible behavior)
- **AND** maintain all existing functionality

#### Scenario: First line replacement configuration
- **WHEN** first line replacement from page 2 is enabled
- **THEN** the system SHALL accept configuration options including:
  - `enabled`: boolean to enable/disable the feature (required)
  - `text`: string content to write (required, e.g., "Hello World")
  - `coverHeight`: number for cover rectangle height in points (optional, default 30)
  - `coverMargin`: number for left/right margins in points (optional, default 10)
  - `coverTopMargin`: number for top margin in points (optional, default 10)
  - `textX`: number for text x-coordinate in points (optional, default 50)
  - `textY`: number for text y-coordinate in points (optional, calculated from cover area)
  - `fontSize`: number for font size in points (optional, default 12)
  - `fontPath`: string path to custom font file (optional, defaults to Helvetica)
- **AND** validate all configuration values before processing

#### Scenario: Multi-page support with first line replacement
- **WHEN** the input PDF contains multiple pages and first line replacement is enabled
- **THEN** the system SHALL preserve page 1 unchanged (or replace with image if configured)
- **AND** replace first line on all pages from page 2 to the last page
- **AND** add icons to all pages including the pages with first line replacement
- **AND** maintain consistent icon positioning across all pages

#### Scenario: Console logging for first line replacement
- **WHEN** first line replacement is performed
- **THEN** the system SHALL log:
  - First line replacement start message
  - Font loading information (standard or custom)
  - Cover area configuration (height, margins)
  - Progress for each page (e.g., "第 2/8 页: 第一行已替换")
  - First line replacement completion message
- **AND** include information about replacement text and font size
- **AND** distinguish between different operation phases (page replacement, first line replacement, icon addition)

#### Scenario: Output file generation with first line replacement
- **WHEN** first line replacement is complete
- **THEN** the system SHALL save the modified PDF to the specified output path
- **AND** preserve all PDF metadata and properties
- **AND** preserve all original page content except covered first line area
- **AND** not modify the original input PDF file

#### Scenario: File size impact with white rectangle cover
- **WHEN** white rectangles are drawn to cover first lines
- **THEN** the system SHALL use minimal drawing operations
- **AND** keep file size increase negligible (rectangles and text are lightweight)
- **AND** NOT significantly impact overall PDF file size
