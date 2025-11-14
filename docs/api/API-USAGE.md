# PDF API 使用文档

## 服务器信息

**基础 URL**: `http://localhost:3000`
**默认端口**: 3000 (可通过环境变量 `PORT` 配置)

## 启动服务器

```bash
# 方式1: 使用 npm start
npm start

# 方式2: 使用 npm run server
npm run server

# 方式3: 直接运行
node src/index.js
```

**环境变量配置**:
```bash
PORT=3000                    # 服务器端口
CORS_ORIGIN=*                # CORS 允许的来源
```

## API 端点

### 1. 健康检查

**端点**: `GET /`

**描述**: 检查服务器状态

**请求示例**:
```bash
curl http://localhost:3000/
```

**响应示例**:
```json
{
  "status": "ok",
  "message": "PDF API Server",
  "version": "1.0.0",
  "endpoints": {
    "health": "GET /",
    "process": "POST /api/pdf/process"
  }
}
```

---

### 2. 处理 PDF

**端点**: `POST /api/pdf/process`

**描述**: 处理 PDF 文件,添加图标、替换首页、替换文本等

**Content-Type**: `multipart/form-data`

#### 请求参数

| 字段名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| `inputPdf` | File | ✅ 是 | 输入的 PDF 文件 |
| `icon` | File | ✅ 是 | PNG/JPG 图标文件 |
| `firstPageImage` | File | ❌ 否 | PNG/JPG 首页替换图片 |
| `config` | JSON String | ❌ 否 | 配置参数 (JSON 字符串) |

#### 配置参数 (config)

```json
{
  "iconWidth": 10,              // 图标宽度(点),默认 10
  "iconHeight": 10,             // 图标高度(点),默认 10
  "margin": 10,                 // 图标边距(点),默认 10
  "replaceFirstLineFromPage2": {  // 第2页开始替换第一行文本
    "enabled": true,
    "text": "Hello World",
    "coverHeight": 30,
    "coverMargin": 10,
    "coverTopMargin": 10,
    "textX": 50,
    "textY": null,
    "fontSize": 12,
    "fontPath": null
  },
  "findAndReplace": {           // 查找并替换文本
    "enabled": true,
    "replacements": [
      {
        "pageNumber": 4,        // 页码(从1开始)
        "findContent": "旧文本",
        "replaceContent": "新文本",
        "fontSize": 12,
        "fontPath": "/path/to/font.ttf"
      }
    ]
  }
}
```

#### 成功响应

**状态码**: `200 OK`

**Content-Type**: `application/pdf`

**响应**: PDF 文件流

---

## 使用示例

### 示例 1: 基本图标添加

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./input.pdf" \
  -F "icon=@./icon.png" \
  -F 'config={"iconWidth":15,"iconHeight":15,"margin":10}' \
  -o output.pdf
```

### 示例 2: 添加图标 + 替换首页

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./input.pdf" \
  -F "icon=@./icon.png" \
  -F "firstPageImage=@./cover.png" \
  -F 'config={"iconWidth":10,"iconHeight":10}' \
  -o output.pdf
```

### 示例 3: 中文文本替换 (整行替换)

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./sample.pdf" \
  -F "icon=@./icon.png" \
  -F 'config={
    "iconWidth": 10,
    "iconHeight": 10,
    "findAndReplace": {
      "enabled": true,
      "replacements": [
        {
          "pageNumber": 4,
          "findContent": "情绪状态分布",
          "replaceContent": "新的标题",
          "fontSize": 12,
          "fontPath": "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
        }
      ]
    }
  }' \
  -o output.pdf
```

**注意**:
- 中文文本需要指定支持中文的字体 `fontPath`
- macOS 推荐使用: `/System/Library/Fonts/Supplemental/Arial Unicode.ttf`
- 查找替换会覆盖包含匹配文本的整行

### 示例 4: 第2页开始替换第一行

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./input.pdf" \
  -F "icon=@./icon.png" \
  -F 'config={
    "iconWidth": 10,
    "iconHeight": 10,
    "replaceFirstLineFromPage2": {
      "enabled": true,
      "text": "页眉文本",
      "coverHeight": 30,
      "coverMargin": 10,
      "coverTopMargin": 10,
      "textX": 50,
      "fontSize": 12
    }
  }' \
  -o output.pdf
```

### 示例 5: 组合所有功能

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./sample.pdf" \
  -F "icon=@./icon.png" \
  -F "firstPageImage=@./cover.png" \
  -F 'config={
    "iconWidth": 15,
    "iconHeight": 15,
    "margin": 10,
    "replaceFirstLineFromPage2": {
      "enabled": true,
      "text": "页眉文本",
      "fontSize": 12
    },
    "findAndReplace": {
      "enabled": true,
      "replacements": [
        {
          "pageNumber": 2,
          "findContent": "标题1",
          "replaceContent": "新标题1",
          "fontSize": 14
        },
        {
          "pageNumber": 3,
          "findContent": "标题2",
          "replaceContent": "新标题2",
          "fontSize": 12
        }
      ]
    }
  }' \
  -o output.pdf
```

---

## 错误响应

### 错误响应格式

所有错误响应都是 JSON 格式:

```json
{
  "success": false,
  "error": "错误描述",
  "code": "ERROR_CODE",
  "details": "详细信息(可选)"
}
```

### 常见错误

#### 1. 缺少必需文件 (400)

```json
{
  "success": false,
  "error": "Missing required file: inputPdf",
  "code": "MISSING_FILE"
}
```

**解决方法**: 确保请求包含 `inputPdf` 和 `icon` 字段

#### 2. 无效的文件类型 (400)

```json
{
  "success": false,
  "error": "Invalid file type for inputPdf: must be .pdf",
  "code": "INVALID_FILE_TYPE"
}
```

**解决方法**:
- `inputPdf` 必须是 `.pdf` 文件
- `icon` 和 `firstPageImage` 必须是 `.png`, `.jpg`, 或 `.jpeg` 文件

#### 3. 文件过大 (413)

```json
{
  "success": false,
  "error": "File too large (max 50MB)",
  "code": "FILE_TOO_LARGE"
}
```

**解决方法**: 单个文件最大 50MB

#### 4. 无效的 JSON 配置 (400)

```json
{
  "success": false,
  "error": "Invalid JSON in config parameter",
  "code": "INVALID_CONFIG",
  "details": "Unexpected token..."
}
```

**解决方法**: 检查 `config` 参数是否是有效的 JSON 字符串

#### 5. 参数验证失败 (400)

```json
{
  "success": false,
  "error": "iconWidth must be a positive number",
  "code": "INVALID_PARAMETER"
}
```

**解决方法**: 检查配置参数范围:
- `iconWidth`, `iconHeight` > 0
- `margin` >= 0
- `fontSize` 在 1-72 之间

#### 6. PDF 处理失败 (500)

```json
{
  "success": false,
  "error": "PDF processing failed",
  "code": "PROCESSING_ERROR",
  "details": "具体错误信息"
}
```

**解决方法**: 检查 PDF 文件是否损坏、是否加密等

---

## 测试工具

### 使用 curl

```bash
# 基本测试
curl -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./sample.pdf" \
  -F "icon=@./icon.png" \
  -o output.pdf

# 查看响应头
curl -I http://localhost:3000/

# 查看详细信息
curl -v -X POST http://localhost:3000/api/pdf/process \
  -F "inputPdf=@./sample.pdf" \
  -F "icon=@./icon.png"
```

### 使用 Postman

1. 创建新的 POST 请求: `http://localhost:3000/api/pdf/process`
2. 选择 Body → form-data
3. 添加文件字段:
   - `inputPdf` (File) → 选择 PDF 文件
   - `icon` (File) → 选择图标文件
   - `config` (Text) → 输入 JSON 配置
4. 点击 Send
5. 在 Response 中下载 PDF 文件

### 使用 JavaScript (fetch)

```javascript
async function processPdf(pdfFile, iconFile, config) {
  const formData = new FormData();
  formData.append('inputPdf', pdfFile);
  formData.append('icon', iconFile);
  formData.append('config', JSON.stringify(config));

  const response = await fetch('http://localhost:3000/api/pdf/process', {
    method: 'POST',
    body: formData
  });

  if (response.ok) {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'processed.pdf';
    a.click();
  } else {
    const error = await response.json();
    console.error('Error:', error);
  }
}
```

---

## 性能优化建议

1. **文件大小**: 尽量压缩 PDF 和图片文件,减少上传时间
2. **并发请求**: API 支持并发,但建议控制在 5 个以内避免内存占用过高
3. **超时设置**: 大文件处理可能需要较长时间,建议设置 60 秒以上的超时
4. **网络环境**: 本地部署建议使用内网或 localhost,避免公网传输大文件

## 部署建议

### 生产环境配置

```bash
# 设置端口
export PORT=8080

# 限制 CORS 来源
export CORS_ORIGIN=https://yourdomain.com

# 使用 PM2 管理进程
pm2 start src/index.js --name pdf-api

# 查看日志
pm2 logs pdf-api

# 重启服务
pm2 restart pdf-api
```

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }
}
```

---

## 常见问题

### Q1: 中文字符显示为乱码?

**A**: 需要指定支持中文的字体文件,在 `findAndReplace.replacements[].fontPath` 中设置:
```json
{
  "fontPath": "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
}
```

### Q2: 临时文件会自动删除吗?

**A**: 是的,所有临时文件在处理完成后会自动删除,包括:
- 上传的 PDF 文件
- 上传的图标文件
- 上传的首页图片
- 生成的输出 PDF 文件

### Q3: 如何处理加密的 PDF?

**A**: 当前版本不支持加密 PDF,请先解密后再上传。

### Q4: 可以批量处理多个 PDF 吗?

**A**: 当前版本只支持单个 PDF 处理,批量处理可以通过循环调用 API 实现。

### Q5: API 有速率限制吗?

**A**: 当前版本没有速率限制,但建议控制并发请求数量避免服务器过载。

---

## 技术支持

- 查看服务器日志排查问题
- 检查文件格式和大小
- 验证 JSON 配置格式
- 查看详细错误信息中的 `details` 字段

**服务器日志示例**:
```
[2025-11-11T02:55:37.907Z] POST /api/pdf/process - IP: ::ffff:127.0.0.1
[API] Processing PDF: uploads/1762829738897-sample.pdf
[API] Processing complete: uploads/processed-1762829738910.pdf
[Cleanup] Deleted: uploads/1762829738897-sample.pdf
[API] File sent successfully, cleanup complete
```
