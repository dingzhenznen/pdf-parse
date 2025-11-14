# Add Icon to PDF Proposal

## Why
用户需要在现有 PDF 文件的特定位置添加图标标识,用于文档标记、品牌识别或可视化标注。当前项目只支持 PDF 转换(PDF→Markdown, PDF→Image),缺少 PDF 编辑能力。

## What Changes
- 新增 PDF 编辑能力,支持在 PDF 文件上叠加图标
- 支持 PNG 格式图标的添加
- 支持将图标放置在页面右上角位置
- 支持图标尺寸自定义(默认 10px × 10px)
- 输出修改后的 PDF 文件

## Impact
- 新增规格: `specs/pdf-editing` - 定义 PDF 编辑相关需求
- 新增代码文件: `pdf-add-icon.js` - 实现图标添加功能
- 新增依赖: 需要 PDF 编辑库(如 pdf-lib)来支持 PDF 修改操作
- 影响的系统组件: 文档处理工具集(word2html 项目)
- 不影响现有 PDF 转换功能(pdf2md.js, pdf2img.js)
