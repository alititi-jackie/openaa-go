# Go 站 Astro 迁移前盘点（待站长确认）

正式源提交 `fac3ac43603783833b86bdeb798ac8785a2d01f2`。实际证据为 [Pages 运行 48299584790](https://github.com/alititi-jackie/openaa-go/actions/runs/48299584790) 上传的 github-pages-1 发布包（ID 16283010342）。直接解开 ZIP 中的 artifact.tar 枚举文件，交叉读取发布包里的 sitemap.xml、search-index.json 和所有 HTML。routes.csv 每条对应一个物理文件；目录页用公开的末尾斜杠地址，不把 index.html 再登记为第二页。seo.csv 保存逐页 title、description、canonical；空值保留。目标列只是迁移约定，尚无 Astro 构建结果。

## 页数及特殊入口

|分类|HTML 数|数据来源及迁移要求|
|---|---:|---|
|首页|1|index.html 及 assets/home-actions.js；保留首屏 DOM、搜索行为、储存键、Logo 探索和四个悬浮键|
|生活指南|108|guides/index.html 和 107 篇 HTML；先抽列表页和 /guides/dmv/dmv-6dian-shenfen.html 为样板。正文、锚点、相对链接、SEO 从原文件提取，样式按用途归并|
|地名|109|places/tools/build.mjs 实际读取 geo-states.json（51）和 places-curated.json（45），均在 places/data/；另有随包发布的 states-zh.json（51）。pinyin-pro 参与生成，地名搜索索引含 96 条。保留州、地名、FAQ、中文名、搜索等路由|
|旅游|12|travel/tools/build.mjs，travel/data/articles.json 10 条、images.json 10 条。栏目首页、纽约首页、10 篇文章，保留图片许可、来源、alt 和文章间链接|
|导航|6|nav/ 下 shop、apps、ai、bank、dmv 五个页面及 onegobuy 兼容跳转。保持 .html 后缀|
|关于、反馈、隐私|3|各目录 index.html；反馈按原有参数与编码生成 mailto|
|独立 404、验证文件|2|404 由固定版 UI templates/404.html 生成，套用现有站名与同站首页链接。验证文件须原样复制纯文本|
|完整首页预览|1|构建器在 sitemap、搜索及常规计数后从首页派生 home-preview.html；UI 预览中心依赖它|
|最终发布合计|242|常规计数 241，另有预览 1|

根 sitemap 237 条；未收录五个物理入口为 /404.html、百度验证页、/nav/onegobuy.html、/places/search/ 及 /home-preview.html。站内搜索索引 233 条，相比 sitemap 另排除 /、/about/、/feedback/、/privacy/。保留 /guides/sitemap.xml 和已有空兼容 /places/sitemap.xml。旧购物页继续 noindex，canonical 及自动跳转目标均为 /nav/shop.html。

## 公共依赖与功能点验清单

- 版本：openaa-ui VERSION 0.16.5，Go 同步脚本锁定 c9bfa34074901f168a7e2fef6e63aa6eec0371fd。沿用本地构建时同步。themes/config.json 的基础主题为 classic，纽约时区，三个活动均关闭。七站名单从该提交 sites.json 读取。
- 公共外壳：tools/build.mjs、tools/sync-home-ui.mjs、tools/sections.json 和 assets/go-shell.js；保留原版模板、徽标、SVG、名单、菜单键盘及点击行为，分享与 toast、安装、返回顶部与上一页。页脚置于整柱。首页具有单独布局；独立 404 维持无外壳。
- 主题：同步 tokens/layout/header/footer/navigation/controls/content/feedback、subnav、顶部进度、指南阅读进度、theme.css 和 go-home.css。按事件开关验证实际主题，日期问候单独点验。classic 色值、四档柱宽、列表 16px 留白和文章宽度按施工规格测量。
- 首页/PWA：搜索引擎切换与跳转、快捷入口展开、菜单与分享、独立安装键；保留 site.webmanifest、sw-go.js 的路径、scope 和用户已有 localStorage/sessionStorage 状态。以普通与已安装模式测试，预览页面单独测试。
- 指南：栏目目录、文章内锚点、分享及阅读进度。导航：测试二级导航高亮、吸顶滑动、分类与过滤、外链；APP 页测自动平台识别、手动切换、中英文和无结果，关键词须进入对应商店搜索 URL。
- 地名：生成页面、中文/英文/拼音搜索、结果与详情互链。旅游：城市与文章导航、图片和授权信息。静态页：测试反馈参数、联系跳转、隐私和关于链接。保留 canonical、JSON-LD、Open Graph、robots、站长验证及图片/下载资源。
- 构建与检查：现有指南链接/锚点、旅游数据与图片 alt、站内目标存在性、索引与 sitemap、双构建结果一致、主题与图标断言、菜单与 APP 搜索、首页布局及节日预览测试全部移植。现有对齐测试在 768/1024px 对五个栏目容器量左缘，最大差 2px；样板另量实际标题、面包屑、首卡、列表 +16、文章 992/960 和要求的各断点。发布仍用当前 Pages 构件名配对。
- 对照方法：用旧发布包作冻结样本。新构建逐条核对 routes.csv、seo.csv，并逐页比较正文节点文字顺序、图片及 alt、链接目标与锚点、结构化数据；允许框架标记变化，内容差异逐条报批。每栏目单独构建，样板通过后才扩展到下一栏。

## 当前交付状态

已完成发布产物、功能和源码盘点。Astro 骨架及所有栏目均待迁；未产生新旧渲染差异报告。此阶段验证的是文件和代码，未逐个 URL 对线上发起 HTTP 检查，未进行手机真机交互或像素量测。待站长确认计数口径与样板范围。