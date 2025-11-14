# PDF处理API服务器 - 文档中心

欢迎来到PDF处理API服务器的完整文档系统！

## 📚 文档导航

### 🚀 快速开始
- [主项目README](../README.md) - 项目概览和快速开始
- [API使用指南](api/API-USAGE.md) - 详细的API使用说明
- [部署指南](guides/deployment.md) - 生产环境部署

### 📖 核心文档
- [API文档](api/API_DOCUMENTATION.md) - 完整的API参考
- [架构概览](architecture/overview.md) - 系统架构设计
- [开发贡献指南](development/contributing.md) - 开发规范和流程

### 🔧 专项指南
- [中文字体指南](guides/CHINESE-FONT-GUIDE.md) - 中文支持配置
- [服务器修复指南](guides/SERVER_FIX_GUIDE.md) - 问题排查和修复
- [AI助手指南](development/AGENTS.md) - OpenSpec工作流程

## 🎯 功能特性

### PDF处理能力
- ✅ **PDF合并**: 在指定位置合并多个PDF文档
- ✅ **图标添加**: 在PDF页面任意位置添加图标或水印
- ✅ **文本替换**: 查找并替换PDF中的文本内容
- ✅ **图片插入**: 将PNG/JPG图片转换为PDF页面并插入
- ✅ **首页替换**: 用图片替换PDF的首页

### 技术特性
- 🌐 **RESTful API**: 标准的HTTP方法和状态码
- 🔒 **CORS支持**: 跨域资源共享
- 📁 **文件下载**: 支持HTTP/HTTPS远程文件处理
- ⚡ **高性能**: 优化的内存使用和处理速度
- 🛡️ **安全可靠**: 完善的错误处理和资源管理

## 🏗️ 项目架构

```
PDF处理API服务器
├── 📁 src/                    # 源代码
│   ├── 🚀 index.js           # 主服务器入口
│   ├── 🛣️ routes/pdf.js      # PDF处理路由
│   ├── ⚙️ middleware/         # 中间件
│   ├── 📄 pdf-merge.js       # PDF合并核心
│   └── 🎨 pdf-add-icon.js    # 图标添加功能
├── 📁 docs/                   # 文档系统
│   ├── 📖 api/               # API文档
│   ├── 📚 guides/            # 使用指南
│   ├── 👨‍💻 development/       # 开发文档
│   └── 🏗️ architecture/      # 架构文档
├── 📁 public/                 # 静态资源
├── 📁 test-outputs/          # 测试文件
└── 📁 openspec/              # 规格管理
```

## 🎮 快速测试

### 启动服务
```bash
npm start
# 服务: http://localhost:3000
```

### PDF合并测试
```bash
curl -X POST http://localhost:3000/api/pdf/merge \
  -H "Content-Type: application/json" \
  -d '{
    "inputPdfUrl": "http://localhost:3000/static/sample.pdf",
    "position": -1,
    "type": "pdf",
    "sourceUrl": "http://localhost:3000/static/tizhi.pdf"
  }' \
  --output test-merged.pdf
```

### 图片插入测试
```bash
curl -X POST http://localhost:3000/api/pdf/merge \
  -H "Content-Type: application/json" \
  -d '{
    "inputPdfUrl": "http://localhost:3000/static/sample.pdf",
    "position": 0,
    "type": "image",
    "sourceUrls": ["http://localhost:3000/static/1.jpg"]
  }' \
  --output test-with-image.pdf
```

## 📊 技术栈

### 核心框架
- **Node.js** + **Express.js** - 服务器框架
- **CORS** - 跨域支持

### PDF处理
- **pdf-lib** - PDF创建、修改和合并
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

## 🔍 文档详情

### API文档
| 文档 | 描述 | 适用人群 |
|------|------|----------|
| [API使用指南](api/API-USAGE.md) | 详细的API使用说明和示例 | API使用者 |
| [API文档](api/API_DOCUMENTATION.md) | 完整的API参考文档 | 开发者 |

### 指南文档
| 文档 | 描述 | 适用场景 |
|------|------|----------|
| [部署指南](guides/deployment.md) | 生产环境部署指南 | 运维人员 |
| [中文字体指南](guides/CHINESE-FONT-GUIDE.md) | 中文支持配置 | 国际化需求 |
| [服务器修复指南](guides/SERVER_FIX_GUIDE.md) | 问题排查和修复 | 故障排除 |

### 开发文档
| 文档 | 描述 | 适用人群 |
|------|------|----------|
| [开发贡献指南](development/contributing.md) | 开发规范和流程 | 贡献者 |
| [AI助手指南](development/AGENTS.md) | OpenSpec工作流程 | AI助手 |

### 架构文档
| 文档 | 描述 | 适用场景 |
|------|------|----------|
| [架构概览](architecture/overview.md) | 系统架构设计 | 架构师、开发者 |

## 🚀 性能指标

- ⚡ **响应时间**: <500ms (正常合并操作)
- 💾 **内存使用**: <200MB (单个请求)
- 📁 **文件大小**: 支持50MB以内文件
- 🔄 **并发处理**: 支持多实例部署

## 🔒 安全特性

- ✅ **输入验证**: 全面的参数验证和格式检查
- ✅ **文件安全**: 临时文件隔离和自动清理
- ✅ **错误处理**: 避免敏感信息泄露
- ✅ **资源限制**: 文件大小和处理时间限制

## 🆘 故障排除

### 常见问题
1. **Canvas安装失败** - 安装系统依赖库
2. **PDF验证失败** - 检查文件完整性和权限
3. **内存不足** - 优化处理逻辑和增加swap
4. **端口占用** - 查找并杀掉占用进程

详细解决方案请参考相关文档。

## 📈 版本信息

- **当前版本**: v1.0.0
- **Node.js要求**: >= 14.0.0
- **Express版本**: 5.1.0
- **许可证**: ISC

## 🤝 贡献指南

我们欢迎所有形式的贡献！请查看：
- [开发贡献指南](development/contributing.md) - 详细的贡献流程
- [代码规范](development/contributing.md#代码规范) - 编码标准
- [测试指南](development/contributing.md#测试指南) - 测试要求

## 📞 支持与反馈

- 📧 邮箱: [your-email@example.com]
- 🐛 问题反馈: [GitHub Issues]
- 📖 文档: [完整文档系统](.)
- 💬 讨论: [GitHub Discussions]

---

**文档更新时间**: 2025年11月14日
**维护状态**: 🟢 活跃维护中
**文档版本**: v1.0.0

Generated with [Claude Code](https://claude.ai/claude-code)
via [Happy](https://happy.engineering)