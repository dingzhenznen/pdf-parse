# Design: Replace First Line Text from Page 2 Onwards

## Overview
This design extends the `pdf-add-icon.js` module to support identifying and replacing the first line of text on pages 2 onwards, while preserving all other page content including the first-page image replacement and icon overlay features.

## Architecture Decisions

### Decision 1: Extend Existing Module vs Create New Module
**Options:**
1. Extend `pdf-add-icon.js` with first-line text replacement capability
2. Create separate `pdf-replace-text.js` module
3. Create a unified `pdf-processor.js` that orchestrates all operations

**Choice:** Extend `pdf-add-icon.js` (Option 1)

**Rationale:**
- 所有操作都针对同一个 PDF 文件,合并到一个模块避免重复的文件加载和保存
- 用户体验更好,一次调用完成所有处理
- 保持与现有功能(首页替换、图标添加)的紧密集成
- 执行顺序更容易控制(第一页替换 → 第一行替换 → 图标添加)

**Trade-offs:**
- 模块职责增加,但通过清晰的可选参数控制,不影响单一职责原则
- 文件大小增加,但仍在可维护范围内(预计 350 行左右)

---

### Decision 2: First Line Identification Strategy
**Options:**
1. 使用 pdf-parse 提取文本并识别第一行
2. 使用 pdf-lib 的内容流解析识别文本位置
3. 使用固定的遮盖区域(假设第一行总在某个位置)
4. 使用 pdfjs-dist 库进行文本提取和位置识别

**Choice:** 使用固定遮盖区域 (Option 3)

**Rationale:**
- pdf-lib 不提供文本提取和位置识别 API
- pdf-parse 可以提取文本,但位置信息有限,且增加依赖复杂度
- 考虑到 PDF 的复杂性,使用**固定遮盖区域**(页面顶部一定高度)最可靠
- 可以让用户配置遮盖区域的高度和位置,灵活适配不同 PDF

**Implementation Details:**
```javascript
options.replaceFirstLineFromPage2 = {
    enabled: true,
    text: 'Hello World',
    coverHeight: 30,        // 遮盖区域高度(从页面顶部,单位:点)
    coverMargin: 10,        // 遮盖区域左右边距
    coverTopMargin: 10,     // 遮盖区域距页面顶部的距离
    textX: 50,              // 新文本 X 坐标
    textY: null,            // 新文本 Y 坐标(null = 自动计算)
    fontSize: 12,
    fontPath: null          // 可选自定义字体
}
```

**Trade-offs:**
- 固定区域可能不精确(如果第一行文本位置异常)
- 但实现简单可靠,用户可以调整参数适配不同 PDF
- 不需要额外的文本解析依赖

---

### Decision 3: Text Covering Strategy
**Options:**
1. 绘制白色矩形遮盖原文本
2. 尝试删除原文本内容
3. 使用透明矩形并依赖文本覆盖

**Choice:** 绘制白色矩形遮盖原文本 (Option 1)

**Rationale:**
- pdf-lib 支持绘制矩形,API 简单直接
- 白色矩形可以完全遮盖任何颜色的文本
- 不破坏 PDF 原有结构,保留其他内容
- 用户明确要求使用白色矩形遮盖

**Implementation:**
```javascript
page.drawRectangle({
    x: coverMargin,
    y: page.getHeight() - coverHeight - coverTopMargin,
    width: page.getWidth() - 2 * coverMargin,
    height: coverHeight,
    color: rgb(1, 1, 1),  // 白色
    borderWidth: 0
});
```

**Trade-offs:**
- 如果 PDF 背景不是白色,会看出矩形遮盖痕迹
- 但对于标准白色背景 PDF 效果完美

---

### Decision 4: Execution Order
**Options:**
1. 图标 → 第一页替换 → 第一行替换
2. 第一页替换 → 图标 → 第一行替换
3. 第一页替换 → 第一行替换 → 图标

**Choice:** 第一页替换 → 第一行替换 → 图标 (Option 3)

**Rationale:**
- 符合用户明确要求:"先替换再添加"
- 确保图标出现在所有内容(包括遮盖和新文本)之上
- 页面内容修改先完成,然后统一添加图标,逻辑清晰
- 与现有代码结构一致(首页替换在图标添加之前)

**Implementation:**
```javascript
async function addIconToPdf(...) {
    // 1. Load PDF
    // 2. Replace first page with image (if configured)
    // 3. Replace first line from page 2+ (if configured)
    //    - Draw white rectangle to cover
    //    - Draw new text
    // 4. Add icon to all pages
    // 5. Save PDF
}
```

---

### Decision 5: Font Handling for "Hello World"
**Options:**
1. 使用 pdf-lib 内置字体(Helvetica, Times-Roman 等)
2. 嵌入外部字体文件
3. 提供可选配置,默认使用内置字体

**Choice:** 提供可选配置,默认使用内置字体 (Option 3)

**Rationale:**
- "Hello World" 是纯英文,pdf-lib 内置字体完全支持
- 内置字体不增加文件大小
- 如果用户需要中文或特殊字符,可以提供外部字体路径
- 实现灵活性最好

**Implementation:**
- 默认使用 `StandardFonts.Helvetica`
- 如果用户提供 `fontPath`,则嵌入自定义字体
- 添加字体加载错误处理

**Trade-offs:**
- 需要处理两种字体加载方式,但代码逻辑清晰

---

## Data Flow

```
Input PDF
    ↓
Load with pdf-lib
    ↓
[Optional] Replace page 1 with image
    ↓
[Optional] For pages 2 to N:
    - Get page dimensions
    - Draw white rectangle at top (cover first line area)
    - Draw "Hello World" text on rectangle
    ↓
For all pages:
    - Add icon to top-right corner
    ↓
Save modified PDF
    ↓
Output PDF
```

## Error Handling Strategy
1. **遮盖区域配置无效**: 验证 coverHeight > 0, coverMargin >= 0
2. **文本位置超出页面**: 检查 textX, textY 在页面范围内
3. **字体加载失败**: 提供清晰的错误消息,降级到内置字体
4. **页面数量不足**: 如果 PDF 只有1页,跳过第一行替换操作
5. **矩形绘制失败**: 捕获绘制错误,提供调试信息

## Performance Considerations
- **时间复杂度**: O(n) 其中 n 为页面数量
- **空间复杂度**: 内存中同时存在原 PDF 和修改后的 PDF
- **优化策略**:
  - 矩形和文本绘制是轻量级操作,性能影响小
  - 不需要解析复杂的文本结构,性能优于完全提取文本
  - 对于大型 PDF(>50页),添加进度提示

## Testing Strategy
1. **单元测试场景**:
   - 仅第一行替换,不替换首页,不添加图标
   - 第一行替换 + 首页替换
   - 第一行替换 + 图标添加
   - 第一行替换 + 首页替换 + 图标添加(完整流程)
2. **边界测试**:
   - 单页 PDF(无第2页)
   - 双页 PDF
   - 多页 PDF(8+ 页)
3. **视觉测试**:
   - 验证白色矩形完全遮盖第一行区域
   - 验证新文本位置正确
   - 验证其他内容未受影响
4. **错误测试**:
   - 无效的遮盖区域参数
   - 无效的文本位置
   - 字体文件不存在(如果提供)

## Future Extensibility
- 支持自定义遮盖颜色(不仅是白色)
- 支持智能识别第一行文本的实际位置和高度
- 支持替换特定行(不仅是第一行)
- 支持多行文本替换
- 支持正则表达式匹配和替换
- 支持保留原第一行的字体样式
