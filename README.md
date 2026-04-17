# Postman ZH Builder

把官方 macOS `Postman.app` 重建成一个可并存的中文私有版，方便每次官方更新后重新生成。

这个仓库只放构建脚本、缓存词典和说明，不包含官方应用二进制，也不包含运行产物和用户数据。

## 适用范围

- 系统：macOS
- 官方应用默认位置：`/Applications/Postman.app`
- Node.js：建议 `>= 18`

## 目录说明

- `build_postman_zh.js`
  主构建脚本
- `cache/overlay-translation-cache.json`
  构建期翻译缓存，官方版本更新后可继续复用，减少重复翻译
- `dist/`
  构建输出目录
- `.build/`
  临时解包目录

## 快速开始

### 1. 用官方 DeepL 做构建期翻译

```bash
export DEEPL_AUTH_KEY='你的 DeepL key'
node build_postman_zh.js
```

### 2. 只用已有缓存构建

```bash
node build_postman_zh.js
```

### 3. 构建后打开

```bash
open "dist/Postman ZH.app"
```

## 应用界面

构建后的应用界面示意：

![Postman ZH 主界面](./postman-zh-main-ui.png)

## 可选环境变量

- `DEEPL_AUTH_KEY`
  构建期走官方 DeepL
- `DEEPL_API_BASE_URL`
  自定义 DeepL 端点
- `DEEPLX_TRANSLATE_URL`
  可选。给运行时长尾补翻译用，不建议把私有端点直接写进仓库
- `SOURCE_APP`
  官方 Postman 路径，默认 `/Applications/Postman.app`
- `DIST_DIR`
  输出目录，默认 `dist`
- `CACHE_DIR`
  缓存目录，默认 `cache`
- `DEST_APP_NAME`
  输出应用名，默认 `Postman ZH.app`
- `PRIVATE_BUNDLE_ID`
  私有包 id，默认 `com.postmanlabs.mac.zh`
- `PRIVATE_URL_NAME`
  私有 URL handler name

## 更新 Postman 后怎么做

### 日常更新

1. 先更新官方 `Postman.app`
2. 保留 `cache/overlay-translation-cache.json`
3. 重新执行 `node build_postman_zh.js`
4. 打开新的 `dist/Postman ZH.app`

### 什么时候需要重新补词典

- 官方版本 UI 结构变化很大
- 新增了一批以前没见过的功能页
- 你换了翻译服务，想重新洗一遍缓存

## 开源分享建议

- 提交 `build_postman_zh.js`
- 提交 `cache/overlay-translation-cache.json`
- 提交 `README.md` 和 `.gitignore`
- 不要提交 `dist/`
- 不要提交 `.build/`
- 不要提交任何 `UserData/`
- 不要把 `DEEPL_AUTH_KEY`、`DEEPLX_TRANSLATE_URL` 写死进代码

## 备注

- 当前脚本默认不会碰官方 `/Applications/Postman.app`
- 运行时动态翻译只支持可选的 `DEEPLX_TRANSLATE_URL`
- 官方 DeepL 只用于构建期，避免把密钥打进应用
