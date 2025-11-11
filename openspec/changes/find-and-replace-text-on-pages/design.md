# Design: Find and Replace Specific Text on Specific Pages

## Overview

This design extends the `pdf-add-icon.js` module to support finding specific text content on specific PDF pages and replacing it with new text. The implementation leverages `pdf-parse` for text extraction and positioning, and `pdf-lib` for text covering and rendering.

---

## Architecture Decisions

### Decision 1: Text Extraction Strategy

**Options:**
1. Use `pdf-parse` with default text extraction
2. Use `pdf-parse` with custom `pagerender` to get text position
3. Use `pdfjs-dist` directly for more control
4. No text extraction, use fixed position (like first-line replacement)

**Choice:** Use `pdf-parse` with custom `pagerender` to get text position (Option 2)

**Rationale:**
- `pdf-parse` is already a project dependency
- Custom `pagerender` provides access to text item positions via `transform` matrix
- Provides precise text coordinates (X, Y) for accurate covering
- Simpler API than `pdfjs-dist` while meeting all requirements
- Proven approach in existing `pdf-extract-content.js`

**Implementation:**
```javascript
const options = {
  pagerender: async function(pageData) {
    const textContent = await pageData.getTextContent();
    const pageItems = [];

    textContent.items.forEach(function(item) {
      pageItems.push({
        text: item.str,
        x: item.transform[4],      // X coordinate
        y: item.transform[5],      // Y coordinate
        width: item.width,
        height: item.height
      });
    });

    return { items: pageItems };
  }
};
```

**Trade-offs:**
- Pros: Accurate positioning, moderate complexity
- Cons: Requires understanding PDF coordinate system, text items may be fragmented

---

### Decision 2: Text Matching Strategy

**Options:**
1. Exact string matching (case-sensitive)
2. Case-insensitive matching
3. Regular expression matching
4. Fuzzy matching

**Choice:** Exact string matching (case-sensitive) (Option 1)

**Rationale:**
- User requirement is explicit: "精确匹配"
- Simplest and most predictable behavior
- Avoids unintended replacements
- Regex and fuzzy matching can be added later if needed

**Implementation:**
```javascript
function findTextInItems(items, searchText) {
  // Reconstruct text from fragmented items
  let fullText = '';
  let itemMap = [];

  items.forEach((item, index) => {
    const startPos = fullText.length;
    fullText += item.text;
    itemMap.push({ index, startPos, endPos: fullText.length });
  });

  // Find first occurrence
  const matchIndex = fullText.indexOf(searchText);
  if (matchIndex === -1) return null;

  // Map back to item indices
  const matchedItems = itemMap.filter(
    m => m.startPos <= matchIndex && m.endPos > matchIndex
  );

  return {
    matchIndex,
    items: matchedItems.map(m => items[m.index])
  };
}
```

**Trade-offs:**
- Pros: Simple, predictable, safe
- Cons: Cannot match variations (e.g., "Hello" won't match "hello")

---

### Decision 3: Text Covering Strategy

**Options:**
1. White rectangle covering (existing approach)
2. Attempt to delete original text from content stream
3. Transparent rectangle + text overlay
4. Create new page and replace

**Choice:** White rectangle covering (Option 1)

**Rationale:**
- Proven approach in existing first-line replacement功能
- Simple and reliable with `pdf-lib`
- Non-destructive (doesn't modify original content stream)
- Works with any PDF background color assumption (white)
- User explicitly requested: "使用白色矩形遮盖"

**Implementation:**
```javascript
// Calculate bounding box for matched text items
const bbox = calculateBoundingBox(matchedItems);

// Add padding for clean cover
const padding = 2;

page.drawRectangle({
  x: bbox.x - padding,
  y: bbox.y - padding,
  width: bbox.width + 2 * padding,
  height: bbox.height + 2 * padding,
  color: rgb(1, 1, 1),  // White
  borderWidth: 0
});
```

**Trade-offs:**
- Pros: Simple, reliable, non-destructive
- Cons: Visible on non-white backgrounds, doesn't work for transparent PDFs

---

### Decision 4: Multiple Matches Per Page Handling

**Options:**
1. Replace only the first match
2. Replace all matches
3. Let user configure (first/all/last)

**Choice:** Replace only the first match (Option 1)

**Rationale:**
- User requirement: "5 只替换第一个匹配项"
- Safer default behavior (avoids unintended mass replacements)
- User can provide multiple configuration entries for same page if needed
- Simpler implementation

**Implementation:**
```javascript
// In processing loop
for (const replacement of replacements) {
  const match = findTextInItems(pageItems, replacement.findContent);

  if (match) {
    // Cover and replace ONLY the first match
    coverAndReplaceText(page, match, replacement);
    // Do not continue searching for more matches
  }
}
```

**Trade-offs:**
- Pros: Safe, predictable, simple
- Cons: Users need multiple config entries for multiple replacements on same page

---

### Decision 5: Configuration Format

**Options:**
1. Array of replacement objects (user's format)
2. Object with page number keys
3. Separate function call for each replacement

**Choice:** Array of replacement objects (Option 1)

**Rationale:**
- Matches user's provided format exactly
- Easy to validate and iterate
- Supports any order of page processing
- JSON-compatible for external configuration files

**Implementation:**
```javascript
options.findAndReplace = {
  enabled: true,
  replacements: [
    {
      pageNumber: 1,
      findContent: "xxxx",
      replaceContent: "yyy",
      fontSize: 12,        // Optional
      fontPath: null       // Optional
    },
    {
      pageNumber: 2,
      findContent: "mmm",
      replaceContent: "nnn"
    }
  ]
}
```

**Validation:**
```javascript
function validateReplacement(repl, index, totalPages) {
  if (!repl.pageNumber || repl.pageNumber < 1 || repl.pageNumber > totalPages) {
    throw new Error(`配置项 ${index}: 页码无效 (${repl.pageNumber})`);
  }
  if (!repl.findContent || repl.findContent.trim() === '') {
    throw new Error(`配置项 ${index}: 查找内容不能为空`);
  }
  if (repl.replaceContent === undefined || repl.replaceContent === null) {
    throw new Error(`配置项 ${index}: 替换内容不能为空`);
  }
}
```

**Trade-offs:**
- Pros: Matches user expectation, flexible, extensible
- Cons: Requires validation for each entry

---

### Decision 6: Execution Order

**Options:**
1. Find/Replace → First Page → First Line → Icon
2. First Page → Find/Replace → First Line → Icon
3. First Page → First Line → Find/Replace → Icon

**Choice:** Find/Replace → First Page → First Line → Icon (Option 1)

**Rationale:**
- Find/Replace should happen on original PDF content before any modifications
- Text extraction works best on unmodified pages
- First page replacement might change text content
- First line replacement might affect search results
- Icons should always be on top (last operation)

**Implementation:**
```javascript
async function addIconToPdf(...) {
  // 1. Load PDF
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();

  // 2. Find and Replace (NEW - on original content)
  if (config.findAndReplace && config.findAndReplace.enabled) {
    await performFindAndReplace(pdfDoc, pages, config.findAndReplace);
  }

  // 3. Replace first page with image (existing)
  if (config.firstPageImagePath) {
    // ...
  }

  // 4. Replace first line from page 2 (existing)
  if (config.replaceFirstLineFromPage2) {
    // ...
  }

  // 5. Add icon to all pages (existing)
  // ...
}
```

**Trade-offs:**
- Pros: Clean separation, operates on original content
- Cons: Find/Replace won't see modified first page content

---

## Data Flow

```
User Configuration (JSON)
    ↓
Validation & Parsing
    ↓
Load PDF with pdf-lib
    ↓
Extract text with pdf-parse (custom pagerender)
    ↓
For each replacement in config:
    ├─ Locate target page
    ├─ Find text in page items (exact match)
    ├─ If found:
    │   ├─ Calculate bounding box
    │   ├─ Draw white rectangle (cover)
    │   └─ Draw replacement text
    └─ Log result (found/not found)
    ↓
Continue with existing operations:
    ├─ First page replacement
    ├─ First line replacement
    └─ Icon addition
    ↓
Save modified PDF
    ↓
Output file
```

---

## Key Components

### 1. Text Extraction Module

```javascript
async function extractTextWithPositions(pdfPath) {
  const dataBuffer = fs.readFileSync(pdfPath);

  const pageTexts = [];

  const options = {
    pagerender: async function(pageData) {
      const textContent = await pageData.getTextContent();
      const items = textContent.items.map(item => ({
        text: item.str,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width,
        height: item.height,
        fontName: item.fontName
      }));

      pageTexts.push(items);
      return '';  // We're collecting data, not rendering
    }
  };

  await pdf(dataBuffer, options);

  return pageTexts;  // Array of page item arrays
}
```

### 2. Text Finder Module

```javascript
function findTextInPage(pageItems, searchText) {
  // Concatenate all text items
  let fullText = '';
  const itemPositions = [];

  pageItems.forEach(item => {
    itemPositions.push({
      startIndex: fullText.length,
      endIndex: fullText.length + item.text.length,
      item: item
    });
    fullText += item.text;
  });

  // Find first occurrence
  const matchStart = fullText.indexOf(searchText);
  if (matchStart === -1) {
    return null;
  }

  const matchEnd = matchStart + searchText.length;

  // Find all items that overlap with match range
  const matchedItems = itemPositions
    .filter(pos =>
      (pos.startIndex < matchEnd && pos.endIndex > matchStart)
    )
    .map(pos => pos.item);

  return {
    text: searchText,
    items: matchedItems,
    startIndex: matchStart,
    endIndex: matchEnd
  };
}
```

### 3. Bounding Box Calculator

```javascript
function calculateBoundingBox(textItems) {
  if (!textItems || textItems.length === 0) {
    throw new Error('No text items provided');
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  textItems.forEach(item => {
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  });

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  };
}
```

### 4. Cover and Replace Module

```javascript
async function coverAndReplaceText(page, match, replacement, font) {
  const bbox = calculateBoundingBox(match.items);
  const padding = 2;

  // Draw white rectangle to cover
  page.drawRectangle({
    x: bbox.x - padding,
    y: bbox.y - padding,
    width: bbox.width + 2 * padding,
    height: bbox.height + 2 * padding,
    color: rgb(1, 1, 1),
    borderWidth: 0
  });

  // Draw replacement text
  const fontSize = replacement.fontSize || 12;
  page.drawText(replacement.replaceContent, {
    x: bbox.x,
    y: bbox.y,
    size: fontSize,
    font: font,
    color: rgb(0, 0, 0)
  });
}
```

---

## Error Handling Strategy

| Error Type | Handling | User Feedback |
|------------|----------|---------------|
| Invalid page number | Skip, log warning | "配置项 X: 页码 Y 超出范围 (PDF共N页)" |
| Empty findContent | Throw error during validation | "配置项 X: 查找内容不能为空" |
| Text not found | Skip, log warning | "第 X 页: 未找到文本 'Y'" |
| pdf-parse extraction failure | Throw error, stop | "PDF文本提取失败: [错误详情]" |
| Bounding box calculation failure | Skip, log error | "第 X 页: 无法计算文本边界" |
| Font loading failure | Fall back to Helvetica | "警告: 字体加载失败, 使用默认字体" |

---

## Performance Considerations

### Time Complexity
- Text extraction: O(P × I) where P = pages, I = average items per page
- Text search: O(P × R × I) where R = replacements
- Overall: O(P × R × I), typically 1-5 seconds for 8-page PDF with 5 replacements

### Space Complexity
- PDF in memory: O(S) where S = file size
- Text items: O(P × I × A) where A = average item size (~100 bytes)
- For 8-page PDF: ~1-2MB additional memory

### Optimization Strategies
1. **Lazy extraction**: Only extract text for pages specified in config
2. **Item caching**: Cache text items per page to avoid re-extraction
3. **Early exit**: Stop searching after first match found

---

## Testing Strategy

### Unit Tests
1. **Text extraction**
   - Test on single-page PDF
   - Test on multi-page PDF
   - Verify item positions accuracy

2. **Text finding**
   - Test exact match
   - Test no match
   - Test match at start/middle/end of page
   - Test multi-line text (fragmented items)

3. **Bounding box calculation**
   - Test single item
   - Test multiple items (horizontal)
   - Test multiple items (vertical)

### Integration Tests
1. **Single replacement**
   - Page 1, simple text
   - Page 5, complex text

2. **Multiple replacements**
   - Same page, different text
   - Different pages, same text

3. **Combined operations**
   - Find/Replace + First Page + Icon
   - Find/Replace + First Line + Icon
   - All features enabled

### Edge Cases
1. PDF with only 1 page
2. Empty search text (should fail validation)
3. Page number out of range
4. Text not found on specified page
5. Replace text longer than original (bounding box handling)

---

## Future Extensibility

### Potential Enhancements
1. **Replace all matches**: Add `replaceAll: true` option
2. **Case-insensitive search**: Add `caseSensitive: false` option
3. **Regular expression support**: Add `useRegex: true` option
4. **Text color configuration**: Add `textColor: {r, g, b}` option
5. **Background color configuration**: Add `coverColor: {r, g, b}` option
6. **Font style matching**: Auto-detect original font and match it
7. **Multi-line text replacement**: Support `\n` in replaceContent
8. **Page range support**: `pageRange: [1, 5]` instead of single page

### Architecture for Extensions
```javascript
options.findAndReplace = {
  enabled: true,
  mode: 'exact',  // future: 'regex', 'fuzzy', 'case-insensitive'
  replaceAll: false,  // future: true
  replacements: [
    {
      pageNumber: 1,  // future: pageRange: [1, 5]
      findContent: "xxxx",
      replaceContent: "yyy",
      options: {  // future: per-replacement options
        fontSize: 12,
        fontPath: null,
        textColor: {r: 0, g: 0, b: 0},
        coverColor: {r: 1, g: 1, b: 1}
      }
    }
  ]
}
```

---

## Integration with Existing Code

### Modified Functions
- `addIconToPdf()`: Add new `findAndReplace` processing step

### New Functions
- `extractTextWithPositions()`: Text extraction
- `findTextInPage()`: Text matching
- `calculateBoundingBox()`: Geometry calculation
- `coverAndReplaceText()`: Drawing operations
- `performFindAndReplace()`: Orchestration

### Unchanged Functions
- First page replacement logic
- First line replacement logic
- Icon addition logic
- PDF loading and saving

---

## Dependencies

- **pdf-parse**: v1.1.1 (existing)
- **pdf-lib**: v1.17.1 (existing)
- **fs**: Built-in Node.js module

No new dependencies required.
