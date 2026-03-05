// 解析 URL 参数：user_id, token, difficulty, levels（未提供时按 difficulty 取默认关卡数）

(function () {
  function parseUrlParams() {
    var q = {};
    var search = (typeof location !== 'undefined' && location.search) ? location.search.slice(1) : '';
    search.split('&').forEach(function (pair) {
      var p = pair.split('=');
      var k = decodeURIComponent((p[0] || '').trim());
      var v = decodeURIComponent((p[1] || '').replace(/\+/g, ' ').trim());
      if (k) q[k] = v;
    });

    var def = typeof URL_PARAMS_DEFAULTS !== 'undefined' ? URL_PARAMS_DEFAULTS : { user_id: 'test_user', token: 'test_token', difficulty: 1, LEVELS_BY_DIFFICULTY: { 1: 10, 2: 10, 3: 10, 4: 10 } };
    var levelsByDiff = def.LEVELS_BY_DIFFICULTY || { 1: 10, 2: 10, 3: 10, 4: 10 };

    var user_id = (q.user_id !== undefined && q.user_id !== '') ? String(q.user_id) : (def.user_id || 'test_user');
    var token = (q.token !== undefined && q.token !== '') ? String(q.token) : (def.token || 'test_token');
    var difficulty = (q.difficulty !== undefined && q.difficulty !== '') ? parseInt(q.difficulty, 10) : (def.difficulty || 1);
    if (isNaN(difficulty) || difficulty < 1 || difficulty > 4) difficulty = 1;

    var levels;
    if (q.levels !== undefined && q.levels !== '') {
      levels = parseInt(q.levels, 10);
      if (isNaN(levels) || levels < 1) levels = levelsByDiff[difficulty] || 1;
    } else {
      levels = levelsByDiff[difficulty] != null ? levelsByDiff[difficulty] : 1;
    }

    return { user_id: user_id, token: token, difficulty: difficulty, levels: levels };
  }

  if (typeof window !== 'undefined') {
    window.URL_PARAMS = parseUrlParams();
    window.parseUrlParams = parseUrlParams;
  }
})();
