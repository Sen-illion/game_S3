(function () {
  var R = window.TraceRand;
  function clamp(v, min, max) { return R.clamp(v, min, max); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpPt(p, q, t) { return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) }; }
  function dist2(p, q) { var dx = p.x - q.x, dy = p.y - q.y; return dx * dx + dy * dy; }
  function dist(p, q) { return Math.sqrt(dist2(p, q)); }
  function bezier3(p0, p1, p2, p3, t) {
    var a = lerpPt(p0, p1, t), b = lerpPt(p1, p2, t), c = lerpPt(p2, p3, t);
    var d = lerpPt(a, b, t), e = lerpPt(b, c, t);
    return lerpPt(d, e, t);
  }
  function ellipsePoint(c, rx, ry, rot, t) {
    var x = rx * Math.cos(t), y = ry * Math.sin(t);
    var cr = Math.cos(rot), sr = Math.sin(rot);
    return { x: c.x + x * cr - y * sr, y: c.y + x * sr + y * cr };
  }
  function scalePoint(p, w, h) { return { x: p.x * w, y: p.y * h }; }

  function sampleSegment(seg, samples) {
    var pts = [];
    if (seg.t === "line") {
      for (var i = 0; i <= samples; i++) pts.push(lerpPt(seg.a, seg.b, i / samples));
    } else if (seg.t === "bezier") {
      for (var i = 0; i <= samples; i++) pts.push(bezier3(seg.p0, seg.p1, seg.p2, seg.p3, i / samples));
    } else if (seg.t === "poly") {
      var points = seg.points || [];
      for (var i = 0; i < points.length - 1; i++) {
        for (var k = 0; k <= samples; k++) pts.push(lerpPt(points[i], points[i + 1], k / samples));
      }
      if (seg.closed && points.length >= 2) {
        for (var k = 0; k <= samples; k++) pts.push(lerpPt(points[points.length - 1], points[0], k / samples));
      }
    } else if (seg.t === "ellipse") {
      var step = (2 * Math.PI) / samples;
      for (var i = 0; i <= samples; i++) pts.push(ellipsePoint(seg.c, seg.rx, seg.ry, seg.rot || 0, i * step));
    }
    return pts;
  }

  function sampleTemplate(template, canvasW, canvasH, quality) {
    quality = quality || 140;
    var segs = template.geom.segments || [];
    var pts = [];
    var perSeg = Math.max(20, Math.floor(quality / Math.max(1, segs.length)));
    for (var i = 0; i < segs.length; i++) {
      var seg = segs[i];
      var s = seg.t === "ellipse" ? Math.max(perSeg, 80) : perSeg;
      var segPts = sampleSegment(seg, s);
      for (var j = 0; j < segPts.length; j++) pts.push(scalePoint(segPts[j], canvasW, canvasH));
    }
    return pts;
  }

  function pathLength(points) {
    if (!points || points.length < 2) return 0;
    var len = 0;
    for (var i = 0; i < points.length - 1; i++) len += dist(points[i], points[i + 1]);
    return len;
  }

  function templatePathLength(template, canvasW, canvasH, quality) {
    var pts = sampleTemplate(template, canvasW, canvasH, quality || 140);
    return pathLength(pts);
  }

  function simplifyByMinDist(points, minDistPx) {
    if (!points || points.length <= 2) return points || [];
    var out = [points[0]], last = points[0], minD2 = minDistPx * minDistPx;
    for (var i = 1; i < points.length - 1; i++) {
      var p = points[i];
      if (dist2(p, last) >= minD2) { out.push(p); last = p; }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function movingAverage(points, win) {
    win = win || 3;
    if (!points || points.length < win) return points || [];
    var out = [], half = Math.floor(win / 2);
    for (var i = 0; i < points.length; i++) {
      var sx = 0, sy = 0, n = 0;
      for (var j = i - half; j <= i + half; j++) {
        if (j >= 0 && j < points.length) { sx += points[j].x; sy += points[j].y; n++; }
      }
      out.push({ x: sx / n, y: sy / n });
    }
    return out;
  }

  function computeMinDistToSamples(p, samples) {
    var best = Infinity;
    for (var i = 0; i < samples.length; i++) {
      var d = dist2(p, samples[i]);
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  function computeCoverage(templateSamples, strokePoints, tolerancePx) {
    if (!templateSamples.length || !strokePoints.length) return { coverage: 0, outsideRate: 1 };
    var outside = 0;
    for (var i = 0; i < strokePoints.length; i++) {
      if (computeMinDistToSamples(strokePoints[i], templateSamples) > tolerancePx) outside++;
    }
    var outsideRate = outside / strokePoints.length;
    var covered = 0, tol2 = tolerancePx * tolerancePx;
    for (var i = 0; i < templateSamples.length; i++) {
      var t = templateSamples[i];
      var ok = false;
      for (var j = 0; j < strokePoints.length; j++) {
        if (dist2(t, strokePoints[j]) <= tol2) { ok = true; break; }
      }
      if (ok) covered++;
    }
    return { coverage: covered / templateSamples.length, outsideRate: outsideRate };
  }

  function clamp01(v) { return clamp(v, 0, 1); }

  window.TraceGeom = {
    sampleTemplate: sampleTemplate,
    pathLength: pathLength,
    templatePathLength: templatePathLength,
    simplifyByMinDist: simplifyByMinDist,
    movingAverage: movingAverage,
    computeCoverage: computeCoverage,
    clamp01: clamp01
  };
})();
