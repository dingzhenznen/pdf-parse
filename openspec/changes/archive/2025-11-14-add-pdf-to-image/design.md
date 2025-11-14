## Context
项目需要新增 PDF 转图片功能，将整个 PDF（包含多页）合并为一张 PNG 图片，并控制输出文件大小不超过 10MB。项目已有 PDF 相关功能（pdf2md.js 使用 pdf-parse），需要选择合适的技术方案并保持代码风格一致。

## Goals / Non-Goals

### Goals
- 实现 PDF 转 PNG 单张图片的功能
- 支持多页 PDF 垂直拼接为一张图片
- 自动调整分辨率以控制文件大小在 10MB 以内
- 纯 JavaScript 实现，避免系统依赖
- 遵循项目现有代码风格和模块化模式

### Non-Goals
- 不支持其他图片格式（仅 PNG）
- 不支持每页单独输出为图片
- 不支持自定义水印或图片后处理
- 不提供 Web API，仅本地文件转换

## Decisions

### Decision 1: 使用 pdf-to-png-converter + sharp (实际实现)
**实际选择**:
- **pdf-to-png-converter**: 基于 pdfjs-dist 的便捷封装,直接将 PDF 页面转为 PNG Buffer
- **sharp**: 高性能图片处理库,用于合并多个 PNG 图片

**选择原因**:
- **纯 JavaScript 实现**: pdf-to-png-converter 基于 pdfjs-dist,无需系统依赖
- **简化开发**: 相比直接使用 pdfjs-dist + canvas,API 更简洁直观
- **避免构建问题**: 原计划的 canvas 包在 pnpm 环境下有构建脚本限制,pdf-to-png-converter 规避了这个问题
- **高性能图片处理**: sharp 用于图片合并,性能优于纯 canvas 方案

**原始计划 vs 实际实现**:
- 原计划: pdfjs-dist + canvas
- 实际实现: pdf-to-png-converter + sharp
- 变更原因: pnpm 的 enable-pre-post-scripts 限制导致 canvas 原生模块无法构建

**Alternatives considered**:
1. **pdf2pic**: 需要 GraphicsMagick 和 Ghostscript,增加部署复杂度
2. **pdf-poppler**: 需要系统安装 Poppler,与项目简洁性原则不符
3. **pdfjs-dist + canvas (原计划)**: canvas 需要原生编译,在 pnpm 环境下遇到构建限制

### Decision 2: 多页垂直拼接策略
**实现方式**:
1. 使用 pdf-to-png-converter 逐页渲染 PDF 为 PNG Buffer
2. 使用 sharp 获取每页的尺寸信息
3. 计算所有页面的总高度和最大宽度
4. 使用 sharp 的 composite 功能将所有页面垂直拼接到一个白色背景上
5. 导出为 PNG Buffer

**为什么垂直拼接**:
- 符合文档的自然阅读顺序
- 便于滚动浏览完整内容
- 实现简单且高效

### Decision 3: 文件大小控制策略
**实现逻辑**:
1. 初始使用默认 scale（2.0）渲染
2. 生成 PNG Buffer 并检查大小
3. 如果超过 10MB，降低 scale 并重新渲染
4. 迭代调整直到文件大小满足要求（最多 3 次尝试）

**权衡考虑**:
- **优先保证大小**: 宁愿降低分辨率也要确保文件不超过 10MB
- **避免无限循环**: 限制最多 3 次尝试，防止死循环
- **提供日志**: 输出实际使用的 scale 和最终文件大小，便于用户了解转换结果

### Decision 4: 模块化设计
**文件结构**:
- 创建独立的 `pdf2img.js` 模块
- 遵循现有模式：单文件模块、Promise-based、console 日志输出
- 输入/输出使用文件路径，与 pdf2md.js、html2md.js 保持一致

## Risks / Trade-offs

### Risk 1: 大文件 PDF 内存占用
**风险**: 渲染大型或多页 PDF 时，Canvas 可能占用大量内存，导致 Node.js 进程崩溃
**缓解措施**:
- 在文档中建议用于中小型 PDF（页数 < 50）
- 提供错误处理和友好提示
- 未来可考虑分批渲染或流式处理

### Risk 2: 文件大小控制可能降低图片质量
**风险**: 为了满足 10MB 限制，可能大幅降低分辨率，导致图片模糊
**缓解措施**:
- 输出当前使用的 scale 值，让用户了解实际质量
- 提供建议：如果图片过于模糊，用户可以手动调整代码中的 maxSize 参数
- 考虑添加最低 scale 限制（如 0.5），避免图片过于模糊

**实际表现**:
- 测试显示单页 PDF 使用 scale=2.0 生成的图片仅 12KB，远低于限制
- 对于大多数文档，默认 scale 已经足够

### Trade-off: 功能简洁 vs 可配置性
**当前选择**: 硬编码 10MB 限制和 PNG 格式，优先简洁性
**未来扩展**: 如有需求，可添加配置参数（格式、大小、质量等）

## Migration Plan

### 添加依赖
```bash
pnpm add pdf-to-png-converter sharp
```

**注意**: 原计划添加 `pdfjs-dist` 和 `canvas`,但实际使用 `pdf-to-png-converter`(内部依赖 pdfjs-dist) 和 `sharp` 替代。

### 兼容性
- 无需修改现有代码
- 新模块独立运行，不影响现有功能
- 保持项目现有的文件操作模式

### Rollback
如果功能有问题，可以：
1. 删除 `pdf2img.js` 文件
2. 从 `package.json` 移除 `pdf-to-png-converter` 和 `sharp` 依赖
3. 运行 `pnpm install` 清理依赖

## Open Questions

1. **是否需要支持自定义输出路径？**
   - 当前设计: 硬编码输出为 `output.png`
   - 建议: 先实现简单版本，后续根据需求扩展

2. **是否需要支持横向拼接或网格布局？**
   - 当前设计: 仅垂直拼接
   - 建议: 当前需求明确为单张图片，垂直拼接最简洁

3. **canvas 依赖在不同系统上的兼容性？**
   - 已解决: 使用 pdf-to-png-converter + sharp 替代,避免了 canvas 的原生编译问题
   - sharp 在 macOS/Linux/Windows 上都有预编译的二进制包,部署更简单
