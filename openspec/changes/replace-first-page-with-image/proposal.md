# Replace First Page with Image Proposal

## Why
用户需要在使用 `pdf-add-icon.js` 添加图标的同时,将 PDF 的第一页内容完全替换为指定的图片。这在制作封面、品牌化文档、或创建自定义首页等场景中非常有用。当前 `pdf-add-icon.js` 只能在现有内容上叠加图标,无法替换页面内容。

## What Changes
- 扩展 `pdf-add-icon.js` 功能,支持第一页内容替换
- 支持将第一页的所有原有内容清空
- 支持用 PNG 图片完全替换第一页
- 图片自动缩放以适配第一页尺寸,保持宽高比
- 与图标添加功能同时使用(先替换第一页,再在所有页添加图标)
- 输出修改后的 PDF 文件

## Impact
- 修改规格: `specs/pdf-editing` - 在现有 Icon Overlay 基础上添加首页替换需求
- 修改代码文件: `pdf-add-icon.js` - 扩展函数以支持首页替换选项
- 不新增依赖(复用 pdf-lib)
- 影响的系统组件: PDF 编辑模块(pdf-add-icon.js)
- 向后兼容:保持原有图标添加功能不变,首页替换为可选功能
