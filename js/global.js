/* --- START OF FILE public/js/global.js --- */

// 1. Đăng ký Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('ServiceWorker registered with scope:', registration.scope);
        registration.onupdatefound = () => {
          const installingWorker = registration.installing;
          installingWorker.onstatechange = () => {
            if (installingWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                console.log('New content is available; please refresh.');
              } else {
                console.log('Content is cached for offline use.');
              }
            }
          };
        };
      })
      .catch(error => {
        console.log('ServiceWorker registration failed:', error);
      });
  });
}

// Helper: lấy token
function getToken() {
  return localStorage.getItem('ironx_token');
}

// Helper: lấy username
function getUsername() {
  return localStorage.getItem('username');
}

// Hàm cập nhật token và VIP (dùng chung)
async function updateVipDisplay(username) {
    if (!username) return;
    const token = getToken();
    if (!token) return;
    
    try {
        const res = await fetch(`/api/user-info?username=${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        console.log('updateVipDisplay response:', data);

        if (data.success) {
            // Cập nhật token balance lên element coin-display
            const coinDisplay = document.getElementById('coin-display');
            if (coinDisplay && data.userInfo.token_balance !== undefined) {
                const balance = data.userInfo.token_balance;
                coinDisplay.textContent = `Token: ${balance}`;
                // Đồng thời lưu vào sessionStorage để các trang khác dùng nếu cần (nhưng ưu tiên từ API)
                sessionStorage.setItem('currentTokenCount', balance);
            }

            // Xử lý VIP
            const userInfo = data.userInfo;
            if (userInfo) {
                const isVip = (userInfo.is_vip === 1 || userInfo.is_vip === true);
                const currentDeposit = userInfo.total_deposit || 0;
                const threshold = 3000000;
                const progressPercent = Math.min(100, (currentDeposit / threshold) * 100);

                const vipContainer = document.getElementById('vip-progress-ui');
                const vipBadgePlace = document.getElementById('vip-badge-placeholder');
                const vipFill = document.getElementById('vip-fill-bar');
                const vipCurrent = document.getElementById('vip-current-money');
                const vipTarget = document.getElementById('vip-target-money');

                if (vipBadgePlace) {
                    if (isVip) {
                        vipBadgePlace.innerHTML = `<span class="vip-status-badge badge-vip">VIP</span>`;
                        if(vipContainer) vipContainer.style.display = 'none';
                    } else {
                        vipBadgePlace.innerHTML = `<span class="vip-status-badge badge-normal">MEMBER</span>`;
                        if(vipContainer) {
                            vipContainer.style.display = 'flex';
                            setTimeout(() => { if(vipFill) vipFill.style.width = `${progressPercent}%`; }, 100);
                            const formatMoney = (n) => {
                                if (n >= 1000000) return (n/1000000).toFixed(1).replace('.0','') + 'tr';
                                if (n >= 1000) return (n/1000).toFixed(0) + 'k';
                                return n;
                            };
                            if(vipCurrent) vipCurrent.textContent = formatMoney(currentDeposit);
                            if(vipTarget) vipTarget.textContent = formatMoney(threshold) + ' (VIP)';
                        }
                    }
                }
            }
        }
    } catch (e) {
        console.error("Lỗi cập nhật VIP/Token:", e);
    }
}

// Hàm chỉ cập nhật token (force)
async function updateTokenDisplay() {
    const username = getUsername();
    if (!username) return 0;
    const token = getToken();
    if (!token) return 0;
    try {
        const res = await fetch(`/api/user-info?username=${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success && data.userInfo && data.userInfo.token_balance !== undefined) {
            const coinDisplay = document.getElementById('coin-display');
            if (coinDisplay) coinDisplay.textContent = `Token: ${data.userInfo.token_balance}`;
            sessionStorage.setItem('currentTokenCount', data.userInfo.token_balance);
            return data.userInfo.token_balance;
        }
    } catch(e) { console.error(e); }
    return 0;
}

// Tự động chạy khi DOM load
document.addEventListener('DOMContentLoaded', () => {
    const username = getUsername();
    const token = getToken();
    if (username && token) {
        updateVipDisplay(username);
    }
});

// Xuất ra global
window.updateVipDisplay = updateVipDisplay;
window.updateTokenDisplay = updateTokenDisplay;
window.getToken = getToken;

/* --- END OF FILE public/js/global.js --- */