# PDF 中文字体支持指南

## 问题描述

当使用中文文本作为 `replaceContent` 时,如果 `fontPath` 为 `null`,会遇到以下错误:

```
WinAnsi cannot encode "情" (0x60c5)
```

这是因为默认的 Helvetica 字体使用 WinAnsi 编码,不支持中文字符。

## 解决方案

### 方案1: 使用系统自带的 Arial Unicode 字体(推荐)

```javascript
{
    pageNumber: 4,
    findContent: '情绪状态分布',
    replaceContent: '新的标题文字',
    fontSize: 12,
    fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
}
```

**优点**:
- macOS 系统自带,无需下载
- 支持中文、日文、韩文等多种语言
- TTF 格式,与 pdf-lib 完全兼容

### 方案2: 使用英文替换文本

如果只是简单测试,可以使用英文:

```javascript
{
    pageNumber: 4,
    findContent: '情绪状态分布',
    replaceContent: '[REPLACED]',  // 英文文本
    fontSize: 12,
    fontPath: null  // 使用默认 Helvetica
}
```

### 方案3: 使用自定义中文字体

如果需要特定的中文字体(如宋体、黑体、楷体),可以下载 TTF 格式的字体文件:

```javascript
{
    pageNumber: 4,
    findContent: '情绪状态分布',
    replaceContent: '新的标题文字',
    fontSize: 12,
    fontPath: './fonts/SimSun.ttf'  // 自定义宋体
}
```

**注意**:
- 必须是 TTF 或 OTF 格式
- 不支持 TTC 格式(TrueType Collection)
- 需要先安装 `@pdf-lib/fontkit` 包

## 安装依赖

```bash
pnpm add @pdf-lib/fontkit
```

代码中已经包含了 fontkit 支持:

```javascript
const fontkit = require('@pdf-lib/fontkit');

// 在加载 PDF 后注册 fontkit
pdfDoc.registerFontkit(fontkit);
```

## macOS 系统可用的中文字体

| 字体名称 | 路径 | 格式 | 是否支持 |
|---------|------|------|---------|
| Arial Unicode | `/System/Library/Fonts/Supplemental/Arial Unicode.ttf` | TTF | ✅ 支持 |
| 宋体 (Songti) | `/System/Library/Fonts/Supplemental/Songti.ttc` | TTC | ❌ 不支持 |
| 黑体 (Heiti) | `/System/Library/Fonts/PingFang.ttc` | TTC | ❌ 不支持 |

## 测试验证

运行中文整行替换测试:

```bash
node test-chinese-line-replace.js
```

输出文件: `test-chinese-line.pdf`

**验证项**:
- ✅ 第4页的 "1 情绪状态分布" 整行被白色矩形遮盖
- ✅ 在该行位置显示 "新的标题文字"
- ✅ 中文字符显示正常
- ✅ 遮盖区域高度充足(paddingY=6pt)
- ✅ 遮盖区域宽度充足(paddingX=10pt)

## 配置示例

完整的中文替换配置:

```javascript
const options = {
    iconWidth: 10,
    iconHeight: 10,
    margin: 10,
    firstPageImagePath: null,
    replaceFirstLineFromPage2: { enabled: false },
    findAndReplace: {
        enabled: true,
        replacements: [
            {
                pageNumber: 4,
                findContent: '情绪状态分布',      // 要查找的中文文本
                replaceContent: '新的标题文字',   // 替换后的中文文本
                fontSize: 12,
                fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
            },
            {
                pageNumber: 5,
                findContent: '其他文本',
                replaceContent: '替换内容',
                fontSize: 14,
                fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
            }
        ]
    }
};
```

## 常见问题

### Q1: 为什么 Songti.ttc 不能用?

A: TTC(TrueType Collection)格式包含多个字体,pdf-lib 的 fontkit 无法正确解析。建议使用 TTF 格式的 Arial Unicode.ttf。

### Q2: 如何查找系统中可用的 TTF 字体?

```bash
find /System/Library/Fonts -name "*.ttf" -o -name "*.otf"
```

### Q3: 中文字体加载后文件会变大吗?

A: 会略微增大,因为需要嵌入字体子集。Arial Unicode.ttf 嵌入后约增加 1-2MB。

### Q4: 可以混用中英文字体吗?

A: 可以!每个替换配置可以独立指定字体:

```javascript
replacements: [
    {
        pageNumber: 1,
        findContent: 'Title',
        replaceContent: 'New Title',
        fontPath: null  // 英文用默认 Helvetica
    },
    {
        pageNumber: 2,
        findContent: '标题',
        replaceContent: '新标题',
        fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'  // 中文用 Arial Unicode
    }
]
```

## 总结

✅ **推荐配置**:
- 中文文本: 使用 `Arial Unicode.ttf`
- 英文文本: 使用 `null`(默认 Helvetica)
- 已安装 `@pdf-lib/fontkit`
- 已注册 `pdfDoc.registerFontkit(fontkit)`

✅ **功能验证**:
- 整行替换功能正常
- 中文字符显示正常
- 遮盖矩形大小合适
- 字体加载无错误
