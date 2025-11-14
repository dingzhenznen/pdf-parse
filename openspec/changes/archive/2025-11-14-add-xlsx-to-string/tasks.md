# Tasks: add-xlsx-to-string

## Implementation Tasks

- [x] 1. Add xlsx dependency
- [x] 2. Create xlsx2string.js module
- [x] 3. Implement file reading and parsing
- [x] 4. Implement worksheet extraction
- [x] 5. Implement cell data to string conversion
- [x] 6. Add configurable options
- [x] 7. Implement console logging
- [x] 8. Handle edge cases
- [x] 9. Create sample/test file
- [x] 10. Manual testing and verification
- [x] 11. Update README (skipped - no README exists)

## Detailed Task Descriptions

### 1. Add xlsx dependency
**Description**: Install the `xlsx` npm package using pnpm
**Validation**:
- Package appears in package.json dependencies
- pnpm-lock.yaml is updated
- `require('xlsx')` does not throw error

**Commands**:
```bash
pnpm add xlsx
```

### 2. Create xlsx2string.js module
**Description**: Create the main conversion module following project conventions
**Validation**:
- File exists at project root
- Exports an async function
- Function signature matches: `async function xlsx2string(filePath, options = {})`

**Implementation notes**:
- Follow project's single-file module pattern (similar to pdf2md.js, handlecsv.js)
- Use async/await for file operations
- Include Chinese comments for domain-specific logic
- Include English comments for general code documentation

### 3. Implement file reading and parsing
**Description**: Implement logic to read xlsx file and parse with xlsx library
**Validation**:
- Can read file from file system
- Successfully parses valid .xlsx files
- Throws descriptive errors for missing or invalid files

**Implementation notes**:
- Use fs.readFileSync or fs.promises.readFile
- Use XLSX.read() method from xlsx library
- Handle errors with try-catch and descriptive messages

### 4. Implement worksheet extraction
**Description**: Extract data from the first worksheet only
**Validation**:
- Correctly identifies first worksheet
- Extracts all cell data from first sheet
- Ignores subsequent worksheets in multi-sheet files

**Implementation notes**:
- Access workbook.SheetNames[0] for first sheet
- Use workbook.Sheets[sheetName] to get sheet data
- Handle case where workbook has no sheets

### 5. Implement cell data to string conversion
**Description**: Convert cell data to plain text string with proper formatting
**Validation**:
- Cells in same row separated by spaces
- Rows separated by newlines
- Empty cells handled gracefully
- All data types (text, numbers, dates, formulas) converted correctly

**Implementation notes**:
- Use XLSX.utils.sheet_to_json() with options for cell data
- Iterate through rows and cells to build string
- Handle different cell types (string, number, date, formula result)
- Preserve multi-byte characters (Chinese text)

### 6. Add configurable options
**Description**: Support optional configuration for delimiter customization
**Validation**:
- Default behavior: space between cells, newline between rows
- Can customize cell delimiter via options.cellDelimiter
- Can customize row delimiter via options.rowDelimiter

**Implementation notes**:
- Provide sensible defaults
- Document options in code comments

### 7. Implement console logging
**Description**: Add console.log statements for debugging and verification
**Validation**:
- Logs file name when starting conversion
- Logs row/column count or similar metrics
- Logs errors when they occur

**Implementation notes**:
- Follow pattern from pdf2md.js and other modules
- Keep logs informative but not verbose

### 8. Handle edge cases
**Description**: Properly handle edge cases and error conditions
**Validation**:
- Empty worksheets return empty string (or with warning)
- Files with formulas extract calculated values
- Cells with newlines preserve those newlines
- Large files don't cause memory issues (within reason)

**Implementation notes**:
- Test with various xlsx file types
- Add appropriate error handling
- Consider memory usage for large files

### 9. Create sample/test file
**Description**: Create or find a sample .xlsx file for testing
**Validation**:
- Sample file contains various data types
- Includes Chinese and English text
- Has multiple rows and columns
- Tests edge cases (empty cells, formulas, etc.)

**Implementation notes**:
- Can create manually in Excel or Google Sheets
- Save as test.xlsx or sample.xlsx in project root

### 10. Manual testing and verification
**Description**: Run the converter with sample files and verify output
**Validation**:
- Successfully converts sample .xlsx files
- Output string matches expected format
- Chinese characters preserved correctly
- No data loss or corruption

**Commands**:
```bash
node xlsx2string.js
# or require and test in Node REPL
```

### 11. Update README (optional)
**Description**: Document the new xlsx2string capability if README exists
**Validation**:
- README mentions xlsx conversion capability
- Basic usage example provided

**Implementation notes**:
- Only if project has README documentation
- Keep consistent with existing doc style

## Task Dependencies
- Task 1 must complete before task 2-3
- Tasks 2-3 can be done in parallel
- Task 4 depends on task 3
- Task 5 depends on task 4
- Tasks 6-7 can be done in parallel after task 5
- Task 8 can be done alongside tasks 3-7
- Task 9 can be done early (parallel with tasks 1-2)
- Task 10 depends on tasks 1-9 completing
- Task 11 can be done anytime after task 10

## Parallelizable Work
- Tasks 1 and 9 (install dependency + create test file) can start immediately
- Tasks 6, 7, 8 can be implemented in parallel after core logic is done

## Estimated Effort
- Total: ~2-3 hours for implementation and testing
- Core implementation (tasks 1-5): ~1-1.5 hours
- Polish and edge cases (tasks 6-8): ~0.5-1 hour
- Testing and documentation (tasks 9-11): ~0.5 hour
