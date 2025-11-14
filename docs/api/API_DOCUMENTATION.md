# PDF API 服务器文档

## 概述

PDF API 服务器提供PDF处理功能，包括PDF处理、合并和图片插入功能。

## 基础信息

- **基础URL**: `http://localhost:3000`
- **版本**: 1.0.0
- **CORS**: 已启用（默认所有来源）

## 端点

### 1. 健康检查

#### GET /

获取服务器状态信息。

**响应示例**:
```json
{
  "status": "ok",
  "message": "PDF API Server",
  "version": "1.0.0",
  "endpoints": {
    "health": "GET /",
    "process": "POST /api/pdf/process",
    "merge": "POST /api/pdf/merge"
  }
}
```

### 2. PDF处理

#### POST /api/pdf/process

处理PDF文件，添加图标、可选的第一页替换和文本替换功能。

**请求体 (application/json)**:
```json
{
  "inputPdfUrl": "PDF文件URL (必需)",
  "config": "配置选项 (可选)"
}
```

**响应**:
- 成功: 返回处理后的PDF文件
- 失败: 返回错误信息JSON

**错误代码**:
- `MISSING_PARAMETER`: 缺少必需参数
- `FILE_NOT_FOUND`: 文件未找到
- `VALIDATION_ERROR`: 验证错误
- `PROCESSING_ERROR`: 处理错误

### 3. PDF合并

#### POST /api/pdf/merge

合并PDF文件或在指定位置插入图片页面。

**请求体 (application/json)**:
```json
{
  "inputPdfUrl": "输入PDF文件URL (必需)",
  "position": "插入位置 (必需)",
  "type": "类型 (必需)",
  "sourceUrl": "源PDF文件URL (PDF类型时必需)",
  "sourceUrls": ["源图片文件URL数组"] (图片类型时必需)
}
```

**参数说明**:

- `inputPdfUrl` (string, 必需): 输入PDF文件的URL
- `position` (number, 必需): 插入位置
  - `0`: 在开头插入
  - `-1`: 在结尾插入
  - `n` (正整数): 在第n页后插入
- `type` (string, 必需): 操作类型
  - `"pdf"`: 合并PDF文件
  - `"image"`: 插入图片页面
- `sourceUrl` (string, PDF类型时必需): 源PDF文件的URL
- `sourceUrls` (array, 图片类型时必需): 源图片文件的URL数组

**PDF合并示例**:
```json
{
  "inputPdfUrl": "http://example.com/input.pdf",
  "position": 1,
  "type": "pdf",
  "sourceUrl": "http://example.com/source.pdf"
}
```

**图片插入示例**:
```json
{
  "inputPdfUrl": "http://example.com/input.pdf",
  "position": 0,
  "type": "image",
  "sourceUrls": [
    "http://example.com/image1.jpg",
    "http://example.com/image2.png"
  ]
}
```

**响应**:
- 成功: 返回合并后的PDF文件
- 失败: 返回错误信息JSON

**错误代码**:
- `MISSING_PARAMETER`: 缺少必需参数
- `INVALID_TYPE`: 无效的type参数
- `INVALID_POSITION`: 无效的position参数
- `FILE_DOWNLOAD_ERROR`: 文件下载失败
- `INVALID_FILE_FORMAT`: 文件格式无效
- `VALIDATION_ERROR`: 参数验证失败
- `MERGE_PROCESSING_ERROR`: 合并处理错误

## 使用示例

### 使用curl测试PDF合并

```bash
# PDF合并
curl -X POST http://localhost:3000/api/pdf/merge \
  -H "Content-Type: application/json" \
  -d '{
    "inputPdfUrl": "http://localhost:3000/static/sample.pdf",
    "position": 0,
    "type": "pdf",
    "sourceUrl": "http://localhost:3000/static/sample.pdf"
  }' \
  --output merged.pdf

# 图片插入
curl -X POST http://localhost:3000/api/pdf/merge \
  -H "Content-Type: application/json" \
  -d '{
    "inputPdfUrl": "http://localhost:3000/static/sample.pdf",
    "position": 1,
    "type": "image",
    "sourceUrls": [
      "http://localhost:3000/static/1.jpg",
      "http://localhost:3000/static/2.jpg"
    ]
  }' \
  --output with_images.pdf
```

### 使用JavaScript

```javascript
// PDF合并
const mergeResponse = await fetch('http://localhost:3000/api/pdf/merge', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    inputPdfUrl: 'http://localhost:3000/static/sample.pdf',
    position: 0,
    type: 'pdf',
    sourceUrl: 'http://localhost:3000/static/sample.pdf'
  })
});

if (mergeResponse.ok) {
  const blob = await mergeResponse.blob();
  // 处理合并后的PDF文件
} else {
  const error = await mergeResponse.json();
  console.error('合并失败:', error);
}
```

## 支持的文件格式

### PDF文件
- 格式: PDF 1.0 - 2.0
- 最大大小: 50MB

### 图片文件
- 格式: PNG, JPEG, JPG
- 自动缩放以适应PDF页面

## 限制和注意事项

1. **文件大小限制**: 单个文件最大50MB
2. **下载超时**: 30秒
3. **临时文件**: 自动清理
4. **并发处理**: 支持多个并发请求
5. **URL重定向**: 支持HTTP/HTTPS重定向
6. **图片缩放**: 图片会自动缩放以适应PDF页面，保持宽高比

## 错误处理

所有错误响应都遵循统一格式：

```json
{
  "success": false,
  "error": "错误描述",
  "code": "错误代码",
  "details": "详细错误信息"
}
```

## 服务器配置

环境变量：
- `PORT`: 服务器端口 (默认: 3000)
- `CORS_ORIGIN`: CORS允许的来源 (默认: "*")

## 版本历史

- **v1.0.0**: 初始版本
  - PDF处理功能
  - PDF合并功能
  - 图片插入功能