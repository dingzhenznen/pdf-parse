# Design Document: Replace First Page with Image

## Context
当前 `pdf-add-icon.js` 模块支持在 PDF 每一页右上角添加图标。用户需要在此基础上增加将第一页内容完全替换为指定图片的功能,两个功能需要同时使用:先替换第一页,再在所有页(包括替换后的第一页)添加图标。

## Goals / Non-Goals

### Goals
- 扩展 `pdf-add-icon.js` 以支持第一页内容替换
- 完全清空第一页的原有内容
- 用 PNG 图片填充整个第一页
- 图片自动缩放以适配页面尺寸,保持宽高比
- 首页替换和图标添加功能可以同时使用
- 保持向后兼容(首页替换为可选功能)

### Non-Goals
- 不支持替换其他页(仅第一页)
- 不支持部分替换(必须完全替换)
- 不支持 JPG 格式(仅 PNG)
- 不支持自定义缩放模式(固定为保持宽高比的适配缩放)

## Decisions

### Decision 1: 扩展现有函数而非创建新模块

**方案**: 在 `addIconToPdf()` 函数中添加可选参数 `firstPageImagePath`

**理由**:
- 用户明确要求"在 pdf-add-icon.js 的基础上"扩展
- 两个功能需要同时使用,放在同一函数中可以保证执行顺序
- 避免代码重复(PDF 加载、保存逻辑可复用)
- 保持向后兼容:不提供 `firstPageImagePath` 时行为不变

**替代方案考虑**:
- **创建独立模块 `pdf-replace-first-page.js`**: 会导致用户需要手动协调两个模块的执行顺序,且代码重复
- **创建独立函数 `replaceFirstPage()`**: 用户仍需手动协调,不如集成在一起方便

### Decision 2: 第一页内容替换方式

**方案**: 使用 pdf-lib 的页面操作 API 清空并重绘第一页
1. 获取第一页的尺寸
2. 创建一个新的空白页
3. 将新页面插入到索引 0 位置
4. 删除原来的第一页(现在在索引 1)
5. 在新的第一页上绘制缩放后的图片

**理由**:
- pdf-lib 不提供直接清空页面内容的 API
- 替换页面是最干净的方式,避免残留原有内容
- 保证输出 PDF 的第一页只有图片内容

**替代方案考虑**:
- **直接在原页面上绘制白色矩形覆盖**: 可能无法完全覆盖复杂内容(如表单、注释)
- **删除原页面并添加新页面**: 本质与当前方案相同

### Decision 3: 图片缩放策略

**方案**: 保持宽高比的适配缩放(contain 模式)
- 计算图片和页面的宽高比
- 选择缩放比例以确保图片完整显示在页面内
- 图片居中显示

**计算公式**:
```javascript
const pageAspect = pageWidth / pageHeight;
const imageAspect = imageWidth / imageHeight;

let scaledWidth, scaledHeight, x, y;

if (imageAspect > pageAspect) {
    // 图片较宽,以页面宽度为准
    scaledWidth = pageWidth;
    scaledHeight = pageWidth / imageAspect;
    x = 0;
    y = (pageHeight - scaledHeight) / 2;
} else {
    // 图片较高,以页面高度为准
    scaledWidth = pageHeight * imageAspect;
    scaledHeight = pageHeight;
    x = (pageWidth - scaledWidth) / 2;
    y = 0;
}
```

**理由**:
- 保持图片完整性,不裁剪
- 自动适配不同尺寸的 PDF 页面
- 居中显示美观

### Decision 4: 执行顺序

**方案**: 先替换第一页,再添加图标

**流程**:
1. 加载 PDF 和图标图片
2. (可选)如果提供了 firstPageImagePath:
   - 加载首页替换图片
   - 替换第一页内容
3. 遍历所有页面(包括新的第一页)添加图标
4. 保存 PDF

**理由**:
- 符合逻辑顺序:先处理内容,再添加装饰
- 确保新的第一页也有图标
- 代码结构清晰

## Technical Implementation

### 函数签名更新

```javascript
async function addIconToPdf(
    inputPdfPath,
    iconPath,
    outputPdfPath,
    options = {}
) {
    // 新增 options 参数:
    // - firstPageImagePath: string (可选) - 首页替换图片路径
    // - iconWidth: number - 图标宽度
    // - iconHeight: number - 图标高度
    // - margin: number - 边距
}
```

### 核心实现步骤

1. **参数验证**: 检查 `firstPageImagePath` 是否提供且文件存在
2. **加载首页图片**: 使用 `pdfDoc.embedPng()` 嵌入图片
3. **获取图片尺寸**: 使用 `image.width` 和 `image.height`
4. **创建新页面**: 使用 `pdfDoc.addPage()` 创建与原第一页相同尺寸的空白页
5. **插入新页面**: 使用 `pdfDoc.insertPage(0, newPage)` 将新页面插入到开头
6. **删除原第一页**: 使用 `pdfDoc.removePage(1)` 删除现在在索引 1 的原第一页
7. **计算缩放**: 根据宽高比计算缩放尺寸和位置
8. **绘制图片**: 使用 `page.drawImage()` 在新第一页绘制缩放后的图片
9. **继续原有图标添加流程**

### 错误处理

- 首页图片文件不存在
- 首页图片不是有效的 PNG 格式
- 首页图片过大或损坏
- PDF 只有一页时的处理(仍然可以替换)

## Risks / Trade-offs

### 风险 1: 第一页的特殊属性可能丢失
- **风险**: 原第一页的书签、链接、表单等可能丢失
- **缓解**:
  - 在文档中明确说明此功能会完全替换第一页
  - 建议用户先备份原文件

### 风险 2: 图片尺寸过大可能影响性能
- **风险**: 大尺寸图片可能导致 PDF 文件过大或处理缓慢
- **缓解**:
  - 建议用户使用优化过的 PNG 图片
  - 在文档中说明推荐的图片尺寸(如 A4 尺寸 300dpi)

### 风险 3: 图片宽高比与页面不匹配时有留白
- **风险**: 图片周围可能有白色边距
- **缓解**:
  - 这是设计选择,保证图片完整显示
  - 在文档中说明缩放策略

## Migration Plan
向后兼容,无需迁移。现有代码不提供 `firstPageImagePath` 参数时行为不变。

## Open Questions
无。需求已明确。
