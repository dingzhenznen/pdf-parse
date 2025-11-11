# Design Document: Add Icon to PDF

## Context
当前项目已经具备 PDF 转换能力(PDF→Markdown, PDF→Image),但缺少 PDF 编辑能力。用户需要在现有 PDF 文件的右上角添加 PNG 图标,这需要引入 PDF 编辑能力而不是转换能力。

## Goals / Non-Goals

### Goals
- 在现有 PDF 文件的每一页右上角添加图标
- 支持 PNG 格式图标
- 支持自定义图标尺寸(默认 10px × 10px)
- 输出新的 PDF 文件,保留原文件不变
- 与项目现有模式保持一致(单文件模块、Promise-based 异步操作)

### Non-Goals
- 不支持其他图片格式(JPG/SVG 等)的初始版本
- 不支持图标位置的完全自定义(仅支持右上角)
- 不支持图标透明度调整(使用原图透明度)
- 不支持批量处理多个 PDF 文件(后续扩展)

## Decisions

### Decision 1: 选择 pdf-lib 作为 PDF 编辑库

**理由**:
- **pdf-lib** (https://pdf-lib.js.org/) 是纯 JavaScript 实现,无需外部二进制依赖
- 支持在 Node.js 环境运行,与项目技术栈一致
- 提供完整的 PDF 编辑能力(创建、修改、合并 PDF)
- 支持图片嵌入(PNG、JPG)
- 活跃维护,社区支持良好
- MIT 许可证,无授权限制

**替代方案考虑**:
1. **PDFKit**: 主要用于创建 PDF,不适合编辑现有 PDF
2. **Hummus (muhammara)**: 功能强大但 API 复杂,需要 C++ 绑定
3. **pdf.js (mozilla)**: 主要用于渲染和解析,不支持编辑

### Decision 2: 图标位置计算方式

**方案**: 基于页面尺寸动态计算右上角位置
- 读取每页的宽度和高度
- 计算位置: `x = pageWidth - iconWidth - margin`, `y = pageHeight - iconHeight - margin`
- 默认边距 margin = 10px

**理由**:
- 不同 PDF 页面尺寸可能不同,需要动态适配
- 提供边距保证图标不会被裁剪
- 保持视觉一致性

### Decision 3: 模块设计

**方案**: 创建 `pdf-add-icon.js` 单文件模块

**结构**:
```javascript
// 主函数
async function addIconToPdf(inputPdfPath, iconPath, outputPdfPath, options)

// 配置选项
options = {
  iconWidth: 10,     // 图标宽度(px)
  iconHeight: 10,    // 图标高度(px)
  margin: 10,        // 边距(px)
  position: 'top-right'  // 位置(固定为右上角)
}
```

**理由**:
- 遵循项目现有模式(pdf2md.js, pdf2img.js)
- 单文件模块易于维护和理解
- Promise-based 异步操作与项目一致
- 提供清晰的错误处理

## Technical Implementation

### 核心流程
1. **加载现有 PDF**: 使用 `pdf-lib.PDFDocument.load()` 加载输入 PDF
2. **加载图标图片**: 使用 `fs.readFileSync()` 读取 PNG 图标
3. **嵌入图标**: 使用 `pdfDoc.embedPng()` 将图标嵌入 PDF
4. **遍历所有页面**: 对每一页执行图标添加操作
5. **计算位置**: 根据页面尺寸计算右上角坐标
6. **绘制图标**: 使用 `page.drawImage()` 在指定位置绘制图标
7. **保存 PDF**: 使用 `pdfDoc.save()` 生成新的 PDF 文件

### 错误处理
- PDF 文件不存在或无法读取
- 图标文件不存在或格式错误
- PDF 文件损坏或受密码保护
- 图标尺寸无效(负数或过大)
- 文件写入权限错误

### 依赖管理
```json
{
  "pdf-lib": "^1.17.1"
}
```

## Risks / Trade-offs

### 风险 1: PDF 文件大小增加
- **风险**: 嵌入图标会增加 PDF 文件大小
- **缓解**:
  - 使用小尺寸图标(10×10px)
  - 建议用户使用优化过的 PNG 图标
  - pdf-lib 会自动复用嵌入的图片,多页添加不会重复嵌入

### 风险 2: 某些 PDF 可能不兼容
- **风险**: 某些特殊格式或受保护的 PDF 可能无法编辑
- **缓解**:
  - 提供清晰的错误提示
  - 在文档中说明支持的 PDF 类型
  - 建议用户先测试样本文件

### 风险 3: 图标可能遮挡内容
- **风险**: 右上角图标可能覆盖原有内容
- **缓解**:
  - 使用较小的图标尺寸(10×10px)
  - 提供边距配置选项
  - 在文档中说明使用场景和注意事项

## Migration Plan
无需迁移,这是全新功能。

## Open Questions
1. 是否需要支持仅在首页添加图标?(当前设计为所有页面)
   - **决策**: 初始版本支持所有页面,后续可扩展支持页面范围选项
2. 是否需要支持其他位置(左上角、左下角等)?
   - **决策**: 初始版本仅支持右上角,保持简单;后续可扩展 position 选项
3. 图标尺寸单位是像素还是 PDF 点(points)?
   - **决策**: 使用 PDF 点(1 point ≈ 1/72 inch),与 pdf-lib API 一致
