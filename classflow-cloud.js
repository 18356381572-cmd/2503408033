/* ===========================================================
   ClassFlow 局域网课堂 · 师生双向互动数据层
   依赖：同目录 server.js（Node.js 零依赖本地服务，监听 0.0.0.0 供局域网访问）
   说明：通过同源 REST API 读写本地 JSON，采用 2 秒轮询实现秒级同步。
   身份：课堂号 + 昵称；教师口令以 SHA-256 摘要校验，源码不存明文。
   =========================================================== */
(function(){
  "use strict";

  var CFG = {
    apiBase: "", // 同源本地课堂服务（server.js）
    teacherCodeHash: "ff2cb246c3e0f2b4d25dcf6a6922cc24fdcba0610d278f893ca14d53ddd6c93a", // 教师课堂码的 SHA-256 摘要，源码不存明文口令
    defaultRoom: "ISAD",
    pollMs: 2000
  };

  var ID_KEY = "isad_classflow_live_identity_v1";
  var state = {
    client: null,
    readyPromise: null,
    identity: null
  };

  /* 本地课堂服务（server.js）通过同源 REST API 提供数据，无需云端 SDK */
  function ensureClient(){ return Promise.resolve(true); }

  function trim(v){ return String(v == null ? "" : v).trim(); }
  function roomOf(){ return (state.identity && state.identity.room) || CFG.defaultRoom; }

  function loadIdentity(){
    try {
      var raw = localStorage.getItem(ID_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      return obj && obj.role && obj.nickname ? obj : null;
    } catch(e){ return null; }
  }
  function setIdentity(role, room, nickname){
    state.identity = {role: role, room: trim(room) || CFG.defaultRoom, nickname: trim(nickname) || "同学"};
    try { localStorage.setItem(ID_KEY, JSON.stringify(state.identity)); } catch(e){}
    return state.identity;
  }
  function clearIdentity(){
    state.identity = null;
    try { localStorage.removeItem(ID_KEY); } catch(e){}
  }
  /* ---- A3 教师身份：内联 SHA-256 摘要校验，源码不存明文口令 ---- */
  var SHA_K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function shaRot(x, n){ return (x >>> n) | (x << (32 - n)); }
  function sha256hex(message){
    var msg = String(message), bytes = [], i, c;
    for(i=0;i<msg.length;i++){
      c = msg.charCodeAt(i);
      if(c<0x80) bytes.push(c);
      else if(c<0x800) bytes.push(0xC0|(c>>6), 0x80|(c&0x3F));
      else if(c<0xD800||c>=0xE000) bytes.push(0xE0|(c>>12), 0x80|((c>>6)&0x3F), 0x80|(c&0x3F));
      else { i++; var c2=msg.charCodeAt(i); var cp=0x10000+(((c-0xD800)<<10)|(c2-0xDC00));
        bytes.push(0xF0|(cp>>18), 0x80|((cp>>12)&0x3F), 0x80|((cp>>6)&0x3F), 0x80|(cp&0x3F)); }
    }
    var bitLen = bytes.length*8; bytes.push(0x80);
    while(bytes.length%64!==56) bytes.push(0);
    var hi=Math.floor(bitLen/0x100000000), lo=bitLen>>>0;
    bytes.push((hi>>>24)&255,(hi>>>16)&255,(hi>>>8)&255,hi&255,(lo>>>24)&255,(lo>>>16)&255,(lo>>>8)&255,lo&255);
    var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19], W=new Array(64);
    for(var off=0;off<bytes.length;off+=64){
      for(var t=0;t<16;t++) W[t]=(bytes[off+t*4]<<24)|(bytes[off+t*4+1]<<16)|(bytes[off+t*4+2]<<8)|bytes[off+t*4+3];
      for(t=16;t<64;t++){ var s0=shaRot(W[t-15],7)^shaRot(W[t-15],18)^(W[t-15]>>>3); var s1=shaRot(W[t-2],17)^shaRot(W[t-2],19)^(W[t-2]>>>10); W[t]=(W[t-16]+s0+W[t-7]+s1)|0; }
      var a=H[0],b=H[1],cc=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(t=0;t<64;t++){ var S1=shaRot(e,6)^shaRot(e,11)^shaRot(e,25); var ch=(e&f)^((~e)&g); var t1=(h+S1+ch+SHA_K[t]+W[t])|0; var S0=shaRot(a,2)^shaRot(a,13)^shaRot(a,22); var maj=(a&b)^(a&cc)^(b&cc); var t2=(S0+maj)|0; h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=b;b=a;a=(t1+t2)|0; }
      H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+cc)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
    }
    return H.map(function(x){ return (x>>>0).toString(16).padStart(8,"0"); }).join("");
  }
  function constantTimeEqual(a,b){ if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length) return false; var d=0; for(var i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
  function checkTeacherCode(code){
    var c = trim(code);
    if(!c) return false;
    // 摘要比对，不输出凭据到控制台；恒定时间比较防时序攻击
    return constantTimeEqual(sha256hex(c), CFG.teacherCodeHash);
  }

  /* ---------------- 双模式数据层：局域网多人共享 / 静态页本地演示 ----------------
     自动探测同源 /api/health：
       - 有 server.js（局域网服务）→ 走 REST API，多人实时共享
       - 无后端（GitHub Pages 静态托管）→ 自动降级 localStorage，功能可演示不报错
  --------------------------------------------------------------------------- */
  var MODE = "detect";
  var DETECT = null;
  function LSDB(){
    try { return JSON.parse(localStorage.getItem("isad_cf_localdb_v1") || "{}"); }
    catch(e){ return {}; }
  }
  function saveLSDB(d){
    try { localStorage.setItem("isad_cf_localdb_v1", JSON.stringify(d)); } catch(e){}
  }
  function lsNextId(list){
    var m = 0;
    (list || []).forEach(function(r){ if(r && r.id > m) m = r.id; });
    return m + 1;
  }
  function lsInsert(coll, row){
    var d = LSDB(), list = d[coll] || [];
    row.id = lsNextId(list);
    row.created_at = row.created_at || new Date().toISOString();
    list.push(row); d[coll] = list; saveLSDB(d);
    return [row];
  }
  function lsUpdate(coll, id, patch){
    var d = LSDB(), list = d[coll] || [], target = null;
    list.forEach(function(r){ if(String(r.id) === String(id)){ Object.assign(r, patch); target = r; } });
    d[coll] = list; saveLSDB(d);
    return target ? [target] : [];
  }
  function lsList(coll){ return LSDB()[coll] || []; }

  function detectMode(){
    if(DETECT) return DETECT;
    DETECT = fetch(CFG.apiBase + "/api/health", {cache:"no-store"})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ MODE = (j && j.ok) ? "server" : "local"; return MODE; })
      .catch(function(){ MODE = "local"; return MODE; });
    return DETECT;
  }
  function api(method, p, body){
    return fetch(CFG.apiBase + p, {
      method: method,
      headers: {"Content-Type": "application/json"},
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store"
    }).then(function(res){
      return res.json().catch(function(){ throw new Error("本地课堂服务未响应"); });
    }).then(function(json){
      if(json && json.error) throw new Error(json.error);
      return json;
    });
  }
  function run(mode, serverFn, localFn){
    return mode === "server" ? serverFn() : localFn();
  }
  function byRoom(rows){
    return (rows || []).filter(function(r){ return r.room === roomOf(); });
  }
  function sortById(rows){
    return rows.slice().sort(function(a,b){ return (parseInt(a.id,10)||0) - (parseInt(b.id,10)||0); });
  }

  /* ---------------- 弹幕 ---------------- */
  function sendDanmaku(text){
    var id = state.identity;
    if(!id) return Promise.reject(new Error("请先进入课堂"));
    var content = trim(text).slice(0, 200);
    if(!content) return Promise.reject(new Error("弹幕内容不能为空"));
    var row = {room: id.room, content: content, nickname: id.nickname, visible: true};
    return detectMode().then(function(m){
      return run(m, function(){ return api("POST", "/api/danmaku", row); },
                    function(){ return lsInsert("danmaku", row); });
    });
  }
  function fetchDanmaku(sinceId, limit){
    var n = parseInt(sinceId, 10) || 0;
    return detectMode().then(function(m){
      return run(m, function(){ return api("GET", "/api/danmaku"); },
                    function(){ return lsList("danmaku"); });
    }).then(function(rows){
      return sortById(byRoom(rows).filter(function(r){ return (parseInt(r.id,10)||0) > n; }))
        .slice(0, Math.min(parseInt(limit, 10) || 50, 100));
    });
  }
  function hideDanmaku(id){
    if(!state.identity || state.identity.role !== "teacher") return Promise.reject(new Error("仅教师可隐藏弹幕"));
    return detectMode().then(function(m){
      return run(m, function(){ return api("PATCH", "/api/danmaku/" + encodeURIComponent(id), {visible: false}); },
                    function(){ return lsUpdate("danmaku", id, {visible: false}); });
    });
  }

  /* ---------------- 题目 ---------------- */
  function publishQuestion(q){
    if(!state.identity || state.identity.role !== "teacher") return Promise.reject(new Error("仅教师可发布题目"));
    var stem = trim(q.stem).slice(0, 500);
    if(!stem) return Promise.reject(new Error("题干不能为空"));
    var payload = {
      room: roomOf(),
      stem: stem,
      options: JSON.stringify((q.options || []).map(function(o){ return trim(o).slice(0, 120); }).filter(Boolean)),
      answer_index: parseInt(q.answer_index, 10) >= 0 ? parseInt(q.answer_index, 10) : 0,
      explanation: trim(q.explanation || "").slice(0, 500),
      published: true,
      updated_at: new Date().toISOString()
    };
    return detectMode().then(function(m){
      return run(m, function(){ return api("POST", "/api/questions", payload); },
                    function(){ return lsInsert("questions", payload); });
    });
  }
  function fetchQuestions(sinceId){
    var n = parseInt(sinceId, 10) || 0;
    return detectMode().then(function(m){
      return run(m, function(){ return api("GET", "/api/questions"); },
                    function(){ return lsList("questions"); });
    }).then(function(rows){
      return sortById(byRoom(rows).filter(function(r){
        return r.published !== false && (parseInt(r.id,10)||0) > n;
      })).slice(0, 100);
    });
  }
  function withdrawQuestion(id){
    if(!state.identity || state.identity.role !== "teacher") return Promise.reject(new Error("仅教师可撤回题目"));
    var patch = {published: false, updated_at: new Date().toISOString()};
    return detectMode().then(function(m){
      return run(m, function(){ return api("PATCH", "/api/questions/" + encodeURIComponent(id), patch); },
                    function(){ return lsUpdate("questions", id, patch); });
    });
  }

  /* ---------------- 答卷 ---------------- */
  function submitAnswer(questionId, choice){
    if(!state.identity) return Promise.reject(new Error("请先进入课堂"));
    var qid = parseInt(questionId, 10);
    var idx = parseInt(choice, 10);
    if(!qid || idx < 0) return Promise.reject(new Error("作答无效"));
    var row = {question_id: qid, room: roomOf(), display_name: state.identity.nickname, choice: idx};
    return detectMode().then(function(m){
      return run(m, function(){ return api("POST", "/api/answers", row); },
                    function(){ return lsInsert("answers", row); });
    });
  }
  function fetchAnswers(questionId){
    return detectMode().then(function(m){
      return run(m, function(){ return api("GET", "/api/answers"); },
                    function(){ return lsList("answers"); });
    }).then(function(rows){
      return sortById(byRoom(rows).filter(function(r){
        return String(r.question_id) === String(parseInt(questionId, 10));
      })).slice(0, 500);
    });
  }

  /* ---------------- 轮询调度 ---------------- */
  function poll(task, ms){
    var timer = null, stopped = false;
    function run(){
      if(stopped) return;
      Promise.resolve().then(task).catch(function(){});
    }
    run();
    timer = setInterval(run, ms || CFG.pollMs);
    return function(){ stopped = true; clearInterval(timer); };
  }

  state.identity = loadIdentity();

  window.ClassFlowCloud = {
    config: CFG,
    ready: ensureClient,
    getIdentity: function(){ return state.identity; },
    setIdentity: setIdentity,
    clearIdentity: clearIdentity,
    checkTeacherCode: checkTeacherCode,
    sendDanmaku: sendDanmaku,
    fetchDanmaku: fetchDanmaku,
    hideDanmaku: hideDanmaku,
    publishQuestion: publishQuestion,
    fetchQuestions: fetchQuestions,
    withdrawQuestion: withdrawQuestion,
    submitAnswer: submitAnswer,
    fetchAnswers: fetchAnswers,
    poll: poll
  };
})();
