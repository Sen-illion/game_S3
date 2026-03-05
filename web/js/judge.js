(function () {
  var G = window.TraceGeom;
  function defaultJudgeConfig() {
    return {
      templateWidthPx: 14,
      toleranceFactor: 0.6,
      minTolerancePx: 3,
      minStrokePoints: 8,
      maxOutsideRate: 0.28,
      minCoverage: 0.5,
      maxStrokeLengthRatio: 1.25,
      templateQuality: 160,
      simplifyMinDistPx: 2.5,
      smoothWindow: 3
    };
  }
  function judgeStrokePass(template, canvasW, canvasH, rawStrokePoints, cfg) {
    cfg = cfg || {};
    var c = Object.assign(defaultJudgeConfig(), cfg);
    if (!rawStrokePoints || rawStrokePoints.length < c.minStrokePoints) {
      return { pass: false, coverage: 0, outsideRate: 1, tolerancePx: c.minTolerancePx || 3, lengthRatio: Infinity };
    }
    var templateWidthPx = (template && template.stroke && template.stroke.templateWidth) ? template.stroke.templateWidth : c.templateWidthPx;
    var tolerancePx = templateWidthPx * G.clamp01(c.toleranceFactor);
    if (c.minTolerancePx != null && tolerancePx < c.minTolerancePx) tolerancePx = c.minTolerancePx;
    var strokePoints1 = G.simplifyByMinDist(rawStrokePoints, c.simplifyMinDistPx);
    var strokePoints = G.movingAverage(strokePoints1, c.smoothWindow);
    var templateSamples = G.sampleTemplate(template, canvasW, canvasH, c.templateQuality);
    var r = G.computeCoverage(templateSamples, strokePoints, tolerancePx);
    var tLen = G.templatePathLength(template, canvasW, canvasH, c.templateQuality);
    var sLen = G.pathLength(strokePoints);
    var lengthRatio = tLen > 0 ? sLen / tLen : 0;
    var lengthOk = lengthRatio <= (c.maxStrokeLengthRatio || 2);
    var pass = r.outsideRate <= c.maxOutsideRate && r.coverage >= c.minCoverage && lengthOk;
    return { pass: pass, coverage: r.coverage, outsideRate: r.outsideRate, tolerancePx: tolerancePx, lengthRatio: lengthRatio };
  }
  function finalScoreFromFlags(flags) {
    var L = !!flags.L, C = !!flags.C, LS = !!flags.LS, CS = !!flags.CS;
    if (L && C && LS && CS) return 4;
    if (LS || CS) return 3;
    if (L && C) return 2;
    if (L) return 1;
    return 0;
  }
  window.TraceJudge = { defaultJudgeConfig: defaultJudgeConfig, judgeStrokePass: judgeStrokePass, finalScoreFromFlags: finalScoreFromFlags };
})();
