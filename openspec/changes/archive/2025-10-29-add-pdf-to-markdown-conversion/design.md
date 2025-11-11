## Context
The word2html project currently supports document conversion from Word (.docx) to HTML and bidirectional HTML/Markdown conversion. Users need to process PDF documents and convert them to Markdown format to integrate with the existing document pipeline. The project follows a modular architecture with single-file converters and focuses on preserving document structure and character encoding.

## Goals / Non-Goals
- Goals:
  - Extract text content from PDF documents
  - Convert PDF content to structured Markdown
  - Preserve Chinese characters and formatting where possible
  - Follow existing project patterns and conventions
- Non-Goals:
  - PDF creation or editing capabilities
  - Complex PDF layout preservation (focus on content extraction)
  - PDF security features handling

## Decisions
- **Decision**: Use pdf-parse library for PDF text extraction
- **Rationale**: Lightweight, pure JavaScript solution with good text extraction capabilities and active maintenance
- **Alternatives considered**:
  - pdfjs-dist: More feature-rich but heavier dependency
  - pdf2pic: Focuses on image conversion, not text extraction

## Technical Approach
- **Library Choice**: pdf-parse (npm package) for server-side PDF processing
- **Output Format**: Structured Markdown with headers, lists, and basic formatting
- **File Structure**: Single `pdf2md.js` module following existing project patterns
- **Error Handling**: Graceful degradation for unsupported PDF features

## Risks / Trade-offs
- **PDF Quality Dependency**: Text-based PDFs work best, scanned PDFs may need OCR (out of scope)
- **Formatting Loss**: Complex layouts may not be perfectly preserved in Markdown
- **Performance**: Large PDF files may have processing time considerations
- **Character Encoding**: Need to ensure UTF-8 encoding preservation for Chinese text

## Migration Plan
- Add pdf-parse dependency to package.json
- Create pdf2md.js module with async PDF processing
- Test with various PDF document types
- Integrate with existing file I/O patterns

## Open Questions
- Should we preserve PDF metadata in the Markdown output?
- How should we handle PDFs with complex multi-column layouts?
- What level of image extraction support is needed (if any)?