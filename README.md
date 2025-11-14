# PDF处理API服务器

[![Node.js](https://img.shields.io/badge/Node.js-14%2B-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.1.0-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-ISC-yellow.svg)](LICENSE)

一个功能强大的PDF处理API服务器，提供PDF合并、图标添加、文本替换、图片插入等多种文档处理功能。

## ✨ 核心功能

### 📄 PDF处理
- **PDF合并**: 在指定位置合并多个PDF文档
- **图标添加**: 在PDF页面任意位置添加图标或水印
- **文本替换**: 查找并替换PDF中的文本内容
- **首页替换**: 用图片替换PDF的首页

### 🖼️ 图像处理
- **图片插入**: 将PNG/JPG图片转换为PDF页面并插入
- **格式转换**: 支持多种图片格式的PDF转换
- **位置控制**: 精确控制插入位置（开头、结尾、指定页码）

### 🌐 API特性
- **RESTful设计**: 标准的HTTP方法和状态码
- **CORS支持**: 跨域资源共享
- **文件下载**: 支持HTTP/HTTPS远程文件处理
- **错误处理**: 完善的错误代码和响应格式
- **自动清理**: 临时文件自动管理

## 🚀 快速开始

### 安装依赖
```bash
npm install
```

### 启动服务
```bash
npm start
```

服务将在 `http://localhost:3000` 启动

### 基本使用
```bash
# 健康检查
curl http://localhost:3000/

# PDF合并示例
curl -X POST http://localhost:3000/api/pdf/merge \
  -H "Content-Type: application/json" \
  -d '{
    "inputPdfUrl": "http://example.com/sample.pdf",
    "position": -1,
    "type": "pdf",
    "sourceUrl": "http://example.com/append.pdf"
  }' \
  --output merged.pdf
```

## 📚 API文档

### 核心端点

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/pdf/process` | PDF图标添加和文本处理 |
| POST | `/api/pdf/merge` | PDF合并和图片插入 |
| GET | `/` | 服务健康检查 |

### 详细文档
- [API使用指南](docs/api/API-USAGE.md)
- [API文档](docs/api/API_DOCUMENTATION.md)
- [部署指南](docs/guides/deployment.md)

## 🏗️ 项目架构

```
src/
├── index.js              # 主服务器入口
├── routes/pdf.js         # PDF处理路由
├── middleware/upload.js  # 文件上传中间件
├── pdf-merge.js         # PDF合并核心功能
├── pdf-add-icon.js      # PDF图标添加功能
└── pdf-add-icon-back.js # 备用实现

docs/                    # 📖 完整文档
├── api/                 # API文档
├── guides/              # 使用指南
├── development/         # 开发文档
└── architecture/        # 架构文档
```

## 🛠️ 技术栈

### 核心框架
- **Node.js** + **Express.js** - 服务器框架
- **CORS** - 跨域支持

### PDF处理
- **pdf-lib** - PDF创建和修改
- **pdf-parse** - PDF内容解析
- **pdfkit** - PDF生成
- **pdfjs-dist** - PDF渲染

### 图像处理
- **sharp** - 高性能图像处理
- **canvas** - Canvas API支持

### 文档处理
- **mammoth** - Word文档处理
- **xlsx** - Excel文件处理
- **papaparse** - CSV解析

## 📋 使用示例

### PDF合并
```javascript
const response = await fetch('http://localhost:3000/api/pdf/merge', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    inputPdfUrl: 'https://example.com/document.pdf',
    position: -1,  // 在末尾添加
    type: 'pdf',
    sourceUrl: 'https://example.com/appendix.pdf'
  })
});

const blob = await response.blob();
// 处理合并后的PDF文件
```

### 图片插入
```javascript
const response = await fetch('http://localhost:3000/api/pdf/merge', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    inputPdfUrl: 'https://example.com/document.pdf',
    position: 0,   // 在开头插入
    type: 'image',
    sourceUrls: [
      'https://example.com/cover.jpg',
      'https://example.com/logo.png'
    ]
  })
});
```

### PDF图标添加
```javascript
const response = await fetch('http://localhost:3000/api/pdf/process', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    inputPdfUrl: 'https://example.com/document.pdf'
  })
});
```

## 🔧 配置选项

### 环境变量
```bash
PORT=3000              # 服务端口
CORS_ORIGIN=*          # CORS允许的源
NODE_ENV=development   # 运行环境
UPLOAD_DIR=uploads     # 临时文件目录
MAX_FILE_SIZE=50MB     # 最大文件大小
```

### 功能配置
- **位置控制**: `0` (开头), `-1` (结尾), `n` (第n页后)
- **文件格式**: 支持PDF、PNG、JPG等格式
- **错误处理**: 标准化错误代码和消息
- **资源管理**: 自动临时文件清理

## 🧪 测试

### 运行测试
```bash
npm test
```

### 测试覆盖
```bash
npm run test:coverage
```

### 手动测试
项目包含完整的测试脚本和示例文件在 `test-outputs/` 目录：
- PDF合并测试
- 图片插入测试
- 错误处理测试
- 性能测试

## 📦 部署

### Docker部署
```bash
# 构建镜像
docker build -t pdf-api-server .

# 运行容器
docker run -d -p 3000:3000 pdf-api-server
```

### PM2部署
```bash
# 安装PM2
npm install -g pm2

# 启动服务
pm2 start src/index.js --name "pdf-api-server"

# 保存配置
pm2 save
pm2 startup
```

详细部署指南请参考: [部署文档](docs/guides/deployment.md)

## 🔍 监控和日志

### 健康检查
```bash
curl http://localhost:3000/
```

### 日志查看
```bash
# PM2日志
pm2 logs pdf-api-server

# 应用日志
tail -f logs/combined.log
```

### 性能监控
```bash
# PM2监控
pm2 monit

# 内存使用
pm2 describe pdf-api-server
```

## 🤝 开发贡献

我们欢迎所有形式的贡献！请查看 [开发贡献指南](docs/development/contributing.md)。

### 开发环境设置
```bash
git clone <repository-url>
cd pdf-parse
npm install
npm start
```

### 代码规范
- 使用ES6+语法
- 遵循Airbnb JavaScript规范
- 编写单元测试
- 更新相关文档

## 📊 性能特性

- **高并发**: 支持多实例部署
- **内存优化**: 流式文件处理，及时释放资源
- **错误恢复**: 完善的异常处理和资源清理
- **缓存支持**: 静态文件缓存和响应优化

## 🔒 安全特性

- **输入验证**: 全面的参数验证和格式检查
- **文件安全**: 临时文件隔离和自动清理
- **错误处理**: 避免敏感信息泄露
- **资源限制**: 文件大小和处理时间限制

## 📈 版本历史

### v1.0.0 (当前版本)
- ✅ PDF合并功能
- ✅ 图片插入支持
- ✅ 图标添加功能
- ✅ 文本替换功能
- ✅ 完整API文档
- ✅ 生产就绪

## 🆘 故障排除

### 常见问题

**Q: Canvas安装失败**
```bash
# Ubuntu/Debian
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev

# CentOS/RHEL
sudo yum install gcc-c++ cairo-devel pango-devel
```

**Q: 内存不足错误**
- 减少`max_memory_restart`限制
- 增加系统swap空间
- 优化文件处理逻辑

**Q: 文件权限问题**
```bash
chmod 755 uploads
chown -R user:group uploads
```

更多问题解决方案请参考: [故障排除指南](docs/guides/deployment.md#故障排除)

## 📄 许可证

本项目采用 [ISC许可证](LICENSE)。

## 🤝 支持

- 📧 邮箱: [your-email@example.com]
- 🐛 问题反馈: [GitHub Issues](https://github.com/your-repo/issues)
- 📖 文档: [完整文档](docs/)
- 💬 讨论: [GitHub Discussions](https://github.com/your-repo/discussions)

---

⭐ 如果这个项目对你有帮助，请给我们一个星标！

📚 更多文档请查看 [docs/](docs/) 目录。