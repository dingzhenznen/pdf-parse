# Project Context

## Purpose
Word to HTML converter - A Node.js utility that converts Microsoft Word documents (.docx) to HTML format, preserving formatting, lists, and structure. The project focuses on maintaining document fidelity during conversion, particularly for academic or business documents with complex formatting.

## Tech Stack
- **Runtime**: Node.js
- **Language**: JavaScript (ES6+)
- **Core Libraries**:
  - `mammoth` (v1.11.0) - Word document parsing and HTML conversion
  - `papaparse` (v5.5.3) - CSV parsing capabilities
  - `fs` - Node.js file system operations
- **Package Manager**: pnpm (based on pnpm-lock.yaml presence)
- **File Formats Supported**: .docx (Word), .csv (via PapaParse)

## Project Conventions

### Code Style
- Chinese comments for domain-specific explanations
- English comments for general code documentation
- camelCase for JavaScript variables and functions
- Descriptive variable names (e.g., `styleMap`, `preserveEmptyParagraphs`)
- Console logging for debugging and output verification

### Architecture Patterns
- **Single-file modules**: Each conversion type in its own file (index.js, index2.js, html2md.js, md2html.js, handlecsv.js)
- **Promise-based async/await**: Using mammoth's Promise API
- **Configuration-driven**: Style mapping for Word-to-HTML conversion
- **File I/O pattern**: Read input, process, write output

### Testing Strategy
- Manual testing with sample documents (test2.docx)
- Output verification through console inspection
- Currently no automated tests - test script placeholder in package.json

### Git Workflow
- Not a git repository currently
- Commits should follow conventional format when initiated
- Chinese commit messages acceptable for domain-specific changes

## Domain Context
- **Document Conversion**: Focus on preserving Word document structure and formatting
- **List Preservation**: Critical to maintain A. B. C. D. and numbered list formatting
- **Character Encoding**: UTF-8 encoding to preserve all characters including Chinese
- **Style Mapping**: Word styles mapped to appropriate HTML tags (h1, h2, ol, ul, li)
- **Empty Paragraphs**: Preserve empty paragraphs for document layout fidelity

## Important Constraints
- **Character Preservation**: Must not lose uppercase letters or special characters during conversion
- **List Formatting**: Critical to preserve list item formatting (A., B., C., etc.)
- **File Size**: Optimized for moderate document sizes (not designed for very large documents)
- **Output Quality**: HTML output must maintain document readability and structure
- **Dependency Management**: Use pnpm for consistent dependency management

## External Dependencies
- **mammoth.js**: Core conversion engine for Word documents
  - GitHub: https://github.com/mwilliamson/mammoth.js
  - Used for: .docx parsing, style mapping, HTML generation
- **PapaParse**: CSV parsing library
  - Used for: CSV file processing and conversion
- **Node.js Built-ins**:
  - `fs`: File system operations (readFileSync, writeFileSync)
  - `path`: Path manipulation (if needed)
