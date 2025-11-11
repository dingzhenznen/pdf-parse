# API 简化版使用文档

## ✨ 新版 API 特性

**简化配置**: 只需提供 PDF 链接,其他配置全部使用默认值!

### 默认配置

- **图标**: 使用 `src/assets/icon.png` (10×10点,右上角边距10点)
- **首页替换**: 如果存在 `src/assets/first-page.png`,自动替换第一页
- **第2页开始第一行**: 自动替换为 "Hello World"
- **第4页文本替换**: 自动查找并替换 "情绪状态分布"(使用中文字体)

## 📡 API 端点

### POST /api/pdf/process

**请求方式**: JSON (application/json)

**请求参数**:
```json
{
  "inputPdfUrl": "http://your-pdf-url.com/file.pdf"
}
```

**响应**: 处理后的 PDF 文件流

## 🚀 使用示例

### 示例 1: 使用在线 PDF

```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -H "Content-Type: application/json" \
  -d '{"inputPdfUrl": "https://example.com/document.pdf"}' \
  -o output.pdf
```

### 示例 2: 使用本地静态文件

1. 将 PDF 放入 `public/` 目录:
```bash
cp your-file.pdf public/
```

2. 调用 API:
```bash
curl -X POST http://localhost:3000/api/pdf/process \
  -H "Content-Type: application/json" \
  -d '{"inputPdfUrl": "http://localhost:3000/static/your-file.pdf"}' \
  -o output.pdf
```

### 示例 3: JavaScript (fetch)

```javascript
async function processPdf(pdfUrl) {
  const response = await fetch('http://localhost:3000/api/pdf/process', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      inputPdfUrl: pdfUrl
    })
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

// 使用示例
processPdf('http://localhost:3000/static/sample.pdf');
```

### 示例 4: Python (requests)

```python
import requests

response = requests.post(
    'http://localhost:3000/api/pdf/process',
    json={'inputPdfUrl': 'http://localhost:3000/static/sample.pdf'}
)

if response.status_code == 200:
    with open('output.pdf', 'wb') as f:
        f.write(response.content)
    print('PDF processed successfully!')
else:
    print('Error:', response.json())
```

## 📋 默认处理内容

当您调用 API 时,系统会自动执行:

1. ✅ **下载 PDF**: 从提供的 URL 下载 PDF 文件
2. ✅ **替换首页** (可选): 如果存在 `src/assets/first-page.png`,自动替换第一页
3. ✅ **添加图标**: 在每页右上角添加 10×10 的图标 (`src/assets/icon.png`)
4. ✅ **替换第一行**: 从第2页开始,每页第一行替换为 "Hello World"
5. ✅ **文本替换**: 在第4页查找 "情绪状态分布" 并替换(整行覆盖)
6. ✅ **返回处理后的 PDF**: 自动下载

## 🔧 默认配置详情

```javascript
{
  // 图标配置
  iconWidth: 10,          // 图标宽度 10点
  iconHeight: 10,         // 图标高度 10点
  margin: 10,             // 右上角边距 10点
  iconPath: 'src/assets/icon.png',  // 使用默认图标

  // 首页替换(可选,检测文件存在性)
  firstPageImagePath: 'src/assets/first-page.png',  // 存在则替换,不存在则跳过

  // 第一行替换(从第2页开始)
  replaceFirstLineFromPage2: {
    enabled: true,
    text: 'Hello World',  // 替换文本
    coverHeight: 30,
    coverMargin: 10,
    coverTopMargin: 10,
    textX: 50,
    textY: null,          // 自动计算
    fontSize: 12,
    fontPath: null        // 使用默认字体
  },

  // 查找替换
  findAndReplace: {
    enabled: true,
    replacements: [
      {
        pageNumber: 4,     // 第4页
        findContent: '情绪状态分布',    // 查找的文本
        replaceContent: '情绪状态分布',  // 替换后的文本
        fontSize: 12,
        fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'  // 中文字体
      }
    ]
  }
}
```

## 🌐 静态文件服务

您可以将 PDF 文件放入 `public/` 目录,通过 `/static/` 路径访问:

```bash
# 文件路径: public/sample.pdf
# 访问 URL: http://localhost:3000/static/sample.pdf

# 示例:
curl -X POST http://localhost:3000/api/pdf/process \
  -H "Content-Type: application/json" \
  -d '{"inputPdfUrl": "http://localhost:3000/static/sample.pdf"}' \
  -o output.pdf
```

## ❌ 错误响应

### 缺少 URL 参数

```json
{
  "success": false,
  "error": "Missing required parameter: inputPdfUrl",
  "code": "MISSING_PARAMETER"
}
```

**HTTP 状态码**: 400

### PDF 下载失败

```json
{
  "success": false,
  "error": "PDF processing failed",
  "code": "PROCESSING_ERROR",
  "details": "Failed to download PDF: HTTP 404"
}
```

**HTTP 状态码**: 500

### 默认图标不存在

```json
{
  "success": false,
  "error": "PDF processing failed",
  "code": "PROCESSING_ERROR",
  "details": "Default icon not found: ./test-icon.png"
}
```

**HTTP 状态码**: 500

**解决方法**: 确保 `src/assets/icon.png` 文件存在

## 📊 处理流程

```
1. 接收请求 (inputPdfUrl)
   ↓
2. 下载 PDF 文件
   ↓
3. 使用默认图标 (src/assets/icon.png)
   ↓
4. 应用默认配置
   - 添加图标
   - 替换首页 (如果 src/assets/first-page.png 存在)
   - 替换第2-8页第一行为 "Hello World"
   - 替换第4页 "情绪状态分布"
   ↓
5. 返回处理后的 PDF
   ↓
6. 自动清理临时文件
```

## 🕒 性能

- **处理时间**: 约 2-3 秒 (8页 PDF)
- **文件大小**: 输出约 18MB (包含中文字体)
- **并发支持**: 是

## 💡 提示

### 修改默认图标

替换 `src/assets/icon.png` 文件即可。

### 添加首页替换图片

将图片命名为 `first-page.png` 并放在 `src/assets/` 目录即可自动启用首页替换。

### 修改默认配置

编辑 `src/routes/pdf.js` 文件中的 `options` 对象:

```javascript
// 第 70-98 行
const options = {
  iconWidth: 10,           // 修改图标宽度
  iconHeight: 10,          // 修改图标高度
  // ...
  replaceFirstLineFromPage2: {
    text: 'Your Text',     // 修改替换文本
    // ...
  },
  findAndReplace: {
    replacements: [
      {
        pageNumber: 4,     // 修改页码
        findContent: '...',  // 修改查找文本
        replaceContent: '...',  // 修改替换文本
      }
    ]
  }
};
```

## 🔗 相关链接

- 健康检查: `GET http://localhost:3000/`
- 静态文件: `GET http://localhost:3000/static/*`
- PDF 处理: `POST http://localhost:3000/api/pdf/process`

## 📝 注意事项

1. 确保 `src/assets/icon.png` 和 `src/assets/first-page.png` 存在
2. PDF URL 必须可访问(支持 http/https)
3. 处理大文件时可能需要较长时间
4. 临时文件会在处理完成后自动删除
5. 中文替换需要系统支持指定的字体路径

## 🎯 快速测试

```bash
# 1. 启动服务器
npm start

# 2. 复制 PDF 到静态目录
cp your-file.pdf public/

# 3. 调用 API
curl -X POST http://localhost:3000/api/pdf/process \
  -H "Content-Type: application/json" \
  -d '{"inputPdfUrl": "http://localhost:3000/static/your-file.pdf"}' \
  -o output.pdf

# 4. 查看结果
open output.pdf
```
