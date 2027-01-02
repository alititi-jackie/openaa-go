# OpenAA Go 开发规范（必须遵守）

适用范围：go.openaa.com（本仓库）。全站 UI 以共享仓库 openaa-ui 为唯一标准；本站不自带与 ui 重复的样式或组件实现，ui 里没有的先收编进 ui 再接入。

## 1. 框架与主题

- 构建时由 tools/sync-home-ui.mjs 按固定 revision 同步 openaa-ui，禁止运行时跨站加载。改样式只改 ui，改完升 ui 版本、本站升钉版才生效。
- 内页走 ui 的 .oa-layout：响应式版心 560 / 768 起 760 / 1024 起 960 / 1280 起 1040，主体透明（底色透出），左右柱线 #1976d2，线条色统一 --oa-border（#d5dce6），品牌蓝 #1a73e8。普通页面使用 data-go-header、data-go-footer 占位，公共外壳只由 tools/build.mjs 套用 openaa-ui 模板，禁止新增独立模板。
- 主题三层：底色层 = ui 令牌平色（--oa-surround）；装饰层 = 节日效果，只在 ui 的 themes/theme.css 一处实现（固定淡晕层 + 左右挂饰），全站含首页共用；内容层 = 白卡片 + --oa-border。
- 主题与节日开关由 ui 的 themes/config.json 管理，本站不得自改；节日试开试关都改 ui 配置。
- 页首、页脚、导航用 ui 组件（oa-header / oa-sitenav / oa-subnav / oa-footer）；页脚由构建注入且必须挂在柱子层（不得落在 .wrap 窄柱内），页脚文案改动须同步 guides、places、travel 三处构建模板。

## 2. 首页

- 首页保留独立布局与冻结区：顶部首屏（图标行、Logo 与标语、搜索框、引擎切换、快捷圆钮、OpenAA.com 链接）样式与结构无明确指令不动；保留独立 PWA 与 home-preview.html。
- 首页布局归本站 index 样式，绘制归 ui（theme.css + go-home.css）；首页加载 theme.css（tools/build.mjs 注入，排在 go-home.css 前）。go-home.css 只保留首页绘制接口变量（--bg / --brand / --soft / --accent 等），不得再自建节日实现。

## 3. 链接与页面

- 家族链接名单以 ui 的 sites.json 为准（8 条：OpenAA / Go搜索 / EN英语 / Nav导航 / DMV题库 / Tools工具 / Box百宝箱 / Number手机靓号），菜单与页脚不得自行增减。
- 404 用 ui templates/404.html 的无壳独立版，样式内联进页面。
- 保留原 URL、SEO 元数据与 canonical；新增栏目在 tools/sections.json 登记；指南分享使用 /guides/share.js。
- 根 sitemap.xml 是生成器输入，只放非指南条目，不得把生成后的全量 sitemap 推回仓库。禁止重新提交地名及旅游的生成 HTML、生成索引与同步的公共资源。
- 构建先按固定版本同步共享资源，再生成页面、Sitemap 与搜索索引，校验通过才发布。公共资源由构建同步，不提交生成文件。

## 4. 发布与验收

- 仅发布 go.openaa.com，无备用域名；只发布 dist，不提交 dist、screens、node_modules 或 .go-cache。
- CI 固定 Node 22.23.5 / npm 10.9.9，提交 package-lock.json，使用 npm ci --ignore-scripts。发布前执行 node tools/build.mjs（内部双次构建一致性校验，并校验地名源数据、产物及索引），执行 node --test places/tools/validate.test.mjs，浏览器回归使用 tools/browser-test.mjs。
- 改动后必须渲染实测（量实际尺寸与颜色），不得只比 CSS 文本；提交成功不等于部署成功，未验证的项目必须明确说明。
- 推送后把 GitHub Actions 部署链接发给站长。任何例外必须事先获得项目负责人批准。
