/* ===========================================================
   ClassFlow 本地课堂服务（零依赖，Node.js 原生 http）
   - 静态托管当前目录（教材网页 / 互动页）
   - REST API：名单、考勤、弹幕、题目、答卷、审计，全部落盘为 JSON
   - 监听 0.0.0.0，供局域网同学访问
   - 不连接任何线上云端，不写入生产数据
   启动：node server.js [port]   默认 8080
   =========================================================== */
"use strict";

var http = require("http");
var fs = require("fs");
var path = require("path");
var url = require("url");
var os = require("os");
var cp = require("child_process");

var PORT = parseInt(process.argv[2] || process.env.PORT || "8080", 10);
var HOST = process.env.HOST || "0.0.0.0";
var ROOT = __dirname;
var DATA_DIR = path.join(ROOT, "data");

// 过程化课堂数据文件：全部为可读、可版本化的文本
var COLLECTIONS = {
  roster: { file: "roster.json", empty: { 学生: [], 更新时间: "" } },
  attendance: { file: "attendance.json", empty: [] },
  danmaku: { file: "danmaku.json", empty: [] },
  questions: { file: "questions.json", empty: [] },
  answers: { file: "answers.json", empty: [] },
  audit: { file: "audit.json", empty: [] }
};

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function dataPath(name) { return path.join(DATA_DIR, name); }

function readCollection(key) {
  var cfg = COLLECTIONS[key];
  if (!cfg) throw new Error("未知数据集：" + key);
  var fp = dataPath(cfg.file);
  if (!fs.existsSync(fp)) {
    fs.writeFileSync(fp, JSON.stringify(cfg.empty, null, 2), "utf8");
    return JSON.parse(JSON.stringify(cfg.empty));
  }
  try { return JSON.parse(fs.readFileSync(fp, "utf8")); }
  catch (e) { return JSON.parse(JSON.stringify(cfg.empty)); }
}

// 原子写入：先写临时文件再 rename，避免半截文件
function writeCollection(key, data) {
  var cfg = COLLECTIONS[key];
  var fp = dataPath(cfg.file);
  var tmp = fp + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, fp);
}

function nextId(list) {
  var max = 0;
  (list || []).forEach(function (r) { if (r && r.id > max) max = r.id; });
  return max + 1;
}

function audit(action, detail) {
  var logs = readCollection("audit");
  logs.push({ id: nextId(logs), ts: new Date().toISOString(), action: action, detail: detail || "" });
  if (logs.length > 2000) logs = logs.slice(-2000);
  writeCollection("audit", logs);
}

function send(res, code, body, type) {
  res.writeHead(code, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store"
  });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function parseBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    req.on("data", function (c) { chunks.push(c); });
    req.on("end", function () {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

var MIME = {
  ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon"
};

function serveStatic(req, res, pathname) {
  var rel = decodeURIComponent(pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  var fp = path.join(ROOT, rel);
  // 防目录穿越
  if (fp.indexOf(ROOT) !== 0) return send(res, 403, { error: "禁止访问" });
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) return send(res, 404, { error: "未找到：" + rel });
  var ext = path.extname(fp).toLowerCase();
  var buf = fs.readFileSync(fp);
  send(res, 200, buf, MIME[ext] || "application/octet-stream");
}

function handleApi(req, res, pathname, method) {
  var parts = pathname.split("/").filter(Boolean); // ["api", collection, id?]
  var key = parts[1];
  var id = parts[2];

  // 健康检查
  if (pathname === "/api/health") {
    return send(res, 200, { ok: true, time: new Date().toISOString(), dataDir: DATA_DIR });
  }
  // 汇总：一次拿到所有集合（大屏 / 教师端）
  if (pathname === "/api/all" && method === "GET") {
    var all = {};
    Object.keys(COLLECTIONS).forEach(function (k) { all[k] = readCollection(k); });
    return send(res, 200, all);
  }

  if (!COLLECTIONS[key]) return send(res, 404, { error: "未知接口" });

  try {
    if (method === "GET") {
      return send(res, 200, readCollection(key));
    }

    if (method === "PUT") {
      // 整体替换（名单导入用）
      return parseBody(req).then(function (body) {
        writeCollection(key, body);
        audit("replace:" + key, "记录数=" + (Array.isArray(body) ? body.length : (body.学生 ? body.学生.length : 0)));
        send(res, 200, { ok: true });
      });
    }

    if (method === "POST") {
      // 追加一条，自动分配 id / created_at
      return parseBody(req).then(function (body) {
        var list = readCollection(key);
        if (!Array.isArray(list)) return send(res, 400, { error: "该数据集不支持追加" });
        var row = Object.assign({}, body);
        row.id = nextId(list);
        row.created_at = row.created_at || new Date().toISOString();
        list.push(row);
        writeCollection(key, list);
        audit("insert:" + key, "id=" + row.id);
        send(res, 200, [row]);
      });
    }

    if (method === "PATCH" && id) {
      return parseBody(req).then(function (body) {
        var list = readCollection(key);
        var target = null;
        (list || []).forEach(function (r) {
          if (String(r.id) === String(id)) { target = r; Object.assign(r, body); }
        });
        if (key === "roster" && !Array.isArray(list)) target = list; // roster 整体对象特殊处理
        if (!target) return send(res, 404, { error: "记录不存在" });
        writeCollection(key, list);
        audit("update:" + key, "id=" + id);
        send(res, 200, [target]);
      });
    }

    if (method === "DELETE" && id) {
      var list = readCollection(key);
      var next = (list || []).filter(function (r) { return String(r.id) !== String(id); });
      writeCollection(key, next);
      audit("delete:" + key, "id=" + id);
      return send(res, 200, { ok: true });
    }

    return send(res, 405, { error: "不支持的方法" });
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
}

var server = http.createServer(function (req, res) {
  var parsed = url.parse(req.url, true);
  var pathname = parsed.pathname;
  var method = req.method.toUpperCase();

  if (method === "OPTIONS") return send(res, 204, "");
  if (pathname.indexOf("/api/") === 0) return handleApi(req, res, pathname, method);
  if (method === "GET" || method === "HEAD") return serveStatic(req, res, pathname);
  return send(res, 405, { error: "不支持的方法" });
});

function lanIPs(){
  var out = [];
  var ifs = os.networkInterfaces();
  Object.keys(ifs).forEach(function(name){
    (ifs[name] || []).forEach(function(a){
      if(a.family === "IPv4" && !a.internal) out.push(a.address);
    });
  });
  return out;
}

server.listen(PORT, HOST, function () {
  console.log("========================================================");
  console.log(" ClassFlow 局域网课堂服务已启动");
  console.log(" 本机访问：   http://localhost:" + PORT + "/");
  lanIPs().forEach(function(ip){
    console.log(" 同学访问：   http://" + ip + ":" + PORT + "/   (同一 WiFi)");
  });
  console.log(" 数据目录：   " + DATA_DIR);
  console.log(" 按 Ctrl+C 停止");
  console.log("========================================================");
  // 服务就绪后自动打开浏览器
  var url = "http://localhost:" + PORT + "/";
  try {
    if(process.platform === "win32") cp.exec('start "" "' + url + '"');
    else if(process.platform === "darwin") cp.exec('open "' + url + '"');
    else cp.exec('xdg-open "' + url + '"');
  } catch(e){}
});
