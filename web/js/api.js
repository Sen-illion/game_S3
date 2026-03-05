// API 数据发送（格式：user_id, game_id, difficulty, levels, accuracy, reaction_time, operation_time, total_time, game_time, timestamp）

function sendGameData(data, token) {
  token = token || 'test_token';
  console.log('[调试] 发送的数据:', data);
  fetch(API_CONFIG.SAVE_DATA_URL, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token
    },
    body: JSON.stringify(data)
  })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (result) { console.log('数据发送成功:', result); })
    .catch(function (err) { console.error('数据发送失败:', err); });
}
