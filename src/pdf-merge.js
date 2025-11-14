const fs = require('fs');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const https = require('https');
const http = require('http');
const url = require('url');
const path = require('path');

// PDF 合并器 - 合并PDF文件和插入图片页面
// 在指定位置插入PDF页面或图片页面

// ========== 辅助函数模块 ==========

/**
 * 下载文件从URL到本地临时路径
 * Download file from URL to temporary local path
 *
 * @param {string} fileUrl - 文件URL
 * @param {string} localPath - 本地保存路径
 * @returns {Promise<string>} 下载的文件路径
 */
async function downloadFile(fileUrl, localPath) {
    return new Promise((resolve, reject) => {
        const parsedUrl = url.parse(fileUrl);
        const protocol = parsedUrl.protocol === 'https:' ? https : http;

        const options = {
            headers: {
                'User-Agent': 'PDF-Merge-API/1.0'
            }
        };

        const request = protocol.get(fileUrl, options, (response) => {
            // 处理重定向
            if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                console.log(`[下载] 重定向到: ${response.headers.location}`);
                return downloadFile(response.headers.location, localPath)
                    .then(resolve)
                    .catch(reject);
            }

            if (response.statusCode !== 200) {
                reject(new Error(`下载失败，HTTP状态码: ${response.statusCode}`));
                return;
            }

            const file = fs.createWriteStream(localPath);
            response.pipe(file);

            file.on('finish', () => {
                file.close();
                console.log(`[下载] 文件已下载: ${localPath}`);
                resolve(localPath);
            });

            file.on('error', (error) => {
                fs.unlink(localPath, () => {}); // 删除不完整的文件
                reject(error);
            });
        }).on('error', (err) => {
            fs.unlink(localPath, () => {}); // 删除不完整的文件
            reject(new Error(`网络错误: ${err.message}`));
        });

        request.setTimeout(30000, () => {
            request.destroy();
            fs.unlink(localPath, () => {});
            reject(new Error('下载超时'));
        });
    });
}

/**
 * 验证文件是否为有效的PDF格式
 * Validate if file is a valid PDF format
 *
 * @param {string} filePath - 文件路径
 * @returns {boolean} 是否为有效PDF
 */
function isValidPdfFile(filePath) {
    try {
        const stats = fs.statSync(filePath);
        console.log(`[验证] 文件大小: ${stats.size} bytes`);

        if (stats.size < 100) {
            console.log(`[验证] 文件太小，可能下载不完整`);
            return false;
        }

        // 使用更简单的方法读取文件头
        const buffer = fs.readFileSync(filePath, { start: 0, end: 7 });
        const header = buffer.toString('ascii', 0, 8);
        console.log(`[验证] 文件头: "${header}"`);

        const isValid = header.startsWith('%PDF');
        if (!isValid) {
            console.log(`[验证] 无效的PDF文件头`);
        }

        return isValid;
    } catch (error) {
        console.log(`[验证] 读取文件错误: ${error.message}`);
        return false;
    }
}

/**
 * 验证文件是否为有效的图片格式
 * Validate if file is a valid image format
 *
 * @param {string} filePath - 文件路径
 * @returns {boolean} 是否为有效图片
 */
function isValidImageFile(filePath) {
    try {
        const ext = path.extname(filePath).toLowerCase();
        return ['.png', '.jpg', '.jpeg'].includes(ext);
    } catch (error) {
        return false;
    }
}

/**
 * 计算插入位置的页面索引
 * Calculate the page index for insertion position
 *
 * @param {number} position - 位置参数
 * @param {number} totalPages - 总页数
 * @returns {number} 插入页面索引
 */
function calculateInsertPosition(position, totalPages) {
    if (position === 0) {
        return 0; // 在开头插入
    } else if (position === -1 || position >= totalPages) {
        return totalPages; // 在结尾插入
    } else {
        return Math.max(0, Math.min(position, totalPages)); // 在指定位置插入
    }
}

// ========== 主要合并函数 ==========

/**
 * 合并PDF文件到指定位置
 * Merge PDF file at specified position
 *
 * @param {string} targetPdfPath - 目标PDF文件路径
 * @param {string} sourcePdfPath - 源PDF文件路径
 * @param {number} position - 插入位置
 * @returns {Promise<Uint8Array>} 合并后的PDF字节数组
 */
async function mergePdfFiles(targetPdfPath, sourcePdfPath, position) {
    try {
        console.log(`[PDF合并] 开始合并: 目标=${targetPdfPath}, 源=${sourcePdfPath}, 位置=${position}`);

        // 加载目标PDF
        const targetPdfBytes = fs.readFileSync(targetPdfPath);
        const targetPdfDoc = await PDFDocument.load(targetPdfBytes);

        // 加载源PDF
        const sourcePdfBytes = fs.readFileSync(sourcePdfPath);
        const sourcePdfDoc = await PDFDocument.load(sourcePdfBytes);

        const targetPageCount = targetPdfDoc.getPageCount();
        const sourcePageCount = sourcePdfDoc.getPageCount();

        console.log(`[PDF合并] 目标PDF页数: ${targetPageCount}, 源PDF页数: ${sourcePageCount}`);

        // 计算插入位置
        const insertIndex = calculateInsertPosition(position, targetPageCount);
        console.log(`[PDF合并] 插入位置索引: ${insertIndex}`);

        // 复制源PDF的所有页面
        const sourcePages = await targetPdfDoc.copyPages(sourcePdfDoc, sourcePdfDoc.getPageIndices());

        // 在指定位置插入页面
        if (insertIndex === 0) {
            // 在开头插入：先添加源页面，再添加原目标页面
            const originalTargetPages = targetPdfDoc.getPages();

            // 先插入源页面
            for (let i = 0; i < sourcePages.length; i++) {
                targetPdfDoc.insertPage(i, sourcePages[i]);
            }
        } else if (insertIndex >= targetPageCount) {
            // 在结尾插入：直接添加源页面
            for (let i = 0; i < sourcePages.length; i++) {
                targetPdfDoc.addPage(sourcePages[i]);
            }
        } else {
            // 在中间插入：在指定位置插入源页面
            for (let i = 0; i < sourcePages.length; i++) {
                targetPdfDoc.insertPage(insertIndex + i, sourcePages[i]);
            }
        }

        console.log(`[PDF合并] 合并完成，总页数: ${targetPdfDoc.getPageCount()}`);

        // 保存合并后的PDF
        return await targetPdfDoc.save();

    } catch (error) {
        console.error(`[PDF合并] 合并失败: ${error.message}`);
        throw new Error(`PDF合并失败: ${error.message}`);
    }
}

/**
 * 将图片作为页面插入到PDF
 * Insert images as pages into PDF
 *
 * @param {string} targetPdfPath - 目标PDF文件路径
 * @param {Array<string>} imagePaths - 图片文件路径数组
 * @param {number} position - 插入位置
 * @returns {Promise<Uint8Array>} 合并后的PDF字节数组
 */
async function insertImagesAsPages(targetPdfPath, imagePaths, position) {
    try {
        console.log(`[图片插入] 开始插入图片: 目标=${targetPdfPath}, 图片数量=${imagePaths.length}, 位置=${position}`);

        // 加载目标PDF
        const targetPdfBytes = fs.readFileSync(targetPdfPath);
        const targetPdfDoc = await PDFDocument.load(targetPdfBytes);

        const targetPageCount = targetPdfDoc.getPageCount();
        const insertIndex = calculateInsertPosition(position, targetPageCount);

        console.log(`[图片插入] 目标PDF页数: ${targetPageCount}, 插入位置索引: ${insertIndex}`);

        // 处理每张图片
        const imagePages = [];
        for (let i = 0; i < imagePaths.length; i++) {
            const imagePath = imagePaths[i];
            console.log(`[图片插入] 处理图片 ${i + 1}/${imagePaths.length}: ${imagePath}`);

            // 读取图片
            const imageBytes = fs.readFileSync(imagePath);
            const ext = path.extname(imagePath).toLowerCase();

            let image;
            if (ext === '.png') {
                image = await targetPdfDoc.embedPng(imageBytes);
            } else if (ext === '.jpg' || ext === '.jpeg') {
                image = await targetPdfDoc.embedJpg(imageBytes);
            } else {
                throw new Error(`不支持的图片格式: ${ext}`);
            }

            // 创建新页面
            const page = targetPdfDoc.addPage();
            const { width: pageWidth, height: pageHeight } = page.getSize();

            // 计算图片缩放和位置（保持宽高比）
            const imageWidth = image.width;
            const imageHeight = image.height;
            const imageAspect = imageWidth / imageHeight;
            const pageAspect = pageWidth / pageHeight;

            let drawWidth, drawHeight, drawX, drawY;

            if (imageAspect > pageAspect) {
                // 图片较宽，以页面宽度为准
                drawWidth = pageWidth * 0.9; // 留10%边距
                drawHeight = drawWidth / imageAspect;
                drawX = (pageWidth - drawWidth) / 2;
                drawY = (pageHeight - drawHeight) / 2;
            } else {
                // 图片较高，以页面高度为准
                drawHeight = pageHeight * 0.9; // 留10%边距
                drawWidth = drawHeight * imageAspect;
                drawX = (pageWidth - drawWidth) / 2;
                drawY = (pageHeight - drawHeight) / 2;
            }

            // 绘制图片
            page.drawImage(image, {
                x: drawX,
                y: drawY,
                width: drawWidth,
                height: drawHeight
            });

            console.log(`[图片插入] 图片 ${i + 1} 已添加: 尺寸=${drawWidth.toFixed(0)}×${drawHeight.toFixed(0)}`);

            // 保存新创建的页面（稍后会移动到正确位置）
            const newPageIndex = targetPdfDoc.getPageCount() - 1;
            imagePages.push(targetPdfDoc.getPage(newPageIndex));
        }

        // 将图片页面移动到正确位置
        if (insertIndex === 0) {
            // 在开头插入：先移动图片页面，然后删除临时页面
            const originalTargetPages = targetPdfDoc.getPages();
            for (let i = 0; i < imagePages.length; i++) {
                targetPdfDoc.insertPage(i, imagePages[i]);
            }
            // 删除临时添加的页面（现在在最后）
            for (let i = 0; i < imagePages.length; i++) {
                targetPdfDoc.removePage(targetPdfDoc.getPageCount() - 1);
            }
        } else if (insertIndex >= targetPageCount) {
            // 在结尾插入：页面已经在正确位置，无需移动
            console.log(`[图片插入] 图片页面已在末尾位置`);
        } else {
            // 在中间插入：移动到指定位置
            for (let i = 0; i < imagePages.length; i++) {
                targetPdfDoc.insertPage(insertIndex + i, imagePages[i]);
            }
            // 删除临时添加的页面（现在在最后）
            for (let i = 0; i < imagePages.length; i++) {
                targetPdfDoc.removePage(targetPdfDoc.getPageCount() - 1);
            }
        }

        console.log(`[图片插入] 插入完成，总页数: ${targetPdfDoc.getPageCount()}`);

        // 保存合并后的PDF
        return await targetPdfDoc.save();

    } catch (error) {
        console.error(`[图片插入] 插入失败: ${error.message}`);
        throw new Error(`图片插入失败: ${error.message}`);
    }
}

/**
 * 执行PDF合并操作
 * Execute PDF merge operation
 *
 * @param {Object} mergeConfig - 合并配置
 * @param {string} mergeConfig.inputPdfUrl - 输入PDF URL
 * @param {number} mergeConfig.position - 插入位置
 * @param {string} mergeConfig.type - 类型："pdf" 或 "image"
 * @param {string} mergeConfig.sourceUrl - 源PDF URL（PDF类型）
 * @param {Array<string>} mergeConfig.sourceUrls - 源图片URL数组（图片类型）
 * @param {string} mergeConfig.outputPath - 输出文件路径
 * @returns {Promise<string>} 输出文件路径
 */
async function mergePdfOperation(mergeConfig) {
    const tempFiles = [];

    try {
        console.log(`[合并操作] 开始合并操作:`, mergeConfig);

        // 验证必需参数
        if (!mergeConfig.inputPdfUrl) {
            throw new Error('缺少必需参数: inputPdfUrl');
        }
        if (mergeConfig.position === undefined || mergeConfig.position === null) {
            throw new Error('缺少必需参数: position');
        }
        if (!mergeConfig.type || !['pdf', 'image'].includes(mergeConfig.type)) {
            throw new Error('无效的type参数，必须是 "pdf" 或 "image"');
        }
        if (mergeConfig.type === 'pdf' && !mergeConfig.sourceUrl) {
            throw new Error('PDF类型需要提供sourceUrl参数');
        }
        if (mergeConfig.type === 'image' && (!mergeConfig.sourceUrls || !Array.isArray(mergeConfig.sourceUrls) || mergeConfig.sourceUrls.length === 0)) {
            throw new Error('图片类型需要提供sourceUrls数组参数');
        }

        // 验证position参数
        if (typeof mergeConfig.position !== 'number' || mergeConfig.position < -1) {
            throw new Error('position参数必须是-1或非负整数');
        }

        // 下载输入PDF
        const inputPdfPath = mergeConfig.outputPath.replace('.pdf', '-input.pdf');
        tempFiles.push(inputPdfPath);
        await downloadFile(mergeConfig.inputPdfUrl, inputPdfPath);

        if (!isValidPdfFile(inputPdfPath)) {
            throw new Error('输入文件不是有效的PDF格式');
        }

        let resultPdfBytes;

        if (mergeConfig.type === 'pdf') {
            // PDF合并模式
            console.log(`[合并操作] 执行PDF合并模式`);

            // 下载源PDF
            const sourcePdfPath = mergeConfig.outputPath.replace('.pdf', '-source.pdf');
            tempFiles.push(sourcePdfPath);
            await downloadFile(mergeConfig.sourceUrl, sourcePdfPath);

            if (!isValidPdfFile(sourcePdfPath)) {
                throw new Error('源文件不是有效的PDF格式');
            }

            // 执行PDF合并
            resultPdfBytes = await mergePdfFiles(inputPdfPath, sourcePdfPath, mergeConfig.position);

        } else if (mergeConfig.type === 'image') {
            // 图片插入模式
            console.log(`[合并操作] 执行图片插入模式`);

            // 下载所有图片
            const imagePaths = [];
            for (let i = 0; i < mergeConfig.sourceUrls.length; i++) {
                const imageUrl = mergeConfig.sourceUrls[i];
                // 根据URL确定文件扩展名
                const urlExt = path.extname(new URL(imageUrl).pathname).toLowerCase();
                const fileExt = urlExt === '.png' || urlExt === '.jpg' || urlExt === '.jpeg' ? urlExt : '.png';
                const imagePath = mergeConfig.outputPath.replace('.pdf', `-image-${i}${fileExt}`);
                tempFiles.push(imagePath);

                await downloadFile(imageUrl, imagePath);

                if (!isValidImageFile(imagePath)) {
                    throw new Error(`文件 ${imageUrl} 不是有效的图片格式`);
                }

                imagePaths.push(imagePath);
            }

            // 执行图片插入
            resultPdfBytes = await insertImagesAsPages(inputPdfPath, imagePaths, mergeConfig.position);
        }

        // 保存结果
        fs.writeFileSync(mergeConfig.outputPath, resultPdfBytes);

        console.log(`[合并操作] 合并完成: ${mergeConfig.outputPath}`);

        return mergeConfig.outputPath;

    } catch (error) {
        console.error(`[合并操作] 操作失败: ${error.message}`);
        throw error;

    } finally {
        // 清理临时文件
        tempFiles.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                    console.log(`[清理] 已删除临时文件: ${filePath}`);
                } catch (err) {
                    console.warn(`[清理] 删除临时文件失败 ${filePath}: ${err.message}`);
                }
            }
        });
    }
}

// ========== 导出模块 ==========

module.exports = {
    mergePdfOperation,
    mergePdfFiles,
    insertImagesAsPages,
    downloadFile,
    calculateInsertPosition,
    isValidPdfFile,
    isValidImageFile
};