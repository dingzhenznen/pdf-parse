# 开发贡献指南

## 开发环境设置

### 前置要求
- Node.js >= 14.0.0
- npm >= 6.0.0 或 yarn >= 1.22.0
- Git
- 现代 IDE (推荐 VS Code)

### 克隆和初始化
```bash
git clone <repository-url>
cd pdf-parse
npm install
```

### 开发服务启动
```bash
# 启动开发服务器
npm start

# 或使用 nodemon (推荐开发时使用)
npm install -g nodemon
nodemon src/index.js
```

## 项目结构

```
src/
├── index.js              # 主服务器入口
├── routes/
│   └── pdf.js           # PDF处理路由
├── middleware/
│   └── upload.js        # 文件上传中间件
├── pdf-merge.js         # PDF合并核心功能
├── pdf-add-icon.js      # PDF图标添加功能
└── pdf-add-icon-back.js # 备用实现

test-outputs/            # 测试输出文件
openspec/               # OpenSpec规格管理
docs/                   # 文档目录
public/                 # 静态资源
```

## 代码规范

### JavaScript/Node.js 规范
- 使用 **ES6+** 语法
- 采用 **async/await** 处理异步操作
- 遵循 **Airbnb JavaScript Style Guide**
- 使用 **JSDoc** 注释格式

### 命名约定
```javascript
// 文件命名: kebab-case
pdf-merge.js
file-upload-handler.js

// 函数命名: camelCase
function mergePdfFiles() {}
const downloadFile = async () => {};

// 常量命名: UPPER_SNAKE_CASE
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const DEFAULT_PORT = 3000;

// 类命名: PascalCase
class PdfProcessor {}
class FileManager {}
```

### 错误处理
```javascript
// 统一错误处理模式
try {
  const result = await someOperation();
  return result;
} catch (error) {
  console.error('[Operation] Error:', error.message);
  throw new Error(`Operation failed: ${error.message}`);
}

// 自定义错误类
class ValidationError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}
```

## 开发工作流

### 1. 功能开发
```bash
# 创建功能分支
git checkout -b feature/new-pdf-feature

# 开发和测试
# ... 编写代码 ...

# 运行测试
npm test

# 提交更改
git add .
git commit -m "feat: add new PDF processing feature"

# 推送分支
git push origin feature/new-pdf-feature
```

### 2. 提交信息规范
使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式化
refactor: 代码重构
test: 测试相关
chore: 构建过程或辅助工具的变动
```

示例：
```bash
git commit -m "feat(pdf-merge): add support for image insertion at specific positions"
git commit -m "fix(api): resolve memory leak in file processing"
git commit -m "docs: update API documentation for merge endpoint"
```

### 3. 代码审查
- 创建 Pull Request
- 请求代码审查
- 根据反馈修改代码
- 合并到主分支

## 测试指南

### 测试结构
```
test/
├── unit/                # 单元测试
├── integration/         # 集成测试
├── fixtures/           # 测试文件
└── helpers/            # 测试辅助函数
```

### 单元测试示例
```javascript
// test/unit/pdf-merge.test.js
const { mergePdfFiles } = require('../../src/pdf-merge');
const fs = require('fs');
const path = require('path');

describe('PDF Merge', () => {
  const testFiles = {
    input: path.join(__dirname, '../fixtures/sample.pdf'),
    source: path.join(__dirname, '../fixtures/tizhi.pdf')
  };

  test('should merge two PDFs correctly', async () => {
    const outputPath = path.join(__dirname, '../output/merged.pdf');

    await mergePdfFiles(testFiles.input, testFiles.source, outputPath);

    expect(fs.existsSync(outputPath)).toBe(true);

    // 清理测试文件
    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }
  });
});
```

### API测试示例
```javascript
// test/integration/api.test.js
const request = require('supertest');
const app = require('../../src/index');

describe('PDF API', () => {
  test('POST /api/pdf/merge should merge PDFs', async () => {
    const response = await request(app)
      .post('/api/pdf/merge')
      .send({
        inputPdfUrl: 'http://example.com/sample.pdf',
        position: -1,
        type: 'pdf',
        sourceUrl: 'http://example.com/source.pdf'
      });

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/pdf/);
  });
});
```

### 运行测试
```bash
# 运行所有测试
npm test

# 运行特定测试文件
npm test -- pdf-merge.test.js

# 生成覆盖率报告
npm run test:coverage

# 监视模式
npm run test:watch
```

## 调试指南

### 使用 Node.js 调试器
```bash
# 启动调试模式
node --inspect src/index.js

# 或使用 Chrome DevTools
node --inspect-brk src/index.js
```

### VS Code 调试配置
创建 `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/src/index.js",
      "console": "integratedTerminal",
      "restart": true,
      "env": {
        "NODE_ENV": "development"
      }
    },
    {
      "name": "Debug Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand"],
      "console": "integratedTerminal"
    }
  ]
}
```

### 日志调试
```javascript
// 使用 debug 模块
const debug = require('debug')('pdf:merge');

// 在代码中添加调试信息
debug('Starting PDF merge operation');
debug('Input file: %s', inputPath);
debug('Output file: %s', outputPath);

// 启用调试日志
DEBUG=pdf:* npm start
```

## 添加新功能

### 1. 创建新模块
```javascript
// src/new-feature.js
class NewFeatureProcessor {
  constructor(options = {}) {
    this.options = {
      timeout: 30000,
      retries: 3,
      ...options
    };
  }

  async process(input) {
    try {
      console.log('[NewFeature] Processing started');

      // 实现功能逻辑
      const result = await this.doProcess(input);

      console.log('[NewFeature] Processing completed');
      return result;
    } catch (error) {
      console.error('[NewFeature] Processing failed:', error.message);
      throw error;
    }
  }

  async doProcess(input) {
    // 具体实现
    throw new Error('Not implemented');
  }
}

module.exports = { NewFeatureProcessor };
```

### 2. 添加API端点
```javascript
// src/routes/pdf.js
const { NewFeatureProcessor } = require('../new-feature');

// 添加新路由
router.post('/new-feature', async (req, res) => {
  try {
    const processor = new NewFeatureProcessor();
    const result = await processor.process(req.body);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('[API] New feature error:', error.message);

    res.status(500).json({
      success: false,
      error: 'Processing failed',
      code: 'PROCESSING_ERROR',
      details: error.message
    });
  }
});
```

### 3. 更新文档
- 更新 API 文档
- 添加使用示例
- 更新 README.md
- 创建相关测试

## 性能优化

### 内存管理
```javascript
// 及时释放资源
const processLargeFile = async (filePath) => {
  const fileStream = fs.createReadStream(filePath);
  const processor = new FileProcessor();

  try {
    const result = await processor.process(fileStream);
    return result;
  } finally {
    // 确保资源被释放
    fileStream.destroy();
    processor.cleanup();
  }
};
```

### 异步处理
```javascript
// 使用 Promise.all 并行处理
const processMultipleFiles = async (filePaths) => {
  const promises = filePaths.map(file => processFile(file));
  const results = await Promise.all(promises);
  return results;
};

// 使用 Promise.allSettled 处理部分失败
const processFilesWithRetry = async (filePaths) => {
  const results = await Promise.allSettled(
    filePaths.map(file => processFile(file))
  );

  const successful = results
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value);

  const failed = results
    .filter(r => r.status === 'rejected')
    .map(r => r.reason);

  return { successful, failed };
};
```

## 发布流程

### 版本管理
```bash
# 更新版本号
npm version patch  # 1.0.0 -> 1.0.1
npm version minor  # 1.0.1 -> 1.1.0
npm version major  # 1.1.0 -> 2.0.0

# 创建发布标签
git tag -a v1.0.1 -m "Release version 1.0.1"
git push origin v1.0.1
```

### 部署清单
- [ ] 更新版本号
- [ ] 更新 CHANGELOG.md
- [ ] 运行完整测试套件
- [ ] 构建生产版本
- [ ] 部署到测试环境
- [ ] 验证功能
- [ ] 部署到生产环境
- [ ] 监控部署状态

## 常见问题

### Q: 如何添加新的PDF处理功能？
A: 创建新的处理模块，添加API端点，编写测试，更新文档。

### Q: 如何处理大文件？
A: 使用流式处理，分块读取，避免将整个文件加载到内存。

### Q: 如何添加新的文件格式支持？
A: 在相应的处理模块中添加格式检测和转换逻辑。

### Q: 如何优化API响应时间？
A: 使用缓存，并行处理，优化数据库查询，压缩响应数据。

## 开发工具推荐

### VS Code 扩展
- ES7+ React/Redux/React-Native snippets
- Prettier - Code formatter
- ESLint
- GitLens
- Thunder Client (API测试)
- Auto Rename Tag

### Chrome 扩展
- JSON Viewer
- Postman (API测试)
- React Developer Tools

### 有用的 npm 包
- `nodemon` - 开发时自动重启
- `jest` - 测试框架
- `supertest` - API测试
- `eslint` - 代码检查
- `prettier` - 代码格式化
- `husky` - Git hooks
- `lint-staged` - 暂存文件检查