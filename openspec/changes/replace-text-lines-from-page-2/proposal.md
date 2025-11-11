# Proposal: Replace First Line Text from Page 2 Onwards

## Problem Statement
用户需要在处理 PDF 时,对第2页及之后的所有页面的第一行文本进行替换。具体需求是:
1. 第1页保持原有的"图片替换"功能(如果配置了 firstPageImagePath)
2. 从第2页开始,**仅替换每页的第一行文本**为 "Hello World"
3. **保留**页面上的其他所有内容(其他文本行、图片、表格等)
4. 最后在所有页面(包括第1页和修改后的其他页)添加右上角图标

This addresses the need for first-line text replacement across PDF pages while maintaining the existing first-page image replacement and icon overlay features, and preserving all other page content.

## Proposed Changes
1. 扩展 `pdf-add-icon.js` 中的 `addIconToPdf()` 函数,添加新的配置选项 `replaceFirstLineFromPage2`
2. 实现第一行文本区域识别和替换功能
3. 使用**白色矩形遮盖**第一行文本区域(而非删除整个页面内容)
4. 在遮盖区域上使用 `drawText()` 方法绘制 "Hello World"
5. 确保执行顺序: 第一页图片替换 → 其他页第一行替换 → 所有页添加图标

## Impact Assessment
- **Code Changes**: 修改 `pdf-add-icon.js` 文件,添加约 150 行新代码
- **Dependencies**: 需要添加 `pdf-parse` 用于提取文本位置信息
- **Backward Compatibility**: 向后兼容,新功能通过可选参数启用
- **Performance**: 需要解析每页文本内容,对大型 PDF 处理时间会增加
- **User Impact**: 提供灵活的 PDF 第一行文本替换能力,同时保留其他内容

## Alternatives Considered
1. **完全清空页面重建**: 考虑清空整个页面并重写所有内容,但这会丢失其他有用信息
2. **使用 PDF 内容流编辑**: 直接修改 PDF 内容流删除第一行文本,但实现极其复杂且容易破坏 PDF 结构
3. **使用第三方 PDF 编辑库**: 考虑使用商业 PDF 库,但增加了项目依赖和成本
4. **白色矩形遮盖方案**(选择): 简单可靠,保留其他内容,且不破坏 PDF 结构

## Success Criteria
- ✅ 能够准确识别每页(从第2页开始)的第一行文本位置
- ✅ 能够用白色矩形完全遮盖第一行文本
- ✅ 能够在遮盖区域写入 "Hello World" 文本
- ✅ 保留页面其他所有内容(其他文本、图片、表格等)
- ✅ 与现有的第一页图片替换功能完美配合
- ✅ 与图标添加功能完美配合
- ✅ 支持自定义替换文本、字体大小、遮盖区域等
- ✅ 完整的错误处理和用户反馈
- ✅ 向后兼容,不影响仅使用图标或首页替换的用户

## Related Issues/Changes
- Builds on: `replace-first-page-with-image` (首页图片替换功能)
- Builds on: `add-icon-to-pdf` (图标添加功能)
- Related: `pdf-extract-content.js` (可用于提取原有文本内容以供参考)
