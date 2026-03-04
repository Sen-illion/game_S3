// API 数据发送模块

/**
 * 发送游戏数据到服务器
 * @param {Object} data - 游戏数据对象
 */
function sendGameData(data) {
    fetch(API_CONFIG.SAVE_DATA_URL, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': urlParams.token
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(result => {
        console.log('数据发送成功:', result);
    })
    .catch(error => {
        console.error('数据发送失败:', error);
    });
}
