(function () {
  var R = window.TraceRand;
  function makeId(prefix) { return prefix + "_" + Date.now() + "_" + Math.floor(Math.random() * 1e9); }
  var CX = 0.5, CY = 0.5;

  function genLineTemplate() {
    var count = R.choice([1, 1, 2, 2, 3]);
    var segments = [];
    var span = R.rand(0.12, 0.2);
    for (var i = 0; i < count; i++) {
      var angle = R.rand(0, 2 * Math.PI);
      segments.push({
        t: "line",
        a: { x: CX + span * Math.cos(angle), y: CY + span * Math.sin(angle) },
        b: { x: CX - span * Math.cos(angle), y: CY - span * Math.sin(angle) }
      });
    }
    return { meta: { id: makeId("line"), kind: "line", category: "L", title: "直线" }, stroke: { templateWidth: 10 }, geom: { segments: segments } };
  }

  function genCurveTemplate() {
    var span = R.rand(0.1, 0.18);
    var a0 = R.rand(0, 2 * Math.PI);
    var p0 = { x: CX + span * Math.cos(a0), y: CY + span * Math.sin(a0) };
    var p3 = { x: CX - span * Math.cos(a0), y: CY - span * Math.sin(a0) };
    var bend = R.rand(0.08, 0.16);
    var p1 = { x: CX + bend * Math.cos(a0 + Math.PI / 2), y: CY + bend * Math.sin(a0 + Math.PI / 2) };
    var p2 = { x: CX - bend * Math.cos(a0 + Math.PI / 2), y: CY - bend * Math.sin(a0 + Math.PI / 2) };
    return { meta: { id: makeId("curve"), kind: "curve", category: "C", title: "曲线" }, stroke: { templateWidth: 10 }, geom: { segments: [{ t: "bezier", p0: p0, p1: p1, p2: p2, p3: p3 }] } };
  }

  function genRectLike() {
    var w = R.rand(0.2, 0.32), h = R.rand(0.16, 0.28);
    var hw = w / 2, hh = h / 2;
    var pts = [{ x: CX - hw, y: CY - hh }, { x: CX + hw, y: CY - hh }, { x: CX + hw, y: CY + hh }, { x: CX - hw, y: CY + hh }];
    var rot = R.rand(-0.6, 0.6);
    return pts.map(function (p) { return R.rotatePoint(p, { x: CX, y: CY }, rot); });
  }

  function genTriangle() {
    var r = R.rand(0.16, 0.24), rot = R.rand(-Math.PI, Math.PI);
    var pts = [];
    for (var i = 0; i < 3; i++) {
      var a = rot + (i * 2 * Math.PI) / 3;
      pts.push({ x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) });
    }
    return pts;
  }

  function genLineShapeTemplate() {
    var which = R.choice(["rect", "rect", "tri"]);
    var points = which === "tri" ? genTriangle() : genRectLike();
    var title = which === "tri" ? "三角形" : R.choice(["方形", "长方形"]);
    return { meta: { id: makeId("lineShape"), kind: "lineShape", category: "LS", title: title }, stroke: { templateWidth: 10 }, geom: { segments: [{ t: "poly", points: points, closed: true }] } };
  }

  function genEllipseTemplate() {
    var rx = R.rand(0.14, 0.22), ry = R.rand(0.12, 0.2), rot = R.rand(-0.6, 0.6);
    var title = Math.abs(rx - ry) < 0.04 ? "圆形" : "椭圆形";
    return { meta: { id: makeId("curveShape"), kind: "curveShape", category: "CS", title: title }, stroke: { templateWidth: 10 }, geom: { segments: [{ t: "ellipse", c: { x: CX, y: CY }, rx: rx, ry: ry, rot: rot }] } };
  }

  function createRoundSet10() {
    return createRoundSet(10);
  }

  function createRoundSet(levels) {
    var n = Math.max(1, parseInt(levels, 10) || 10);
    var nL = Math.min(2, Math.max(0, Math.round(n * 0.2)));
    var nC = Math.min(2, Math.max(0, Math.round(n * 0.2)));
    var nLS = Math.round(n * 0.3);
    var nCS = n - nL - nC - nLS;
    if (nCS < 0) { nLS += nCS; nCS = 0; }
    if (n === 1) { nL = 1; nC = 0; nLS = 0; nCS = 0; }
    var list = [];
    for (var i = 0; i < nL; i++) list.push(genLineTemplate());
    for (var i = 0; i < nC; i++) list.push(genCurveTemplate());
    for (var i = 0; i < nLS; i++) list.push(genLineShapeTemplate());
    for (var i = 0; i < nCS; i++) list.push(genEllipseTemplate());
    return R.shuffle(list);
  }

  window.TraceTemplateGen = { createRoundSet10: createRoundSet10, createRoundSet: createRoundSet };
})();
