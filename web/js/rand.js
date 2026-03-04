(function () {
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function randInt(min, maxInclusive) { return Math.floor(rand(min, maxInclusive + 1)); }
  function choice(arr) { return arr[randInt(0, arr.length - 1)]; }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function rotatePoint(p, center, rad) {
    const x = p.x - center.x, y = p.y - center.y;
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: center.x + x * c - y * s, y: center.y + x * s + y * c };
  }
  window.TraceRand = { clamp, rand, randInt, choice, shuffle, rotatePoint };
})();
