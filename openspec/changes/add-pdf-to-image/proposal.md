## Why
项目当前支持 Word 转 HTML、HTML 转 Markdown、PDF 转 Markdown 等文档转换功能，但缺少 PDF 转图片的能力。PDF 转图片功能在文档预览、缩略图生成、文档归档等场景中非常实用。

## What Changes
- 新增 PDF 转 PNG 图片功能
- 支持将整个 PDF（多页）合并为一张 PNG 图片
- 自动控制输出图片大小不超过 10MB
- 采用纯 JavaScript 实现，无需系统依赖（使用 pdf-to-png-converter + sharp）
- 创建独立的 pdf2img.js 模块，遵循项目现有代码风格

## Impact
- Affected specs: 新增 `pdf-to-image` capability
- Affected code:
  - 新增 `pdf2img.js` 文件
  - 更新 `package.json` 添加依赖 `pdf-to-png-converter` 和 `sharp`
  - 创建 `.npmrc` 配置文件(enable-pre-post-scripts)
  - 无需修改现有代码，保持向后兼容

## Implementation Notes
- 原计划使用 `pdfjs-dist + canvas`,实际使用 `pdf-to-png-converter + sharp`
- 原因: pnpm 环境下 canvas 包的构建脚本受限,新方案避免了原生编译问题
- 功能完全实现,测试通过(sample.pdf → output.png, 12KB)
