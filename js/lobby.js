// --- START OF FILE lobby.js (FIXED FOR CURRENT BACKEND) ---

// Biến lưu URL bàn sắp vào
let pendingTableUrl = "";
let pendingTableId = null;
let pendingTableName = "";

// Hàm vẽ bảng cầu (giữ nguyên)
function generateGridHTML(resultStr) {
    let processedData = [];
    resultStr.split('').forEach(char => {
        if (char === 'T') {
            if (processedData.length > 0) processedData[processedData.length - 1].hasTie = true;
        } else if (char === 'P' || char === 'B') {
            processedData.push({ type: char, hasTie: false });
        }
    });

    let columns = [];
    if (processedData.length > 0) {
        let currentCol = [];
        let lastType = null;
        processedData.forEach(item => {
            if (item.type !== lastType) {
                if (currentCol.length > 0) columns.push(currentCol);
                currentCol = [item];
                lastType = item.type;
            } else {
                currentCol.push(item);
            }
        });
        if (currentCol.length > 0) columns.push(currentCol);
    }

    const maxCols = 12;
    const numRows = 6;
    let displayGrid = Array(numRows).fill(null).map(() => Array(maxCols).fill(null));

    let currentGridCol = 0;
    for (const columnData of columns.slice(-maxCols)) {
        if (currentGridCol >= maxCols) break;
        for (let i = 0; i < columnData.length; i++) {
            const item = columnData[i];
            if (i < numRows) {
                displayGrid[i][currentGridCol] = item;
            } else {
                let turnCol = currentGridCol + (i - (numRows - 1));
                if (turnCol < maxCols) {
                    displayGrid[numRows - 1][turnCol] = item;
                }
            }
        }
        currentGridCol++;
    }

    let html = '<div class="road-grid-wrapper">';
    for (let c = 0; c < maxCols; c++) {
        html += '<div class="road-col">';
        for (let r = 0; r < numRows; r++) {
            const node = displayGrid[r][c];
            if (node) {
                let colorClass = (node.type === 'P') ? 'p' : 'b';
                let tieClass = (node.hasTie) ? 'has-tie' : '';
                html += `<div class="road-cell"><div class="bead ${colorClass} ${tieClass}"></div></div>`;
            } else {
                html += `<div class="road-cell"></div>`;
            }
        }
        html += '</div>';
    }
    html += '</div>';
    return html;
}

// Helper lấy token
function getToken() {
    return localStorage.getItem('ironx_token');
}

function getUsername() {
    return localStorage.getItem('username');
}

// --- LOGIC LOAD DỮ LIỆU TỪ API /api/tables (CẦN BACKEND CÓ API NÀY) ---
const grid = document.getElementById('tablesGrid');
let socket;
try { socket = io(); } catch(e) {}

if (socket) {
    socket.on('server_update', (data) => {
        if (data && data.length > 0) renderTables(data);
    });
}

async function fetchInitialData() {
    try {
        const res = await fetch('/api/tables');
        const json = await res.json();
        if (json.status === 'success' && json.data && json.data.length > 0) {
            renderTables(json.data);
        } else {
            if(grid) grid.innerHTML = '<div style="color:#666; text-align:center; padding:50px;">ĐANG ĐỢI DỮ LIỆU TỪ BOT...</div>';
        }
    } catch (e) { 
        console.error(e);
        if(grid) grid.innerHTML = '<div style="color:#ff6b6b; text-align:center; padding:50px;">Lỗi tải dữ liệu, thử lại sau</div>';
        // Nếu chưa có API, bạn có thể dùng mock data để test:
        // const mockData = [ { table_id: 1, table_name: "BÀN 1", result: "PBPBTBPB", status: 1, aiWinRate: 92 }, ... ];
        // renderTables(mockData);
    }
}
fetchInitialData();

// --- HÀM RENDER CHÍNH ---
function renderTables(data) {
    if(!grid) return;
    grid.innerHTML = ''; 
    
    let processedData = data.map(item => {
        const resultStr = item.result || "";
        let isInterrupted = (!resultStr || resultStr.length < 5 || item.status === 0);
        
        let winRate = item.aiWinRate || 85; 
        
        let tier = 'red';
        if (winRate >= 85) {
            tier = 'gold';
        } else if (winRate >= 70) {
            tier = 'green';
        } else {
            tier = 'red';
        }

        if (isInterrupted) {
            winRate = 0;
            tier = 'off';
        }

        let sortScore = 0;
        if (tier === 'gold') sortScore = 3000 + winRate;
        else if (tier === 'green') sortScore = 2000 + winRate;
        else if (tier === 'red') sortScore = 1000 + winRate;
        else sortScore = -1;

        let rawName = (item.table_name || "").toUpperCase().replace("BACCARAT", "").replace("BÀN", "").trim();
        let displayName = "BÀN BACCARAT " + rawName;
        
        return { ...item, resultStr, isInterrupted, winRate, tier, sortScore, displayName };
    });

    processedData.sort((a, b) => b.sortScore - a.sortScore);

    processedData.forEach(item => {
        const { table_id, resultStr, isInterrupted, winRate, tier, displayName } = item;
        let cardClass = 'casino-card';
        let rateClass = '';
        let aiLabel = '';
        let rateDisplay = `WIN ${winRate}%`;

        if (isInterrupted) {
            rateDisplay = 'BẢO TRÌ';
            aiLabel = '<span style="color:#666;">OFFLINE</span>';
        } else {
            if (tier === 'gold') {
                cardClass += ' card-vip';
                rateClass = 'rate-gold'; 
                aiLabel = '<span style="color:#ffd700; font-weight:bold;">★ SUPER VIP ★</span>';
            } else if (tier === 'green') {
                rateClass = 'rate-green';
                aiLabel = '<span style="color:#00ff41;">TỈ LỆ THẮNG</span>';
            } else {
                rateClass = 'rate-red';
                aiLabel = '<span style="color:#ff003c;">RỦI RO CAO</span>';
            }
        }
        
        const liveStatus = isInterrupted ? 'OFF ●' : 'LIVE ●';
        const liveColor = isInterrupted ? '#555' : '#0f0';
        const pCount = (resultStr.match(/P/g) || []).length;
        const bCount = (resultStr.match(/B/g) || []).length;
        const tCount = (resultStr.match(/T/g) || []).length;

        const card = document.createElement('div');
        card.className = cardClass;
        card.onclick = () => {
            if (isInterrupted) return;
            pendingTableId = table_id;
            pendingTableName = displayName;
            pendingTableUrl = `tool.html?tableId=${table_id}&tableName=${encodeURIComponent(displayName)}`;
            const modal = document.getElementById('confirmModal');
            if(modal) modal.style.display = 'flex';
        };
        
        card.innerHTML = `
            <div class="cc-header">
                <div class="cc-name-wrapper">
                    <span class="cc-name">${displayName}</span>
                </div>
                <div class="cc-header-right">
                    <div class="inline-stats">
                        <div class="stat-item-inline player">
                            <span class="stat-count-inline">${pCount}</span>
                            <span class="stat-label-inline">PLAYER</span>
                        </div>
                        <div class="stat-item-inline tie">
                            <span class="stat-count-inline">${tCount}</span>
                            <span class="stat-label-inline">HÒA</span>
                        </div>
                        <div class="stat-item-inline banker">
                            <span class="stat-count-inline">${bCount}</span>
                            <span class="stat-label-inline">BANKER</span>
                        </div>
                    </div>
                    <div class="live-status" style="color:${liveColor};">${liveStatus}</div>
                </div>
            </div>
            <div class="cc-body">
                <div class="cc-grid-area">${generateGridHTML(resultStr)}</div>
                <div class="cc-predict-area">
                    <span style="font-size:0.6rem; margin-bottom:5px;">${aiLabel}</span>
                    <div class="cc-rate ${rateClass}">${rateDisplay}</div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// --- XỬ LÝ XÁC NHẬN VÀO BÀN (TRỪ 5 TOKEN) ---
document.addEventListener('DOMContentLoaded', () => {
    const btnCancel = document.querySelector('.btn-cancel');
    if(btnCancel) btnCancel.onclick = () => {
        const modal = document.getElementById('confirmModal');
        if(modal) modal.style.display = 'none';
        pendingTableUrl = "";
        pendingTableId = null;
        pendingTableName = "";
    };
    
    const btnConfirm = document.getElementById('btnConfirmAction');
    if(btnConfirm) {
        btnConfirm.onclick = async () => {
            const token = getToken();
            const username = getUsername();
            if (!token || !username) {
                alert('Vui lòng đăng nhập');
                window.location.href = '/login.html';
                return;
            }
            if (!pendingTableId) {
                alert('Không xác định được bàn');
                return;
            }
            try {
                // Gọi API trừ 5 token (phí vào bàn)
                const deductRes = await fetch('/api/deduct-recurring-token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ brandName: 'baccarat' })
                });
                const deductData = await deductRes.json();
                if (!deductData.success) {
                    alert(deductData.message || 'Không đủ token để vào bàn');
                    const modal = document.getElementById('confirmModal');
                    if(modal) modal.style.display = 'none';
                    return;
                }
                // Chuyển hướng sang tool.html
                window.location.href = pendingTableUrl;
            } catch (err) {
                console.error(err);
                alert('Lỗi kết nối, thử lại sau');
                const modal = document.getElementById('confirmModal');
                if(modal) modal.style.display = 'none';
            }
        };
    }
});

// --- END OF FILE lobby.js ---