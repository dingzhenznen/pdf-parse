const fs = require('fs');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const pdf = require('pdf-parse');
const fontkit = require('@pdf-lib/fontkit');

// PDF 图标添加器、首页替换器、第一行文本替换器和查找替换器
// 在现有 PDF 文件的每一页右上角添加 PNG 图标
// 可选:将第一页内容完全替换为指定图片
// 可选:从第2页开始替换每页第一行文本
// 可选:在指定页面查找并替换特定文本内容

// ========== 辅助函数模块 ==========

/**
 * Extract text with position information from PDF
 * 从PDF提取文本及位置信息
 *
 * @param {string} pdfPath - PDF文件路径
 * @returns {Promise<Array>} 每页的文本项数组
 */
async function extractTextWithPositions(pdfPath) {
    const dataBuffer = fs.readFileSync(pdfPath);
    const pageTexts = [];

    const options = {
        pagerender: async function(pageData) {
            const textContent = await pageData.getTextContent();
            const items = textContent.items.map(item => ({
                text: item.str,
                x: item.transform[4],
                y: item.transform[5],
                width: item.width,
                height: item.height
            }));

            pageTexts.push(items);
            return '';  // 我们在收集数据,不需要渲染文本
        }
    };

    await pdf(dataBuffer, options);
    return pageTexts;
}

/**
 * Find text in page items and return the whole line
 * 在页面文本项中查找文本,并返回整行
 *
 * @param {Array} pageItems - 页面文本项数组
 * @param {string} searchText - 要查找的文本
 * @returns {Object|null} 匹配结果或null
 */
function findTextInPage(pageItems, searchText) {
    // 连接所有文本项为完整字符串
    let fullText = '';
    const itemPositions = [];

    pageItems.forEach((item) => {
        itemPositions.push({
            startIndex: fullText.length,
            endIndex: fullText.length + item.text.length,
            item: item
        });
        fullText += item.text;
    });

    // 查找第一个匹配项
    const matchStart = fullText.indexOf(searchText);
    if (matchStart === -1) {
        return null;
    }

    const matchEnd = matchStart + searchText.length;

    // 找到所有与匹配范围重叠的文本项
    const matchedItems = itemPositions
        .filter(pos =>
            (pos.startIndex < matchEnd && pos.endIndex > matchStart)
        )
        .map(pos => pos.item);

    // 找到整行的所有文本项(相同Y坐标的所有项)
    // 假设同一行的文本Y坐标相近(容差5pt)
    const matchedY = matchedItems[0].y;
    const yTolerance = 5;

    const lineItems = pageItems.filter(item =>
        Math.abs(item.y - matchedY) < yTolerance
    );

    return {
        text: searchText,
        items: lineItems,  // 返回整行的所有文本项,而不仅仅是匹配的部分
        matchedItems: matchedItems,  // 保留原始匹配的文本项
        startIndex: matchStart,
        endIndex: matchEnd
    };
}

/**
 * Calculate bounding box for text items
 * 计算文本项的边界框
 *
 * @param {Array} textItems - 文本项数组
 * @returns {Object} 边界框 {x, y, width, height}
 */
function calculateBoundingBox(textItems) {
    if (!textItems || textItems.length === 0) {
        throw new Error('没有提供文本项 (No text items provided)');
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    textItems.forEach(item => {
        minX = Math.min(minX, item.x);
        minY = Math.min(minY, item.y);
        maxX = Math.max(maxX, item.x + item.width);
        maxY = Math.max(maxY, item.y + item.height);
    });

    return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
    };
}

/**
 * Cover text with white rectangle and draw replacement text
 * 用白色矩形遮盖文本并绘制替换文本
 *
 * @param {Object} page - pdf-lib页面对象
 * @param {Object} match - 匹配结果
 * @param {Object} replacement - 替换配置
 * @param {Object} font - pdf-lib字体对象
 * @param {boolean} replaceWholeLine - 是否替换整行(true=整行, false=仅匹配内容)
 */
function coverAndReplaceText(page, match, replacement, font, replaceWholeLine = true) {
    // 根据 replaceWholeLine 决定使用整行还是仅匹配部分
    const itemsToReplace = replaceWholeLine ? match.items : match.matchedItems;
    const bbox = calculateBoundingBox(itemsToReplace);
    const paddingX = 10;  // 左右边距
    const paddingY = 6;  // 上下边距(增加高度)

    // 绘制白色矩形遮盖原文本
    page.drawRectangle({
        x: bbox.x - paddingX,
        y: bbox.y - paddingY,
        width: bbox.width + 2 * paddingX,
        height: bbox.height + 2 * paddingY,
        color: rgb(1, 1, 1),  // 白色
        borderWidth: 0
    });

    // 如果替换内容不为空,绘制替换文本
    if (replacement.replaceContent !== '') {
        const fontSize = replacement.fontSize || 12;
        page.drawText(replacement.replaceContent, {
            x: bbox.x,
            y: bbox.y,
            size: fontSize,
            font: font,
            color: rgb(0, 0, 0)  // 黑色
        });
    }
}

// ========== 主函数 ==========

/**
 * Add icon to PDF at top-right corner of each page, optionally replace first page with image, optionally replace first line text from page 2, optionally find and replace specific text
 * 在 PDF 文件的每一页右上角添加图标,可选择用图片替换第一页,可选择从第2页开始替换第一行文本,可选择查找并替换指定文本
 *
 * @param {string} inputPdfPath - Path to input PDF file (输入 PDF 文件路径)
 * @param {string} iconPath - Path to PNG icon file (PNG 图标文件路径)
 * @param {string} outputPdfPath - Path to output PDF file (输出 PDF 文件路径)
 * @param {object} options - Configuration options (配置选项)
 * @param {number} options.iconWidth - Icon width in points (图标宽度,单位:点)
 * @param {number} options.iconHeight - Icon height in points (图标高度,单位:点)
 * @param {number} options.margin - Margin from page edge in points (边距,单位:点)
 * @param {string} options.firstPageImagePath - Path to first page replacement PNG image (可选:首页替换图片路径)
 * @param {object} options.replaceFirstLineFromPage2 - First line replacement config from page 2 (可选:第2页开始的第一行替换配置)
 * @param {boolean} options.replaceFirstLineFromPage2.enabled - Enable first line replacement (启用第一行替换)
 * @param {string} options.replaceFirstLineFromPage2.text - Replacement text (替换文本)
 * @param {number} options.replaceFirstLineFromPage2.coverHeight - Cover rectangle height in points (遮盖矩形高度,单位:点)
 * @param {number} options.replaceFirstLineFromPage2.coverMargin - Cover rectangle left/right margin (遮盖矩形左右边距)
 * @param {number} options.replaceFirstLineFromPage2.coverTopMargin - Cover rectangle top margin (遮盖矩形顶部边距)
 * @param {number} options.replaceFirstLineFromPage2.textX - Text X coordinate (文本 X 坐标)
 * @param {number} options.replaceFirstLineFromPage2.textY - Text Y coordinate, null for auto (文本 Y 坐标,null 为自动)
 * @param {number} options.replaceFirstLineFromPage2.fontSize - Font size in points (字体大小)
 * @param {string} options.replaceFirstLineFromPage2.fontPath - Custom font file path (自定义字体文件路径)
 * @param {object} options.findAndReplace - Find and replace config (可选:查找替换配置)
 * @param {boolean} options.findAndReplace.enabled - Enable find and replace (启用查找替换)
 * @param {Array} options.findAndReplace.replacements - Array of replacement configs (替换配置数组)
 * @param {number} options.findAndReplace.replacements[].pageNumber - Page number (1-based) (页码,从1开始)
 * @param {string} options.findAndReplace.replacements[].findContent - Text to find (要查找的文本)
 * @param {string} options.findAndReplace.replacements[].replaceContent - Text to replace with (替换后的文本)
 * @param {boolean} options.findAndReplace.replacements[].replaceWholeLine - Replace whole line or just matched content (可选:是否替换整行,默认true)
 * @param {number} options.findAndReplace.replacements[].fontSize - Font size in points (可选:字体大小,默认12)
 * @param {string} options.findAndReplace.replacements[].fontPath - Custom font file path (可选:自定义字体路径)
 */
async function addIconToPdf(inputPdfPath, iconPath, outputPdfPath, options = {}) {
    // 设置默认参数
    const config = {
        iconWidth: options.iconWidth || 10,
        iconHeight: options.iconHeight || 10,
        margin: options.margin || 10,
        firstPageImagePath: options.firstPageImagePath || null,
        replaceFirstLineFromPage2: options.replaceFirstLineFromPage2 ? {
            enabled: options.replaceFirstLineFromPage2.enabled || false,
            text: options.replaceFirstLineFromPage2.text || 'Hello World',
            coverHeight: options.replaceFirstLineFromPage2.coverHeight || 30,
            coverMargin: options.replaceFirstLineFromPage2.coverMargin || 10,
            coverTopMargin: options.replaceFirstLineFromPage2.coverTopMargin || 10,
            textX: options.replaceFirstLineFromPage2.textX !== undefined ? options.replaceFirstLineFromPage2.textX : 50,
            textY: options.replaceFirstLineFromPage2.textY !== undefined ? options.replaceFirstLineFromPage2.textY : null,
            fontSize: options.replaceFirstLineFromPage2.fontSize || 12,
            fontPath: options.replaceFirstLineFromPage2.fontPath || null
        } : null,
        findAndReplace: options.findAndReplace ? {
            enabled: options.findAndReplace.enabled || false,
            replacements: options.findAndReplace.replacements || []
        } : null
    };

    try {
        // 验证参数 - Validate parameters
        if (config.iconWidth <= 0 || config.iconHeight <= 0) {
            throw new Error('图标尺寸必须为正数 (Icon dimensions must be positive numbers)');
        }
        if (config.margin < 0) {
            throw new Error('边距不能为负数 (Margin cannot be negative)');
        }

        // 验证第一行替换参数 - Validate first line replacement parameters
        if (config.replaceFirstLineFromPage2 && config.replaceFirstLineFromPage2.enabled) {
            const flConfig = config.replaceFirstLineFromPage2;
            if (!flConfig.text || flConfig.text.trim() === '') {
                throw new Error('替换文本不能为空 (Replacement text cannot be empty)');
            }
            if (flConfig.coverHeight <= 0) {
                throw new Error('遮盖区域高度必须为正数 (Cover height must be positive)');
            }
            if (flConfig.coverMargin < 0) {
                throw new Error('遮盖区域边距不能为负数 (Cover margin cannot be negative)');
            }
            if (flConfig.coverTopMargin < 0) {
                throw new Error('遮盖区域顶部边距不能为负数 (Cover top margin cannot be negative)');
            }
            if (flConfig.fontSize <= 0 || flConfig.fontSize > 72) {
                throw new Error('字体大小必须在 1-72 之间 (Font size must be between 1 and 72)');
            }
            if (flConfig.fontPath && !fs.existsSync(flConfig.fontPath)) {
                console.warn(`警告: 找不到字体文件 ${flConfig.fontPath},将使用默认字体`);
                flConfig.fontPath = null;
            }
        }

        // 验证查找替换参数 - Validate find and replace parameters
        if (config.findAndReplace && config.findAndReplace.enabled) {
            const frConfig = config.findAndReplace;
            if (!Array.isArray(frConfig.replacements)) {
                throw new Error('替换配置必须是数组 (Replacements must be an array)');
            }
            if (frConfig.replacements.length === 0) {
                console.warn('警告: 替换配置数组为空,跳过查找替换');
                config.findAndReplace.enabled = false;
            }

            // 验证每个替换配置项 - Validate each replacement config
            frConfig.replacements.forEach((replacement, index) => {
                if (!replacement.pageNumber || replacement.pageNumber < 1) {
                    throw new Error(`配置项 ${index + 1}: 页码必须 >= 1 (Page number must be >= 1)`);
                }
                if (!replacement.findContent || replacement.findContent.trim() === '') {
                    throw new Error(`配置项 ${index + 1}: 查找内容不能为空 (Find content cannot be empty)`);
                }
                if (replacement.replaceContent === undefined || replacement.replaceContent === null) {
                    throw new Error(`配置项 ${index + 1}: 替换内容不能为 null/undefined (Replace content cannot be null/undefined)`);
                }
                if (replacement.fontSize !== undefined && (replacement.fontSize <= 0 || replacement.fontSize > 72)) {
                    throw new Error(`配置项 ${index + 1}: 字体大小必须在 1-72 之间 (Font size must be between 1 and 72)`);
                }
                if (replacement.fontPath && !fs.existsSync(replacement.fontPath)) {
                    console.warn(`配置项 ${index + 1}: 找不到字体文件 ${replacement.fontPath},将使用默认字体`);
                    replacement.fontPath = null;
                }
            });
        }

        // 检查文件是否存在 - Check if files exist
        if (!fs.existsSync(inputPdfPath)) {
            throw new Error(`找不到 PDF 文件: ${inputPdfPath}`);
        }
        if (!fs.existsSync(iconPath)) {
            throw new Error(`找不到图标文件: ${iconPath}`);
        }

        // 检查首页图片文件(如果提供) - Check first page image file if provided
        if (config.firstPageImagePath && !fs.existsSync(config.firstPageImagePath)) {
            throw new Error(`找不到首页图片文件: ${config.firstPageImagePath}`);
        }

        console.log('开始处理 PDF 文件:', inputPdfPath);
        console.log(`图标尺寸: ${config.iconWidth}×${config.iconHeight} 点, 边距: ${config.margin} 点`);
        if (config.firstPageImagePath) {
            console.log(`首页替换图片: ${config.firstPageImagePath}`);
        }
        if (config.replaceFirstLineFromPage2 && config.replaceFirstLineFromPage2.enabled) {
            const fl = config.replaceFirstLineFromPage2;
            console.log(`第一行替换: "${fl.text}" (从第2页开始)`);
            console.log(`  遮盖区域: 高度=${fl.coverHeight}pt, 边距=${fl.coverMargin}pt, 顶部距离=${fl.coverTopMargin}pt`);
            console.log(`  字体大小: ${fl.fontSize}pt`);
        }

        // 加载 PDF 文件 - Load PDF file
        const pdfBytes = fs.readFileSync(inputPdfPath);
        const pdfDoc = await PDFDocument.load(pdfBytes);

        // 注册 fontkit 以支持自定义字体 - Register fontkit for custom fonts
        pdfDoc.registerFontkit(fontkit);

        // 加载图标图片 - Load icon image
        const iconBytes = fs.readFileSync(iconPath);
        const iconImage = await pdfDoc.embedPng(iconBytes);

        // 获取页面数量 - Get page count
        let pages = pdfDoc.getPages();
        const numPages = pages.length;
        console.log(`PDF 共 ${numPages} 页`);

        // (可选)查找并替换文本 - (Optional) Find and replace text
        if (config.findAndReplace && config.findAndReplace.enabled) {
            console.log('\n=== 开始查找和替换文本 ===');

            const frConfig = config.findAndReplace;
            console.log(`共 ${frConfig.replacements.length} 个替换任务`);

            try {
                // 提取 PDF 文本及位置 - Extract text with positions
                console.log('正在提取 PDF 文本...');
                const pageTexts = await extractTextWithPositions(inputPdfPath);
                console.log(`已提取 ${pageTexts.length} 页文本`);

                // 字体缓存 - Font cache
                const fontCache = new Map();

                // 加载默认字体 - Load default font
                const defaultFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
                fontCache.set('default', defaultFont);

                let successCount = 0;

                // 处理每个替换配置 - Process each replacement
                for (let i = 0; i < frConfig.replacements.length; i++) {
                    const replacement = frConfig.replacements[i];
                    const pageIndex = replacement.pageNumber - 1;  // 转换为0-based索引

                    console.log(`\n  [${i + 1}/${frConfig.replacements.length}] 第 ${replacement.pageNumber} 页: 查找 "${replacement.findContent}"`);

                    // 检查页码是否超出范围 - Check if page number is out of range
                    if (pageIndex >= numPages) {
                        console.warn(`    ✗ 页码超出范围 (PDF共 ${numPages} 页), 跳过`);
                        continue;
                    }

                    // 获取该页文本项 - Get text items for this page
                    const pageItems = pageTexts[pageIndex];
                    if (!pageItems || pageItems.length === 0) {
                        console.warn(`    ✗ 该页无文本内容, 跳过`);
                        continue;
                    }

                    // 查找文本 - Find text
                    const match = findTextInPage(pageItems, replacement.findContent);

                    if (!match) {
                        console.warn(`    ✗ 未找到文本`);
                        continue;
                    }

                    console.log(`    ✓ 找到文本 (位置: x=${match.items[0].x.toFixed(1)}, y=${match.items[0].y.toFixed(1)})`);

                    // 加载字体 - Load font
                    let font = defaultFont;
                    const fontKey = replacement.fontPath || 'default';

                    if (fontKey !== 'default') {
                        if (fontCache.has(fontKey)) {
                            font = fontCache.get(fontKey);
                        } else {
                            try {
                                const fontBytes = fs.readFileSync(replacement.fontPath);
                                font = await pdfDoc.embedFont(fontBytes);
                                fontCache.set(fontKey, font);
                                console.log(`    使用自定义字体: ${replacement.fontPath}`);
                            } catch (fontError) {
                                console.warn(`    字体加载失败, 使用默认字体: ${fontError.message}`);
                                font = defaultFont;
                            }
                        }
                    }

                    // 遮盖并替换文本 - Cover and replace text
                    const page = pages[pageIndex];
                    // 使用配置的 replaceWholeLine,默认为 true(替换整行)
                    const replaceWholeLine = replacement.replaceWholeLine !== undefined ? replacement.replaceWholeLine : true;
                    coverAndReplaceText(page, match, replacement, font, replaceWholeLine);

                    if (replacement.replaceContent === '') {
                        console.log(`    ✓ 已删除文本 (用白色矩形遮盖)`);
                    } else {
                        const replaceMode = replaceWholeLine ? '整行' : '仅匹配内容';
                        console.log(`    ✓ 已替换为 "${replacement.replaceContent}" (${replaceMode})`);
                    }

                    successCount++;
                }

                console.log(`\n✓ 完成查找替换 (成功 ${successCount}/${frConfig.replacements.length} 个)`);

            } catch (extractError) {
                console.error(`✗ PDF 文本提取失败: ${extractError.message}`);
                throw new Error(`PDF 文本提取失败, 无法执行查找替换: ${extractError.message}`);
            }
        }

        // (可选)替换第一页 - (Optional) Replace first page
        if (config.firstPageImagePath) {
            console.log('\n=== 开始替换第一页 ===');

            // 加载首页替换图片 - Load first page image
            const firstPageImageBytes = fs.readFileSync(config.firstPageImagePath);
            const firstPageImage = await pdfDoc.embedPng(firstPageImageBytes);

            // 获取原第一页的尺寸 - Get original first page dimensions
            const originalFirstPage = pages[0];
            const { width: pageWidth, height: pageHeight } = originalFirstPage.getSize();
            console.log(`原第一页尺寸: ${pageWidth.toFixed(0)}×${pageHeight.toFixed(0)} 点`);

            // 获取图片尺寸 - Get image dimensions
            const imageWidth = firstPageImage.width;
            const imageHeight = firstPageImage.height;
            console.log(`替换图片尺寸: ${imageWidth}×${imageHeight} 像素`);

            // 计算缩放比例和位置 - Calculate scaling and position
            const pageAspect = pageWidth / pageHeight;
            const imageAspect = imageWidth / imageHeight;

            let scaledWidth, scaledHeight, x, y;

            if (imageAspect > pageAspect) {
                // 图片较宽,以页面宽度为准 - Image is wider, scale to page width
                scaledWidth = pageWidth;
                scaledHeight = pageWidth / imageAspect;
                x = 0;
                y = (pageHeight - scaledHeight) / 2;
            } else {
                // 图片较高,以页面高度为准 - Image is taller, scale to page height
                scaledWidth = pageHeight * imageAspect;
                scaledHeight = pageHeight;
                x = (pageWidth - scaledWidth) / 2;
                y = 0;
            }

            console.log(`缩放后尺寸: ${scaledWidth.toFixed(0)}×${scaledHeight.toFixed(0)} 点`);
            console.log(`位置: x=${x.toFixed(0)}, y=${y.toFixed(0)}`);

            // 创建新的空白页 - Create new blank page
            const newFirstPage = pdfDoc.addPage([pageWidth, pageHeight]);

            // 在新页面上绘制图片 - Draw image on new page
            newFirstPage.drawImage(firstPageImage, {
                x: x,
                y: y,
                width: scaledWidth,
                height: scaledHeight
            });

            // 将新页面移动到索引 0 - Move new page to index 0
            const newPageIndex = pdfDoc.getPageCount() - 1;
            pdfDoc.insertPage(0, pdfDoc.getPage(newPageIndex));

            // 删除原第一页(现在在索引 1) - Remove original first page (now at index 1)
            pdfDoc.removePage(1);

            // 删除临时添加的页面(现在在最后) - Remove temporary page (now at the end)
            pdfDoc.removePage(pdfDoc.getPageCount() - 1);

            console.log('✓ 第一页已替换为图片');

            // 重新获取页面列表 - Refresh pages list
            pages = pdfDoc.getPages();
        }

        // (可选)替换第2页开始的第一行文本 - (Optional) Replace first line from page 2
        if (config.replaceFirstLineFromPage2 && config.replaceFirstLineFromPage2.enabled) {
            console.log('\n=== 开始替换第一行文本(从第2页开始) ===');

            const flConfig = config.replaceFirstLineFromPage2;

            // 检查是否有第2页 - Check if there is a page 2
            if (numPages < 2) {
                console.log('PDF 只有1页,跳过第一行替换');
            } else {
                // 加载字体 - Load font
                let font;
                try {
                    if (flConfig.fontPath) {
                        // 尝试加载自定义字体 - Try to load custom font
                        const fontBytes = fs.readFileSync(flConfig.fontPath);
                        font = await pdfDoc.embedFont(fontBytes);
                        console.log(`使用自定义字体: ${flConfig.fontPath}`);
                    } else {
                        // 使用默认字体 - Use default font
                        font = await pdfDoc.embedFont(StandardFonts.Helvetica);
                        console.log('使用默认字体: Helvetica');
                    }
                } catch (fontError) {
                    console.warn(`字体加载失败,使用默认字体: ${fontError.message}`);
                    font = await pdfDoc.embedFont(StandardFonts.Helvetica);
                }

                // 遍历第2页到最后一页 - Iterate from page 2 to last page
                for (let i = 1; i < numPages; i++) {  // 从索引1(第2页)开始
                    const page = pages[i];
                    const { width: pageWidth, height: pageHeight } = page.getSize();

                    // 计算遮盖矩形位置 - Calculate cover rectangle position
                    const coverX = flConfig.coverMargin;
                    const coverY = pageHeight - flConfig.coverHeight - flConfig.coverTopMargin;
                    const coverWidth = pageWidth - 2 * flConfig.coverMargin;
                    const coverHeight = flConfig.coverHeight;

                    // 验证遮盖区域在页面范围内 - Validate cover area is within page bounds
                    if (coverY < 0 || coverX < 0 || coverX + coverWidth > pageWidth) {
                        console.warn(`  第 ${i + 1} 页: 遮盖区域超出页面范围,跳过`);
                        continue;
                    }

                    // 绘制白色矩形遮盖第一行 - Draw white rectangle to cover first line
                    page.drawRectangle({
                        x: coverX,
                        y: coverY,
                        width: coverWidth,
                        height: coverHeight,
                        color: rgb(1, 1, 1),  // 白色 - White
                        borderWidth: 0
                    });

                    // 计算文本位置 - Calculate text position
                    let textX = flConfig.textX;
                    let textY = flConfig.textY;

                    if (textY === null) {
                        // 自动计算Y坐标:遮盖区域中央偏下一点 - Auto calculate Y: slightly below center of cover area
                        textY = coverY + coverHeight / 2 - flConfig.fontSize / 3;
                    }

                    // 验证文本位置在页面范围内 - Validate text position is within page bounds
                    if (textX < 0 || textX > pageWidth || textY < 0 || textY > pageHeight) {
                        console.warn(`  第 ${i + 1} 页: 文本位置超出页面范围,使用默认位置`);
                        textX = flConfig.coverMargin + 10;
                        textY = coverY + coverHeight / 2;
                    }

                    // 绘制替换文本 - Draw replacement text
                    page.drawText(flConfig.text, {
                        x: textX,
                        y: textY,
                        size: flConfig.fontSize,
                        font: font,
                        color: rgb(0, 0, 0)  // 黑色 - Black
                    });

                    console.log(`  第 ${i + 1}/${numPages} 页: 第一行已替换为 "${flConfig.text}"`);
                }

                console.log(`✓ 完成第一行替换 (处理了 ${numPages - 1} 页)`);
            }
        }

        // 遍历所有页面并添加图标 - Iterate through all pages and add icon
        console.log('\n=== 开始添加图标 ===');
        for (let i = 0; i < numPages; i++) {
            const page = pages[i];
            
            const { width, height } = page.getSize();

            // 计算右上角位置 - Calculate top-right position
            const x = width - config.iconWidth - config.margin;
            const y = height - config.iconHeight - config.margin;

            // 绘制图标 - Draw icon
            page.drawImage(iconImage, {
                x: x,
                y: y,
                width: config.iconWidth,
                height: config.iconHeight
            });

            console.log(`  第 ${i + 1}/${numPages} 页: 图标已添加 (${width.toFixed(0)}×${height.toFixed(0)} 页面)`);
        }

        // 保存修改后的 PDF - Save modified PDF
        const modifiedPdfBytes = await pdfDoc.save();
        fs.writeFileSync(outputPdfPath, modifiedPdfBytes);

        console.log(`\n✓ 处理完成! PDF 文件已保存: ${outputPdfPath}`);
        console.log(`  所有 ${numPages} 页均已添加图标`);
        if (config.findAndReplace && config.findAndReplace.enabled) {
            console.log(`  已完成查找替换 (${config.findAndReplace.replacements.length} 个任务)`);
        }
        if (config.firstPageImagePath) {
            console.log(`  第一页已替换为图片`);
        }
        if (config.replaceFirstLineFromPage2 && config.replaceFirstLineFromPage2.enabled && numPages >= 2) {
            console.log(`  第2-${numPages}页第一行已替换为 "${config.replaceFirstLineFromPage2.text}"`);
        }

    } catch (error) {
        console.error('\n✗ 处理失败:', error.message);

        // 提供针对性的错误提示 - Provide specific error hints
        if (error.message.includes('password')) {
            console.error('提示: 该 PDF 文件可能受密码保护,请先解密');
        } else if (error.message.includes('Invalid PDF')) {
            console.error('提示: PDF 文件可能已损坏或格式不正确');
        } else if (error.message.includes('Embed') || error.message.includes('PNG')) {
            console.error('提示: 图片文件可能不是有效的 PNG 格式');
        } else if (error.code === 'EACCES') {
            console.error('提示: 没有文件写入权限,请检查输出路径');
        }

        throw error;
    }
}

// 使用示例 - Usage example
// 用户可以修改这些路径来使用自己的文件
const inputFile = './sample.pdf';      // 输入 PDF 文件
const iconFile = './test-icon.png';     // PNG 图标文件
const outputFile = './output-with-icon.pdf';  // 输出 PDF 文件

// 配置选项(可选) - Configuration options (optional)
const options = {
    iconWidth: 10,    // 图标宽度(点)
    iconHeight: 10,   // 图标高度(点)
    margin: 10,       // 边距(点)
    firstPageImagePath: './first-page-test.png',  // 首页替换图片(可选,注释掉则不替换首页)

    // 第一行替换配置(可选) - First line replacement config (optional)
    replaceFirstLineFromPage2: {
        enabled: true,                // 启用第一行替换
        text: 'Hello World',          // 替换文本
        coverHeight: 30,              // 遮盖区域高度(点)
        coverMargin: 10,              // 遮盖区域左右边距(点)
        coverTopMargin: 10,           // 遮盖区域距页面顶部距离(点)
        textX: 50,                    // 文本 X 坐标
        textY: null,                  // 文本 Y 坐标(null=自动计算)
        fontSize: 12,                 // 字体大小
        fontPath: null                // 自定义字体路径(null=使用默认 Helvetica)
    },

    // 查找替换配置(可选) - Find and replace config (optional)
    findAndReplace: {
        enabled: true,                // 启用查找替换
        replacements: [
            {
                pageNumber: 4,                  // 页码(从1开始)
                findContent: '情绪状态分布',      // 要查找的文本
                replaceContent: '情绪状态分布',   // 替换后的文本(与查找内容相同)
                fontSize: 12,                   // 可选:字体大小(默认12)
                fontPath: '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'  // Arial Unicode支持中文
            },
            {
                pageNumber: 4,
                findContent: 'dddd',
                replaceContent: 'New Text 2'
            }
        ]
    }
};

// 执行图标添加 - Execute icon addition
// 只在直接运行时执行,作为模块引入时不执行 - Only execute when run directly
if (require.main === module) {
    (async () => {
        try {
            await addIconToPdf(inputFile, iconFile, outputFile, options);
        } catch (error) {
            console.error('\n转换过程出错:', error.message);
            process.exit(1);
        }
    })();
}

// 导出函数供外部使用 - Export for external use
module.exports = {
    addIconToPdf,
    extractTextWithPositions,
    findTextInPage,
    calculateBoundingBox,
    coverAndReplaceText
};
