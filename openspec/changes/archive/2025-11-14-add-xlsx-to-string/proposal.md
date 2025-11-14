# Proposal: add-xlsx-to-string

## Summary
Add functionality to convert Excel spreadsheet files (.xlsx) to plain text strings, extracting all cell contents from the first worksheet and concatenating them into a readable text format. This extends the project's document conversion capabilities to support spreadsheet files.

## Motivation
The project currently supports Word (.docx), CSV, PDF, and Markdown conversions, but lacks support for Excel files (.xlsx), which are commonly used for structured data. Adding xlsx-to-string conversion will:

1. **Complete document format coverage** - Excel files are a core Office format alongside Word documents
2. **Enable spreadsheet text extraction** - Users can extract textual data from spreadsheets for analysis or processing
3. **Maintain architectural consistency** - Follow the existing single-file module pattern used for other converters

## User Impact
- **New capability**: Users can convert .xlsx files to plain text strings
- **API consistency**: Similar interface to existing converters (read file, process, return/write string)
- **No breaking changes**: Pure addition, does not affect existing functionality

## Scope
This change will:
- Add a new `xlsx2string.js` module for Excel-to-string conversion
- Support reading .xlsx files and extracting text from the first worksheet
- Concatenate cell contents with configurable delimiters (space between cells, newline between rows)
- Add `xlsx` dependency to package.json
- Follow project conventions (Chinese comments, async/await pattern, console logging)

Out of scope:
- Multi-sheet support (only first sheet will be processed)
- Formula evaluation (formulas will be extracted as their result values if available)
- Formatting preservation (only text content, no styling)
- Direct file writing (can be added later if needed)

## Dependencies
- Requires new npm dependency: `xlsx` (SheetJS library)
- No dependencies on other changes
- No impact on existing modules

## Alternatives Considered
1. **Use existing CSV converter** - Not suitable as xlsx files need parsing before CSV conversion
2. **Support all sheets** - Decided to start with first sheet only for simplicity
3. **Return structured data** - Plain text string is simpler and matches project naming pattern

## Success Criteria
- Can successfully parse .xlsx files and extract text from first worksheet
- Output is a properly formatted string with configurable delimiters
- Follows project code style and conventions
- Works with Chinese and English text content
- Error handling for invalid files or empty worksheets
