(function () {
  function nowISO() {
    var d = new Date();
    var p2 = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()) + ":" + p2(d.getSeconds());
  }

  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 700);
  }

  var canvas = document.getElementById("board");
  var ctx = canvas.getContext("2d");
  var totalEl = document.getElementById("total");
  var progressEl = document.getElementById("progress");
  var titleEl = document.getElementById("title");
  var coverageEl = document.getElementById("coveragePct");
  var outsideEl = document.getElementById("outsidePct");
  var redoBtn = document.getElementById("redo");
  var submitBtn = document.getElementById("submit");
  var resultBanner = document.getElementById("resultBanner");

  var canvasW, canvasH;
  var templates;
  var index = 0;
  var strokeSegments = [];
  var currentSegment = null;
  var isDrawing = false;
  var resultVisible = false;
  var urlParams = (typeof window !== 'undefined' && window.URL_PARAMS) ? window.URL_PARAMS : { user_id: 'test_user', token: 'test_token', difficulty: 1, levels: 10 };
  var levelsCount = Math.max(1, parseInt(urlParams.levels, 10) || 10);
  var gameLoadTime = Date.now();
  var currentLevelLoadTime = gameLoadTime;
  var currentFirstActionTime = null;

  var session = {
    id: "sess_" + Date.now() + "_" + Math.floor(Math.random() * 1e8),
    createdAt: nowISO(),
    flags: { L: false, C: false, LS: false, CS: false },
    rounds: [],
    finalScore: 0,
    urlParams: { user_id: urlParams.user_id, token: urlParams.token, difficulty: urlParams.difficulty, levels: levelsCount },
    gameLoadTime: gameLoadTime,
    gameId: (typeof GAME_ID !== 'undefined' ? GAME_ID : 'ABLLS_S3')
  };

  function resize() {
    var wrap = canvas.parentElement;
    var maxW = Math.min(480, (window.innerWidth || 400) - 48);
    canvasW = maxW;
    canvasH = Math.floor(maxW * 1.1);
    canvas.width = canvasW;
    canvas.height = canvasH;
    canvas.style.width = canvasW + "px";
    canvas.style.height = canvasH + "px";
  }

  function templateToPx(p) {
    return { x: p.x * canvasW, y: p.y * canvasH };
  }

  function drawTemplate(tpl) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = tpl.stroke.templateWidth;

    var segs = tpl.geom.segments || [];
    for (var s = 0; s < segs.length; s++) {
      var seg = segs[s];
      if (seg.t === "line") {
        var a = templateToPx(seg.a), b = templateToPx(seg.b);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else if (seg.t === "bezier") {
        var p0 = templateToPx(seg.p0), p1 = templateToPx(seg.p1), p2 = templateToPx(seg.p2), p3 = templateToPx(seg.p3);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.stroke();
      } else if (seg.t === "poly") {
        var pts = (seg.points || []).map(templateToPx);
        if (pts.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          if (seg.closed) ctx.lineTo(pts[0].x, pts[0].y);
          ctx.stroke();
        }
      } else if (seg.t === "ellipse") {
        var c = templateToPx(seg.c);
        var rx = seg.rx * canvasW, ry = seg.ry * canvasH, rot = seg.rot || 0;
        ctx.beginPath();
        for (var i = 0; i <= 120; i++) {
          var t = (i / 120) * 2 * Math.PI;
          var x0 = rx * Math.cos(t), y0 = ry * Math.sin(t);
          var x = c.x + x0 * Math.cos(rot) - y0 * Math.sin(rot);
          var y = c.y + x0 * Math.sin(rot) + y0 * Math.cos(rot);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStroke(segments) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(37,99,235,0.92)";
    ctx.lineWidth = 10;
    ctx.fillStyle = "rgba(37,99,235,0.92)";
    for (var s = 0; s < segments.length; s++) {
      var points = segments[s];
      if (points.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (var i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
      } else if (points.length === 1) {
        ctx.beginPath();
        ctx.arc(points[0].x, points[0].y, 3, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function redraw() {
    if (!ctx || !templates || index >= templates.length) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasW, canvasH);
    drawTemplate(templates[index]);
    drawStroke(strokeSegments);
  }

  function getCanvasPoint(e) {
    var touch = (e.touches && e.touches[0]) || e;
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width / rect.width;
    var scaleY = canvas.height / rect.height;
    return {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY
    };
  }

  function pushPoint(p) {
    if (!currentSegment) return;
    if (currentSegment.length === 0) {
      currentSegment.push(p);
      return;
    }
    var last = currentSegment[currentSegment.length - 1];
    var dx = p.x - last.x, dy = p.y - last.y;
    if (dx * dx + dy * dy >= 3.5 * 3.5) currentSegment.push(p);
  }

  function onPointerStart(e) {
    e.preventDefault();
    if (currentFirstActionTime == null) currentFirstActionTime = Date.now();
    isDrawing = true;
    currentSegment = [];
    strokeSegments.push(currentSegment);
    pushPoint(getCanvasPoint(e));
    redraw();
  }

  function onPointerMove(e) {
    if (!isDrawing) return;
    e.preventDefault();
    pushPoint(getCanvasPoint(e));
    redraw();
  }

  function onPointerEnd(e) {
    isDrawing = false;
    if (currentSegment && currentSegment.length > 1) {
      currentSegment = window.TraceGeom.simplifyByMinDist(currentSegment, 1.8);
      strokeSegments[strokeSegments.length - 1] = currentSegment;
    }
    currentSegment = null;
    redraw();
  }

  canvas.addEventListener("touchstart", onPointerStart, { passive: false });
  canvas.addEventListener("touchmove", onPointerMove, { passive: false });
  canvas.addEventListener("touchend", onPointerEnd, { passive: false });
  canvas.addEventListener("mousedown", onPointerStart);
  canvas.addEventListener("mousemove", onPointerMove);
  canvas.addEventListener("mouseup", onPointerEnd);
  canvas.addEventListener("mouseleave", onPointerEnd);

  function updateUI() {
    progressEl.textContent = index + 1;
    totalEl.textContent = templates.length;
    titleEl.textContent = templates[index].meta.title;
    coverageEl.textContent = "0";
    outsideEl.textContent = "0";
    resultBanner.style.display = "none";
    resultBanner.textContent = "";
    resultVisible = false;
    submitBtn.textContent = index === templates.length - 1 ? "提交并结算" : "提交本题";
  }

  function showResult(pass) {
    resultBanner.style.display = "block";
    resultBanner.textContent = pass ? "通过" : "未通过";
    resultBanner.style.background = pass ? "#d1fae5" : "#fee2e2";
    resultBanner.style.color = pass ? "#065f46" : "#b91c1c";
    resultVisible = true;
    submitBtn.textContent = index === templates.length - 1 ? "查看结果" : "下一题";
  }

  function goNext() {
    if (index >= templates.length - 1) {
      session.finalScore = window.TraceJudge.finalScoreFromFlags(session.flags);
      window.TraceStorage.addSession(session);
      location.replace("result.html?id=" + encodeURIComponent(session.id));
      return;
    }
    index++;
    strokeSegments = [];
    currentSegment = null;
    currentLevelLoadTime = Date.now();
    currentFirstActionTime = null;
    updateUI();
    redraw();
  }

  redoBtn.addEventListener("click", function () {
    strokeSegments = [];
    currentSegment = null;
    coverageEl.textContent = "0";
    outsideEl.textContent = "0";
    resultBanner.style.display = "none";
    resultBanner.textContent = "";
    resultVisible = false;
    submitBtn.textContent = index === templates.length - 1 ? "提交并结算" : "提交本题";
    if (currentFirstActionTime == null) currentFirstActionTime = null;
    redraw();
  });

  submitBtn.addEventListener("click", function () {
    if (resultVisible) {
      goNext();
      return;
    }
    var tpl = templates[index];
    var raw = strokeSegments.length ? strokeSegments.reduce(function (a, seg) { return a.concat(seg); }, []) : [];
    var res = window.TraceJudge.judgeStrokePass(tpl, canvasW, canvasH, raw, { templateWidthPx: tpl.stroke.templateWidth });

    coverageEl.textContent = Math.round(res.coverage * 100);
    outsideEl.textContent = Math.round(res.outsideRate * 100);

    var levelEndTime = Date.now();
    var round = {
      templateId: tpl.meta.id,
      title: tpl.meta.title,
      kind: tpl.meta.kind,
      category: tpl.meta.category,
      pass: res.pass,
      coverage: res.coverage,
      outsideRate: res.outsideRate,
      levelLoadTime: currentLevelLoadTime,
      firstActionTime: currentFirstActionTime != null ? currentFirstActionTime : levelEndTime,
      levelEndTime: levelEndTime
    };
    session.rounds.push(round);
    if (res.pass) session.flags[tpl.meta.category] = true;

    showResult(res.pass);
  });

  resize();
  templates = window.TraceTemplateGen.createRoundSet(levelsCount);
  index = 0;
  updateUI();
  redraw();

  window.addEventListener("resize", function () {
    resize();
    redraw();
  });
})();
