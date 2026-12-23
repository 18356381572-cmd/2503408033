# GitHub 网页手动改动清单

> 在 GitHub 网页上改文件，不用下载 zip。每处都给「搜索原文 → 替换为」。
> **重要**：改完必须做第 0 步部署，否则你打开 `dsdh-ar.github.io`（老师原版）永远看不到效果。

---

## 第 0 步（最关键）：先搞清楚你在看谁的网页

你截图地址栏是 `dsdh-ar.github.io/ISAD` —— 这是**老师的网页**，不是你的。你改自己仓库的文件，老师网页不会变。

**正确做法**：把你的仓库 `isad-class-flow-final` 开启 GitHub Pages，然后访问**你自己的地址**：

```
https://18356381572-cmd.github.io/isad-class-flow-final/html教材/index.html
```

开启方法：仓库页面 → 顶部 **Settings** → 左侧 **Pages** → Build and deployment 里 Source 选 **Deploy from a branch**，Branch 选 **main**、目录选 **/(root)** → **Save**。等 1-2 分钟生效。

> 下面所有改动改完并提交后，都要通过这个**你自己的地址**看效果。

---

## 进入编辑器的方法

仓库里点开某个文件 → 右上角点 **铅笔图标**（Edit this file）→ 在编辑框里改 → 拉到最底部 **Commit changes** 提交。

---

## 改动 A：删掉「丁家友」署名

文件：`html教材/index.html`

- 搜索：`信息资源管理专业·丁家友`
- 替换为：`信息资源管理专业`

---

## 改动 B：仓库链接换成你自己的

文件：`html教材/index.html`

- 搜索：`https://github.com/DSDH-Python/ISAD`
- 替换为：`https://github.com/18356381572-cmd/isad-class-flow-final`

---

## 改动 C：classflow.js 里的 3 处链接

文件：`classflow.js`，在编辑器里用 `Ctrl+F`（Mac 用 `Cmd+F`）搜索，逐个替换。

**C-1**
- 搜索：`https://api.github.com/repos/DSDH-Python/ISAD`
- 替换为：`https://api.github.com/repos/18356381572-cmd/isad-class-flow-final`

**C-2**
- 搜索：`将当前名单直接提交到线上仓库 <code>DSDH-Python/ISAD</code>`
- 替换为：`将当前名单直接提交到线上仓库 <code>18356381572-cmd/isad-class-flow-final</code>`

**C-3**
- 搜索：`https://github.com/DSDH-Python/ISAD/blob/`
- 替换为：`https://github.com/18356381572-cmd/isad-class-flow-final/blob/`

---

## 改动 D：让预览阶段就能识别问题行（你截图抱怨的功能）

文件：`classflow.js`

1. 搜索 `function renderPreview(parsed){`，找到这个函数
2. 从这一行开始，一直到函数结束的那个 `}`（后面紧跟着 `function confirmImport(parsed){`），把**整段**选中删除
3. 粘贴下面这段完整代码：

```javascript
  function renderPreview(parsed){
    var box = byId("cfPreview");
    if(!box) return;
    var guess = guessMapping(parsed);
    var keys = ["序号", "学号", "姓名", "专业", "状态", "备注"];
    var selects = parsed.header.map(function(h, i){
      return '<select data-col="' + i + '" aria-label="第' + (i + 1) + '列映射">' +
        '<option value="">不使用</option>' +
        keys.map(function(k){ return '<option value="' + k + '"' + (guess[k] === i ? " selected" : "") + '>' + k + "</option>"; }).join("") +
        "</select>";
    }).join("");
    var head = "<tr>" + selects + "</tr><tr>" + parsed.header.map(function(h){ return "<th>" + esc(h) + "</th>"; }).join("") + "</tr>";

    // A1（预览增强）：按当前列映射跑校验器，把问题行高亮并标注原因
    var vmap = {};
    keys.forEach(function(k){ if(guess[k] !== undefined) vmap[k] = guess[k]; });
    var vr = (window.CFValidator && window.CFValidator.validateRoster)
      ? window.CFValidator.validateRoster(parsed.rows, vmap) : null;
    var errByRow = Object.create(null);
    if(vr && vr.errors){ vr.errors.forEach(function(e){ (errByRow[e.row] = errByRow[e.row] || []).push(e.msg); }); }

    var body = parsed.rows.slice(0, 8).map(function(row, idx){
      var lineNo = idx + 1;
      var msgs = errByRow[lineNo];
      var cls = msgs ? ' class="cf-row-invalid"' : "";
      var cells = row.map(function(c){ return "<td>" + esc(c) + "</td>"; }).join("");
      var reason = msgs ? '<td class="cf-row-reason">⚠ ' + esc(msgs.join("；")) + "</td>" : '<td class="cf-row-reason"></td>';
      return "<tr" + cls + ">" + cells + reason + "</tr>";
    }).join("");
    var summaryBar = "";
    if(vr){
      var sm = vr.summary;
      var parts = ["识别到 " + parsed.rows.length + " 行", "✔ 成功 " + sm.success, "⊘ 跳过 " + sm.skipped];
      if(sm.duplicate) parts.push("重复 " + sm.duplicate);
      if(sm.invalidId) parts.push("非法学号 " + sm.invalidId);
      if(sm.majorFilled) parts.push("专业缺省 " + sm.majorFilled);
      summaryBar = '<div class="cf-preview-summary">' + parts.map(function(p){ return "<span>" + esc(p) + "</span>"; }).join("") + "</div>";
    }
    box.innerHTML =
      '<div class="cf-preview-head">请在第一行下拉框确认列对应关系（下方预览前 8 行，<b>红色行为校验未通过</b>）</div>' +
      summaryBar +
      '<div class="cf-table-scroll"><table class="cf-table cf-preview-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>" +
      '<button type="button" class="cf-btn" id="cfConfirm">确认导入</button>';
    box.hidden = false;
    byId("cfConfirm").addEventListener("click", function(){ confirmImport(parsed); });
    box.scrollIntoView({behavior:"smooth", block:"nearest"});
  }
```

4. 拉到底部 **Commit changes**

> 前提：你的仓库里要有 `lib/roster-validator.js` 这个文件（A1 校验器），而且 `html教材/index.html` 里引用了它。如果没有，这段就不会生效——这种情况告诉我。

---

## 改动 E：加高亮样式

文件：`style.css`

- 搜索：`.cf-preview .cf-btn{margin-top:10px}`
- 在这一行的**下一行**追加以下内容：

```css
/* A1 预览增强：校验未通过的行高亮 + 原因标注 + 汇总条 */
.cf-preview-summary{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.cf-preview-summary span{display:inline-block;font-size:12px;padding:3px 9px;border-radius:999px;background:#eef3f5;color:#31505e;border:1px solid #d7e3e8}
.cf-preview-summary span:first-child{background:#e3f2f8;border-color:#b9dce9;color:#1b6a86}
.cf-table tbody tr.cf-row-invalid{background:#fff2f0 !important}
.cf-table tbody tr.cf-row-invalid td{border-bottom-color:#f6d8d3;color:#8a3b31}
.cf-table td.cf-row-reason{font-size:12px;color:#b0412e;white-space:normal;min-width:180px;max-width:320px}
.cf-preview-table thead tr:first-child th:last-child::after{content:"校验结果"}
```

- **Commit changes**

---

## 改完检查清单

- [ ] A 改完：网页顶部没有「丁家友」
- [ ] B/C 改完：点网页「仓库」跳到 `isad-class-flow-final`
- [ ] D/E 改完：粘贴名单后，重复/非法/专业空的行**变红并写出原因**
- [ ] 第 0 步做完：用的是 `18356381572-cmd.github.io/isad-class-flow-final/...` 这个地址

---

## 如果某处「搜不到」

说明你仓库里拷的是更早的版本，内容和我这份对不上。把那个文件里对应位置的样子告诉我（或截图），我给你适合那版的代码。

> 另外提醒：改动 D 那段 JS 比较长，在网页编辑器里手动替换容易出错。如果怕改错，最稳的方式还是只把沙箱里改好的 `classflow.js`、`style.css`、`html教材/index.html` 这 **3 个单文件**上传覆盖（不是整个 zip，就 3 个文件，很快）。你说一声我把这 3 个单文件单独给你。
