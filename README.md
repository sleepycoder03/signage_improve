# Signage Improve

## 本地运行

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
```

打开 `apps/web/.env.local`，填写你的第三方 OpenAI 兼容接口配置：

```dotenv
AI_API_KEY=你的第三方密钥
AI_BASE_URL=https://第三方平台提供的地址/v1
AI_VISION_MODEL=gpt-5.6-sol
AI_API_MODE=chat-completions
```

`AI_BASE_URL` 应填写 API 基础地址，例如 `https://example.com/v1`。如果平台给的是完整地址 `https://example.com/v1/chat/completions`，程序也会自动转换成基础地址。

大多数第三方平台使用 `chat-completions`。只有第三方文档明确说明支持 OpenAI Responses API 时，才设置：

```dotenv
AI_API_MODE=responses
```

不要把真实密钥发送到聊天、写进前端代码或提交到 Git。填写配置后必须停止并重新启动网站：

```bash
pnpm --dir apps/web dev
```

浏览器访问 `http://localhost:3000`。新建分析页位于 `http://localhost:3000/analysis/new`。

## 图片标识识别

上传 JPG、PNG 或 WebP 图片后，页面会把图片提交到服务端路由 `/api/analysis/detect`。服务端调用配置的第三方视觉模型返回候选标识及边界框，浏览器负责叠加候选框和显示所选区域的提取预览。密钥只保存在服务端，图片仅在请求内存中处理，不写入项目磁盘。
