<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

# 重要注意事项

## 开发规范
1. **中文回复**: 所有回复必须使用中文
2. **错误处理**: 使用统一的错误处理模式
3. **资源清理**: 及时清理临时文件和资源
4. **日志记录**: 添加详细的调试日志

## 文件处理
1. **文件验证**: 处理前验证文件格式和完整性
2. **临时文件**: 使用唯一命名并及时清理
3. **错误恢复**: 确保异常情况下的资源清理

## API设计
1. **响应格式**: 使用统一的JSON响应格式
2. **错误代码**: 使用标准化的错误代码
3. **参数验证**: 完整的输入参数验证
4. **CORS支持**: 正确配置跨域访问
