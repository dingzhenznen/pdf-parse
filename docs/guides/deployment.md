# 部署指南

## 系统要求

### Node.js环境
- **Node.js**: >= 14.0.0 (推荐 18.x 或 20.x)
- **npm**: >= 6.0.0 或 **yarn**: >= 1.22.0

### 系统资源
- **内存**: 最少 512MB，推荐 2GB+
- **磁盘空间**: 最少 1GB 可用空间
- **网络**: 支持外网访问（用于下载远程PDF文件）

### 依赖系统库
- **libcairo** (Canvas支持)
- **libpango** (文本渲染)
- **libjpeg** / **libpng** (图像处理)

## 快速开始

### 1. 克隆项目
```bash
git clone <repository-url>
cd pdf-parse
```

### 2. 安装依赖
```bash
npm install
# 或使用 yarn
yarn install
```

### 3. 环境配置
创建 `.env` 文件（可选）：
```env
PORT=3000
CORS_ORIGIN=*
NODE_ENV=production
```

### 4. 启动服务
```bash
# 开发模式
npm start

# 或使用 PM2 (生产环境推荐)
pm2 start src/index.js --name "pdf-api-server"
```

### 5. 验证服务
```bash
curl http://localhost:3000/
```

## 生产环境部署

### 使用 PM2 部署

1. **安装 PM2**:
```bash
npm install -g pm2
```

2. **创建 PM2 配置文件** (`ecosystem.config.js`):
```javascript
module.exports = {
  apps: [{
    name: 'pdf-api-server',
    script: 'src/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    log_file: 'logs/combined.log',
    out_file: 'logs/out.log',
    error_file: 'logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    max_memory_restart: '1G'
  }]
};
```

3. **启动应用**:
```bash
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

### 使用 Docker 部署

1. **创建 Dockerfile**:
```dockerfile
FROM node:18-alpine

# 安装系统依赖
RUN apk add --no-cache \
    cairo-dev \
    pango-dev \
    libjpeg-turbo-dev \
    giflib-dev \
    python3 \
    make \
    g++

WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制源代码
COPY . .

# 创建必要目录
RUN mkdir -p uploads logs

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["npm", "start"]
```

2. **创建 .dockerignore**:
```
node_modules
test-outputs
.git
.gitignore
README.md
.env
```

3. **构建和运行**:
```bash
# 构建镜像
docker build -t pdf-api-server .

# 运行容器
docker run -d \
  --name pdf-api-server \
  -p 3000:3000 \
  -v $(pwd)/uploads:/app/uploads \
  -v $(pwd)/logs:/app/logs \
  pdf-api-server
```

### 使用 Nginx 反向代理

创建 Nginx 配置 (`/etc/nginx/sites-available/pdf-api`):
```nginx
server {
    listen 80;
    server_name your-domain.com;

    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # 静态文件直接服务
    location /static/ {
        alias /path/to/pdf-parse/public/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

启用配置：
```bash
sudo ln -s /etc/nginx/sites-available/pdf-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 环境变量配置

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | 3000 | 服务端口 |
| `CORS_ORIGIN` | * | CORS允许的源 |
| `NODE_ENV` | development | 运行环境 |
| `UPLOAD_DIR` | uploads | 临时文件目录 |
| `MAX_FILE_SIZE` | 50MB | 最大文件大小限制 |
| `CLEANUP_INTERVAL` | 3600000 | 清理间隔(毫秒) |

## 监控和日志

### PM2 监控
```bash
# 查看进程状态
pm2 status

# 查看日志
pm2 logs pdf-api-server

# 查看详细信息
pm2 describe pdf-api-server

# 监控面板
pm2 monit
```

### 日志配置
- **应用日志**: `logs/combined.log`
- **错误日志**: `logs/error.log`
- **访问日志**: 通过 Express 中间件记录

### 健康检查
```bash
# 基本健康检查
curl http://localhost:3000/

# 详细状态检查
curl http://localhost:3000/health
```

## 性能优化

### 内存优化
- 设置 `max_memory_restart` 限制
- 定期重启进程避免内存泄漏
- 监控内存使用情况

### 并发处理
- 使用 PM2 cluster 模式
- 设置合适的实例数量
- 配置 Nginx 负载均衡

### 缓存策略
- 静态文件缓存
- API响应缓存（如适用）
- CDN集成

## 安全配置

### HTTPS 配置
```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;

    # 其他配置...
}
```

### 防火墙设置
```bash
# 只开放必要端口
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

### 安全头配置
```javascript
// 在 Express 中添加安全中间件
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));
```

## 故障排除

### 常见问题

1. **Canvas 安装失败**:
```bash
# Ubuntu/Debian
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# CentOS/RHEL
sudo yum install gcc-c++ cairo-devel pango-devel libjpeg-turbo-devel giflib-devel
```

2. **内存不足**:
- 减少并发实例数量
- 增加 swap 空间
- 优化文件处理逻辑

3. **文件权限问题**:
```bash
# 确保应用有写入权限
chmod 755 uploads
chown -R user:group uploads
```

### 调试模式
```bash
# 开启详细日志
DEBUG=* npm start

# 或使用 PM2 调试模式
pm2 start src/index.js --name "pdf-api-debug" -- --inspect
```

## 备份策略

### 数据备份
- 定期备份 `uploads` 目录中的持久化文件
- 备份配置文件和环境变量
- 数据库备份（如使用）

### 配置备份
```bash
# 备份应用配置
tar -czf backup-$(date +%Y%m%d).tar.gz \
  src/ \
  package*.json \
  ecosystem.config.js \
  .env
```

## 更新和维护

### 应用更新
```bash
# 拉取最新代码
git pull origin main

# 更新依赖
npm install

# 重启服务
pm2 restart pdf-api-server
```

### 依赖更新
```bash
# 检查过期依赖
npm outdated

# 更新依赖
npm update

# 安全更新
npm audit fix
```