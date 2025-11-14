# pdf-merge Specification

## Purpose
TBD - created by archiving change add-pdf-merge. Update Purpose after archive.
## Requirements
### Requirement: PDF 合并API端点
系统 SHALL提供POST端点 `/api/pdf/merge`，接受PDF合并参数并返回合并后的PDF文件。

#### Scenario: 在开头合并PDF（位置0）
- **当** 向 `/api/pdf/merge` 发送POST请求，包含 `inputPdfUrl`、`position: 0`、`type: "pdf"` 和 `sourceUrl`
- **给定** `inputPdfUrl` 指向有效的PDF文件
- **并且** `sourceUrl` 指向另一个有效的PDF文件
- **那么** 系统 SHALL下载两个PDF文件
- **并且** 将源PDF的所有页面插入到输入PDF的开头
- **并且** 返回合并后的PDF作为可下载文件
- **并且** 保持原始页面顺序（源PDF页面在前，然后是输入PDF页面）

#### Scenario: 在结尾合并PDF（位置-1或大于页数）
- **当** 向 `/api/pdf/merge` 发送POST请求，包含 `inputPdfUrl`、`position: -1`、`type: "pdf"` 和 `sourceUrl`
- **给定** `inputPdfUrl` 指向有效的PDF文件
- **并且** `sourceUrl` 指向另一个有效的PDF文件
- **那么** 系统 SHALL下载两个PDF文件
- **并且** 将源PDF的所有页面追加到输入PDF的末尾
- **并且** 返回合并后的PDF作为可下载文件
- **并且** 保持原始页面顺序（输入PDF页面在前，然后是源PDF页面）

#### Scenario: 插入图片作为新页面
- **当** 向 `/api/pdf/merge` 发送POST请求，包含 `inputPdfUrl`、`position`、`type: "image"` 和 `sourceUrls`
- **给定** `inputPdfUrl` 指向有效的PDF文件
- **并且** `sourceUrls` 是有效图片URL数组（PNG、JPEG）
- **那么** 系统 SHALL下载输入PDF和所有图片
- **并且** 将每张图片转换为PDF页面
- **并且** 在指定位置插入图片页面
- **并且** 返回合并后的PDF作为可下载文件
- **并且** 保持数组中提供的图片顺序

#### Scenario: 位置验证
- **当** `position` 参数不是0、-1或正整数
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含指示有效位置值的错误消息

#### Scenario: 类型验证
- **当** `type` 参数不是"pdf"或"image"
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含指示有效类型值的错误消息

### Requirement: 源URL验证
系统 SHALL在处理合并操作之前验证所有源URL。

#### Scenario: PDF URL验证
- **当** `type: "pdf"` 且 `sourceUrl` 缺失或无效
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含指示PDF类型需要源URL的错误消息

#### Scenario: 图片URL验证
- **当** `type: "image"` 且 `sourceUrls` 缺失、为空或不是数组
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含指示图片类型需要源URL数组的错误消息

#### Scenario: URL可访问性检查
- **当** 任何提供的URL（输入或源）不可访问
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含指示哪个URL无法访问的错误消息

### Requirement: 文件下载和处理
系统 SHALL从URL下载文件并为合并操作处理它们。

#### Scenario: PDF文件下载
- **当** 从URL下载PDF文件时
- **那么** 系统 SHALL使用适当的HTTP/HTTPS协议
- **并且** 自动处理重定向
- **并且** 验证下载的文件是有效的PDF格式
- **并且** 用唯一名称临时存储文件

#### Scenario: 图片文件下载
- **当** 从URL下载图片文件时
- **那么** 系统 SHALL支持PNG和JPEG格式
- **并且** 验证下载的文件是有效的图片格式
- **并且** 用唯一名称临时存储文件

#### Scenario: 临时文件管理
- **当** 处理完成（成功或失败）时
- **那么** 系统 SHALL清理所有临时下载的文件
- **并且** 在下载响应后清理合并的输出文件
- **并且** 记录清理操作用于调试

### Requirement: PDF页面合并逻辑
系统 SHALL实现强大的PDF合并算法来合并来自多个源的页面。

#### Scenario: PDF到PDF合并
- **当** 从源PDF合并PDF页面时
- **那么** 系统 SHALL保留原始页面尺寸
- **并且** 保持内容质量和格式
- **并且** 通过保持原始尺寸处理不同的页面大小
- **并且** 如果存在，复制所有表单字段和注释

#### Scenario: 图片到PDF转换
- **当** 将图片转换为PDF页面时
- **那么** 系统 SHALL创建具有图片尺寸的PDF页面
- **并且** 保持图片分辨率和质量
- **并且** 对于非常大或非常小的图片使用标准页面尺寸（A4）
- **并且** 使用标准页面尺寸时在页面上居中图片

#### Scenario: 页面位置计算
- **当** 计算插入位置时
- **那么** 对于 `position: 0`，在最开始插入
- **并且** 对于 `position: -1`，在最末尾插入
- **并且** 对于正整数，在指定页码后插入（基于0）
- **并且** 对于大于页数的位置，视为末尾插入

### Requirement: 错误处理和响应格式
系统 SHALL提供遵循现有API模式的全面错误处理。

#### Scenario: 合并处理错误
- **当** 由于文件损坏或处理错误导致PDF合并失败时
- **那么** 系统 SHALL返回HTTP 500内部服务器错误
- **并且** 包含success: false的JSON响应
- **并且** 包含错误代码："MERGE_PROCESSING_ERROR"
- **并且** 包含清理过的错误详情

#### Scenario: 成功合并响应
- **当** PDF合并操作成功完成时
- **那么** 系统 SHALL返回合并后的PDF文件
- **并且** 将Content-Type设置为"application/pdf"
- **并且** 将Content-Disposition设置为建议的文件名
- **并且** 包含适当的缓存头

#### Scenario: 请求验证错误
- **当** 请求参数无效或缺失时
- **那么** 系统 SHALL返回HTTP 400错误请求
- **并且** 包含success: false的JSON响应
- **并且** 包含特定错误代码："MISSING_PARAMETER"、"INVALID_TYPE"、"INVALID_POSITION"

