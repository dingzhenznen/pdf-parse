## ADDED Requirements

### Requirement: PDF Text Find and Replace on Specific Pages
The system SHALL provide functionality to find specific text content on specific PDF pages and replace it with new text content, preserving all other page content.

#### Scenario: Accept replacement configuration array
- **WHEN** the user provides a findAndReplace configuration
- **THEN** the system SHALL accept an array of replacement objects
- **AND** each replacement object SHALL contain:
  - `pageNumber` (required): integer, 1-based page number
  - `findContent` (required): string, text to search for
  - `replaceContent` (required): string, text to replace with
  - `fontSize` (optional): number, font size in points (default 12)
  - `fontPath` (optional): string, path to custom font file (default null = Helvetica)

#### Scenario: Validate replacement configuration
- **WHEN** processing the replacement configuration array
- **THEN** the system SHALL validate each replacement object:
  - `pageNumber` must be >= 1 and <= total PDF pages
  - `findContent` must not be empty or null
  - `replaceContent` can be empty but not null/undefined
  - `fontSize` if provided must be > 0 and <= 72
- **AND** throw descriptive error for invalid configurations
- **AND** include configuration index in error messages for debugging

#### Scenario: Extract text with position information
- **WHEN** find and replace is enabled
- **THEN** the system SHALL use pdf-parse to extract text from PDF
- **AND** use custom `pagerender` function to capture text item positions
- **AND** extract for each text item:
  - Text content (`item.str`)
  - X coordinate (`item.transform[4]`)
  - Y coordinate (`item.transform[5]`)
  - Width (`item.width`)
  - Height (`item.height`)
- **AND** organize extracted items by page number

#### Scenario: Find exact text match on specified page
- **WHEN** searching for text on a specific page
- **THEN** the system SHALL concatenate all text items on that page
- **AND** perform exact string matching (case-sensitive)
- **AND** find the first occurrence of the search text
- **AND** map the match position back to the text item(s) containing it

#### Scenario: Text not found on page
- **WHEN** the specified text is not found on the target page
- **THEN** the system SHALL log a warning message
- **AND** include page number and search text in the warning
- **AND** skip that replacement and continue processing other replacements
- **AND** NOT throw an error

#### Scenario: Page number out of range
- **WHEN** a replacement specifies a page number greater than total pages
- **THEN** the system SHALL log an error message
- **AND** skip that replacement configuration
- **AND** continue processing other valid replacements

#### Scenario: Cover matched text with white rectangle
- **WHEN** text is found on the specified page
- **THEN** the system SHALL calculate the bounding box of matched text items
- **AND** add 2-point padding on all sides
- **AND** draw a white rectangle using `page.drawRectangle()`:
  - Color: `rgb(1, 1, 1)` (white)
  - Position: bounding box with padding
  - Border width: 0
- **AND** completely cover the original text

#### Scenario: Draw replacement text at original position
- **WHEN** the white rectangle has been drawn
- **THEN** the system SHALL draw the replacement text using `page.drawText()`
- **AND** position text at the original text's coordinates
- **AND** use the specified font size (or default 12pt)
- **AND** use the specified custom font (or default Helvetica)
- **AND** use black color `rgb(0, 0, 0)`

#### Scenario: Replace only first match per page
- **WHEN** the search text appears multiple times on the same page
- **THEN** the system SHALL only replace the first occurrence
- **AND** ignore subsequent occurrences
- **AND** log which occurrence was replaced

#### Scenario: Process multiple replacements in configuration order
- **WHEN** the configuration array contains multiple replacement objects
- **THEN** the system SHALL process them in array order
- **AND** allow multiple replacements on the same page (different search text)
- **AND** complete all find/replace operations before other PDF modifications

#### Scenario: Load custom font for replacement text
- **WHEN** a replacement specifies a custom font path
- **THEN** the system SHALL attempt to load the font file
- **AND** embed the font using `pdfDoc.embedFont()`
- **AND** if loading fails, fall back to default Helvetica
- **AND** log a warning about font fallback

#### Scenario: Calculate bounding box for multiple text items
- **WHEN** matched text spans multiple text items (e.g., "Hell" + "o World")
- **THEN** the system SHALL find minimum X and Y coordinates
- **AND** find maximum X+width and Y+height coordinates
- **AND** return bounding box: `{x: minX, y: minY, width: maxX-minX, height: maxY-minY}`
- **AND** ensure all matched text items are covered

#### Scenario: Handle empty replacement text
- **WHEN** `replaceContent` is an empty string ""
- **THEN** the system SHALL cover the original text with white rectangle
- **AND** NOT draw any replacement text
- **AND** effectively "delete" the text visually

#### Scenario: Execution order with existing features
- **WHEN** find/replace is enabled along with other features
- **THEN** the system SHALL execute operations in this order:
  1. Find and replace text
  2. Replace first page with image (if configured)
  3. Replace first line from page 2 (if configured)
  4. Add icons to all pages
- **AND** ensure icons appear on top of all modifications

#### Scenario: Console logging for find/replace operations
- **WHEN** find and replace operations are performed
- **THEN** the system SHALL log:
  - Start message: "=== 开始查找和替换文本 ==="
  - Configuration summary: number of replacements
  - For each replacement:
    - Page number
    - Search text
    - Found/not found status
    - Replacement text (if found)
  - Completion message with count of successful replacements
- **AND** use clear, descriptive Chinese messages

#### Scenario: Backward compatibility with optional parameter
- **WHEN** the `findAndReplace` parameter is not provided
- **THEN** the system SHALL skip find/replace operations entirely
- **AND** proceed with other configured operations
- **AND** maintain 100% backward compatibility with existing behavior

## MODIFIED Requirements

### Requirement: Icon Overlay on PDF
The system SHALL provide functionality to add icon images to existing PDF documents at specified positions, optionally replace the first page with a full-page image, optionally replace the first line of text from page 2 onwards, and optionally find and replace specific text on specific pages.

#### Scenario: Integrated find/replace with other features
- **WHEN** multiple PDF modification features are enabled simultaneously
- **THEN** the system SHALL support any combination of:
  - Find and replace specific text
  - First page image replacement
  - First line text replacement from page 2
  - Icon overlay on all pages
- **AND** execute operations in documented order
- **AND** ensure all operations complete successfully
- **AND** produce a single output PDF with all modifications

#### Scenario: Extended configuration options
- **WHEN** calling `addIconToPdf()` function
- **THEN** the system SHALL accept a new `findAndReplace` configuration object
- **AND** the configuration SHALL be optional (default: null)
- **AND** maintain all existing configuration options:
  - `iconWidth`, `iconHeight`, `margin`
  - `firstPageImagePath`
  - `replaceFirstLineFromPage2`
  - `findAndReplace` (NEW)

#### Scenario: Error handling for text extraction failure
- **WHEN** pdf-parse fails to extract text from the PDF
- **THEN** the system SHALL catch the extraction error
- **AND** log a descriptive error message
- **AND** throw an error to stop processing
- **AND** suggest possible causes (corrupted PDF, unsupported format)

#### Scenario: Performance with text extraction
- **WHEN** processing a PDF with find/replace enabled
- **THEN** the system SHALL extract text only for pages specified in replacements
- **AND** cache extracted text items to avoid re-extraction
- **AND** complete processing in reasonable time (< 5 seconds for 8-page PDF)
- **AND** maintain memory usage within acceptable limits (< 10MB additional)

#### Scenario: Output file with find/replace modifications
- **WHEN** find and replace operations complete successfully
- **THEN** the system SHALL save the modified PDF to the output path
- **AND** preserve all PDF metadata and properties
- **AND** preserve all original page content except replaced text areas
- **AND** NOT modify the original input PDF file
- **AND** file size increase SHALL be minimal (< 5%)

#### Scenario: Documentation and examples
- **WHEN** the find/replace feature is released
- **THEN** the system documentation SHALL include:
  - Feature description and use cases
  - Configuration parameter reference
  - At least 3 usage examples (simple, batch, combined)
  - Limitations and assumptions (white background, exact match)
  - Troubleshooting guide (text not found, position errors)
