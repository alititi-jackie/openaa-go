# 指南 Astro 样板

确认的基线提交为 fac3ac43603783833b86bdeb798ac8785a2d01f2，全量 URL 与 SEO 表在 audit/astro-baseline-20261209 分支的 docs/astro-baseline 下。

## 已迁

- /guides/：Astro 内容集合保存 SEO、栏目和链接数据，页面模板渲染目录，原有展开、键盘和哈希交互来自原站脚本。
- /guides/dmv/dmv-6dian-shenfen.html：内容集合保存 SEO、文章标题、段落、列表、文内锚点、相关链接及来源。保留原有富文本标记和文案；布局、公共资源和栏目样式单独维护。

## 构建

Node 22.12+；npm install 后运行 npm run build。两个样板均由 Astro 静态生成。astro-go/routes.json 显式映射目录首页及 .html 深链；仅映射后的文件进入 dist。共享模板及图标来自现有同步步骤。除两个样板外，其他入口继续使用原有构建，包括 106 篇其他指南、独立首页及其预览、地名、旅游、导航、静态页、404 和验证文件。产物只发布在原域名。

## 样板验收

tools/check-astro-pilot.mjs 对确认版 dist 和新 dist 比较全部 HTML 路径、正文、元数据、JSON-LD、链接、图片及锚点，以及根/指南 sitemap 和全站搜索索引。实际浏览器对两个样板的 390、768、1024、1440px 整页截图进行字节比较，列表展开 DMV 栏目后截图。其余功能沿用原 CI。第一轮检查 48306195432 已通过，未发现上述范围内的差异。首页/其他栏目尚未 Astro 化，批量迁移须待样板验收。