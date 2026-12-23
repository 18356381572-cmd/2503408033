 AI 交互记录

课程：信息系统分析与设计
项目：ClassFlow 数字教材网页部署与课程设计文档交付
工具：豆包

 一、人机分工说明
本人负责：需求整理、文档核对与修改确认、GitHub 仓库操作与部署、浏览器实际验证与截图。
AI 负责：文档初稿撰写辅助、网页报错原因分析、修改方案建议、格式整理。
所有交付内容均经本人阅读、核对、实际执行后确认。以下记录为真实交互过程的整理，未做事后补造或篡改。

二、交互记录
阶段1 Week14 四份设计文档（D1-D4）
本人：告知只需要完成 week14 的任务，想要一步步操作，拿满分。
AI：说明 week14 是规划可行性、需求分析、总体设计、详细设计四份文档，讲解本地建文件夹、新建文本文档，改成 `.md` 的方法。
<img width="1703" height="1146" alt="局部截取_20261218_200219" src="https://github.com/user-attachments/assets/1cf5f031-1c56-49a1-ab90-d95b9a6a4dbb" />


本人：建好文件夹、建好文本文档，想要可以直接复制的文档内容。
AI：依次给出规划可行性、需求分析、总体设计、详细设计完整 Markdown 文本，包含项目介绍、Mermaid 图表。
<img width="1565" height="822" alt="局部截取_20261218_200243" src="https://github.com/user-attachments/assets/e5c101de-0561-4b29-b3e8-30de4a9df063" />


本人：遇到问题：文件后缀显示 txt、Mermaid 图表变成黑色代码块渲染不出、不知道怎么替换文档内容、修改架构图。
AI：解释 Windows 隐藏扩展名问题、Mermaid 渲染规则，提供可以直接复制替换的流程图、架构图代码，一步步教替换、预览。
<img width="1653" height="1074" alt="局部截取_20261218_200317" src="https://github.com/user-attachments/assets/84c43753-fc84-4f94-9575-9a421a8fd3b3" />


本人：依次确认第二份、第三份文档是否正确，确认图表。
AI：核对文档格式，提示预览检查图表是否正常。
<img width="1541" height="672" alt="局部截取_20261218_200401" src="https://github.com/user-attachments/assets/d867d898-0b4e-41a0-bb72-bafa8617846d" />


 阶段2 网页部署状态确认
本人：上传 GitHub Pages 设置页截图，询问部署是否成功。
AI：指出页面提示 "currently being built"，属于构建中，既非成功也非失败；建议等待并刷新页面，出现 Visit site 按钮即部署完成；同时说明 Save 按钮置灰是因为配置与已保存内容一致，不是故障。
<img width="1812" height="1127" alt="局部截取_20261218_195543" src="https://github.com/user-attachments/assets/8411b309-f48b-47b9-b24b-8edb7a2b15bb" />


本人：上传 Pages 页面截图（已出现访问链接）。
AI：确认部署成功，给出站点地址，提示访问的是仓库根目录首页。
<img width="1805" height="1124" alt="局部截取_20261218_195621" src="https://github.com/user-attachments/assets/8539170a-4f4c-415d-af4e-0024f6d3d840" />


阶段3 页面入口与文件结构确认
本人：上传教材首页截图，询问是哪个链接、页面在哪一栏。
AI：说明该页面为教材首页而非签到功能页；通过仓库文件列表截图判断所有文件均位于根目录，无需拼接子路径，并提示检查 index.html 中 JS 的引用写法是否带多余的 "../"。
<img width="1706" height="1140" alt="局部截取_20261218_195659" src="https://github.com/user-attachments/assets/149966aa-7dfe-43a1-8f22-84146b3869f4" />


阶段4 控制台报错排查
本人：上传 F12 控制台截图，出现多条 404。
AI：逐条拆解报错：classflow-modify.js 404 为核心问题，favicon.ico 404 不影响功能，503 为 Pages 服务临时抖动。要求核对仓库中 JS 文件的真实文件名与位置，并说明文件名大小写、拼写必须完全一致。
<img width="1736" height="1074" alt="局部截取_20261218_195718" src="https://github.com/user-attachments/assets/99ee3f97-a7b3-4152-9da2-8f9e693cb052" />


 阶段5文件修复与验证
本人：上传修复后的控制台截图。
AI：确认 JS 已正常加载；针对 favicon 建议在 head 中加 <link rel="icon" href="data:,"> 消除图标请求。
本人：要求生成完整 index.html。
AI：输出去掉不存在 style.css 引用、修正 JS 文件名、补充 favicon 声明的完整文件内容，并提示提交后需等待 1~3 分钟部署、用 Ctrl+F5 强制刷新验证。
本人：确认控制台无报错。
<img width="1760" height="1104" alt="局部截取_20261218_195818" src="https://github.com/user-attachments/assets/5ab850c0-a89e-4122-80ec-17eaf6807d8e" />


阶段6后续交付内容梳理
本人：询问任务1-4完成后的后续工作。
AI：按课程交付链梳理：系统实施文档、系统测试报告、项目管理与系统评价文档、README 与配套证据，并逐份给出内容要点与提交步骤。
<img width="1457" height="1089" alt="局部截取_20261218_195851" src="https://github.com/user-attachments/assets/2a84bb44-6207-43e4-b1cf-3f15d007f37c" />

 阶段7 评分规则风险核对
本人：上传课程项目评分标准截图。
AI：对照规则指出风险点：AI 辅助需如实声明、不得伪造或补造交互记录、文档描述须与实际成果一致、仓库不得堆放临时截图、提交须走课程仓库 Issue 并附完整仓库地址。
 三、核验记录
| 核验项 | 核验方式 | 结果 |
| ---- | ---- | ---- |
| 页面资源加载正常 | 浏览器 F12 控制台检查，无 404 | 通过 |
| JS 引用路径正确 | 对照仓库文件名逐字核对 | 通过 |
| 页面展示与链接跳转 | 实际访问页面，点击章节卡片 | 通过 |
| 文档与实际成果一致 | 逐份文档与仓库文件、部署过程对照 | 通过 |
| 交付文件齐全 | 按 D1~D8 清单核对仓库目录 | 通过 |
