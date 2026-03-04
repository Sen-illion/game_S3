(function () {
  var HISTORY_KEY = "trace_history_v1";
  function loadHistory() {
    try {
      var v = localStorage.getItem(HISTORY_KEY);
      if (!v) return [];
      var arr = JSON.parse(v);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) {}
  }
  function addSession(session) {
    var list = loadHistory();
    list.unshift(session);
    saveHistory(list.slice(0, 50));
    return list;
  }
  function getSessionById(id) {
    var list = loadHistory();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }
  window.TraceStorage = { loadHistory: loadHistory, addSession: addSession, getSessionById: getSessionById };
})();
