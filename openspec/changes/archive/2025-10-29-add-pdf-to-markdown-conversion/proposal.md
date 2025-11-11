## Why
The current document conversion pipeline supports Word (.docx) to HTML and bidirectional HTML/Markdown conversion, but lacks PDF document support. Users need to extract content from PDF files and convert them to Markdown format for integration into the existing document processing workflow.

## What Changes
- Add PDF document parsing capabilities to extract text content
- Implement PDF to Markdown conversion functionality
- Create a new module `pdf2md.js` following existing project patterns
- Add PDF as a supported input format alongside .docx and .csv files
- **BREAKING**: New dependency for PDF parsing will be added

## Impact
- Affected specs: New `pdf-conversion` capability will be added
- Affected code: New `pdf2md.js` file, updated `package.json` dependencies
- Dependencies: Will add PDF parsing library (e.g., pdf-parse or pdfjs-dist)
- Workflow: Extends document conversion pipeline to support PDF inputs