# Add Express API Server Proposal

## Why
用户需要通过 HTTP 接口调用 PDF 处理功能,使得 pdf-add-icon.js 的功能可以集成到 Web 应用或远程调用。当前 pdf-add-icon.js 只能作为命令行工具或 Node.js 模块使用,缺少 RESTful API 接口支持。

Users need to call PDF processing functionality via HTTP API, making pdf-add-icon.js features accessible to web applications or remote clients. Currently pdf-add-icon.js only works as a CLI tool or Node.js module, lacking RESTful API support.

## What Changes
- 新增 Express 服务器架构,提供 HTTP API 入口
- 新增 POST `/api/pdf/process` 端点,接收 PDF 文件、图标文件和配置参数
- 新增 Multer 文件上传中间件,支持 multipart/form-data 处理
- 新增请求验证和错误处理逻辑
- 新增临时文件管理和自动清理机制
- 新增 CORS 支持,允许跨域请求
- 支持所有 pdf-add-icon.js 功能:图标添加、首页替换、文本替换、查找替换
- 返回处理后的 PDF 文件或 JSON 错误信息

**依赖变更**:
- `express@^4.18.0` - Web 框架
- `multer@^1.4.0` - 文件上传处理
- `cors@^2.8.0` - CORS 支持

## Impact
- 新增规格: `specs/pdf-api-server` - 定义 PDF API 服务器需求
- 新增代码文件:
  - `server.js` - Express 服务器主文件
  - `routes/pdf.js` - PDF 处理路由
  - `middleware/upload.js` - 文件上传中间件
- 新增目录: `uploads/` - 临时文件存储(需添加到 .gitignore)
- 修改文件: `package.json` - 添加依赖和启动脚本
- 不影响现有功能:
  - pdf-add-icon.js 保持不变,向后兼容
  - 命令行使用方式不受影响
  - 所有现有模块继续正常工作
- 新增 npm 脚本: `npm start` 或 `npm run server` 启动 API 服务器
