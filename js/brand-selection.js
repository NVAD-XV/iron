/* --- START OF FILE public/js/brand-selection.js (HOÀN CHỈNH - DÙNG TOKEN, KHÔNG CHỌN SẢNH) --- */

// 1. Kiểm tra đăng nhập (có token và username)
const token = localStorage.getItem('ironx_token');
const username = localStorage.getItem('username');
if (!token || !username) {
    window.location.href = '/login.html';
}

// 2. Xử lý Đăng xuất
const logoutBtn = document.querySelector('.logout-button');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = '/login.html';
    });
}

// 3. Đồng hồ
function updateClock() {
    const clockContainer = document.getElementById('live-clock-container');
    if (clockContainer) {
        const now = new Date();
        clockContainer.innerHTML = `<span class="clock-time">${now.toLocaleTimeString('vi-VN')}</span> | <span class="clock-date">${now.toLocaleDateString('vi-VN')}</span>`;
    }
}
updateClock();
setInterval(updateClock, 1000);

// 4. Modal Thông Báo
const alertModal = document.getElementById('alertModal');
const alertModalMessage = document.getElementById('alertModalMessage');
const closeAlertModalBtn = document.getElementById('closeAlertModal');
const confirmAlertModalBtn = document.getElementById('confirmAlertModal');

function showAlertModal(message) {
    if (alertModalMessage) alertModalMessage.textContent = message;
    if (alertModal) alertModal.style.display = 'flex';
}
function hideAlertModal() {
    if (alertModal) alertModal.style.display = 'none';
}
if (closeAlertModalBtn) closeAlertModalBtn.onclick = hideAlertModal;
if (confirmAlertModalBtn) confirmAlertModalBtn.onclick = hideAlertModal;

// 5. Terminal Bot Logic
const terminalMessages = [
    "Khởi tạo Giao thức IronxSlot... Hoàn tất.",
    "Xác thực danh tính Chỉ Huy... Thành công.",
    "Sảnh game mặc định  đã được thiết lập.",
    "Vui lòng chọn loại game để bắt đầu đồng bộ hóa dữ liệu.",
    "Hiệu suất hệ thống: 100%. Sẵn sàng nhận lệnh."
];
let lastMessageIndex = -1;
let typingInterval;

function typeMessage(element, message) {
    if (typingInterval) clearInterval(typingInterval);
    let i = 0;
    if (element) element.innerHTML = '';
    typingInterval = setInterval(() => {
        if (i < message.length && element) {
            element.textContent += message.charAt(i);
            i++;
        } else {
            clearInterval(typingInterval);
        }
    }, 50);
}

function showNextTerminalMessage() {
    const messageEl = document.getElementById('terminal-message');
    if (!messageEl) return;
    let randomIndex;
    do {
        randomIndex = Math.floor(Math.random() * terminalMessages.length);
    } while (randomIndex === lastMessageIndex && terminalMessages.length > 1);
    lastMessageIndex = randomIndex;
    typeMessage(messageEl, terminalMessages[randomIndex]);
}
showNextTerminalMessage();
setInterval(showNextTerminalMessage, 8000);

// 6. Cập nhật thông tin user (hiển thị tên, token balance)
async function updateUserInfo() {
    try {
        const res = await fetch(`/api/user-info?username=${username}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success && data.userInfo) {
            const welcomeElem = document.getElementById('welcome-message');
            if (welcomeElem) welcomeElem.textContent = `Chào, ${data.userInfo.username}`;
            // Nếu có hiển thị token trên header thì cập nhật
            const tokenDisplay = document.getElementById('coin-display');
            if (tokenDisplay && data.userInfo.token_balance !== undefined) {
                tokenDisplay.textContent = `Token: ${data.userInfo.token_balance}`;
            }
        }
    } catch (err) {
        console.error('Lỗi lấy user info:', err);
    }
}

// 7. Xử lý chọn loại game (dùng brand mặc định 'MM88')
const DEFAULT_BRAND = 'LK68';
const nohuBtn = document.getElementById('select-nohu-btn');
const bancaBtn = document.getElementById('select-banca-btn');
const bcrBtn = document.getElementById('select-bcr-btn');

if (nohuBtn) {
    nohuBtn.onclick = (e) => {
        e.preventDefault();
        sessionStorage.setItem('selectedBrand', DEFAULT_BRAND);
        sessionStorage.setItem('selectedGameType', 'nohu');
        window.location.href = '/dashboard.html';
    };
}
if (bancaBtn) {
    bancaBtn.onclick = (e) => {
        e.preventDefault();
        sessionStorage.setItem('selectedBrand', DEFAULT_BRAND);
        sessionStorage.setItem('selectedGameType', 'banca');
        window.location.href = '/dashboard-fish.html';
    };
}
if (bcrBtn) {
    bcrBtn.onclick = (e) => {
        e.preventDefault();
        sessionStorage.setItem('selectedBrand', DEFAULT_BRAND);
        sessionStorage.setItem('selectedGameType', 'baccarat');
        window.location.href = '/dashboard-bcr.html';
    };
}

// 8. Hiển thị modal chọn loại game
const categoryModal = document.getElementById('categoryChoiceModal');
if (categoryModal) {
    categoryModal.style.display = 'flex';
}

// 9. Xử lý đóng modal khi click ra ngoài
window.onclick = (event) => {
    if (event.target === categoryModal) {
        categoryModal.style.display = 'none';
    }
    if (event.target === alertModal) {
        hideAlertModal();
    }
};

// 10. Hiệu ứng nền di chuột
const overlay = document.querySelector('.video-overlay');
if (overlay) {
    window.addEventListener('mousemove', (e) => {
        overlay.style.setProperty('--mouse-x', `${e.clientX}px`);
        overlay.style.setProperty('--mouse-y', `${e.clientY}px`);
    });
}

// 11. Khởi chạy cập nhật thông tin user
updateUserInfo();

/* --- END OF FILE public/js/brand-selection.js --- */