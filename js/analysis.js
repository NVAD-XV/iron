/* --- START OF FILE public/js/analysis.js (FIXED: two DIFFERENT points based on capital weights) --- */

// Hàm inject modal nhập số dư VND (nếu chưa có)
function injectMoneyModal() {
    if (document.getElementById('moneyInputModal')) return;
    const style = document.createElement('style');
    style.innerHTML = `
        .money-input-modal { display: none; position: fixed; z-index: 10001; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.9); backdrop-filter: blur(8px); justify-content: center; align-items: center; }
        .money-modal-content { background: linear-gradient(145deg, #1a0000, #000); border: 2px solid #d90429; box-shadow: 0 0 30px rgba(217, 4, 41, 0.4); padding: 30px 20px; border-radius: 16px; width: 90%; max-width: 380px; text-align: center; display: flex; flex-direction: column; align-items: center; }
        .money-modal-title { color: #ffd700; font-family: 'Poppins', sans-serif; font-size: 1.3em; margin-bottom: 25px; text-transform: uppercase; font-weight: 700;}
        .money-input-group { position: relative; margin-bottom: 25px; width: 100%; display: flex; justify-content: center; }
        .money-input-field { width: 100%; padding: 12px 50px 12px 20px; font-size: 1.6em; text-align: center; background: #050505; border: 1px solid #d90429; color: #00ff8c; border-radius: 8px; font-weight: bold; outline: none; }
        .money-btn-confirm { background: linear-gradient(90deg, #d90429, #ff3333); color: white; width: 100%; padding: 14px; border: none; border-radius: 50px; font-weight: bold; cursor: pointer; text-transform: uppercase; }
        .money-error-msg { color: #ff3333; margin-bottom: 15px; font-size: 0.85em; display: none; font-weight: bold; }
        .post-hack-content { padding: 10px; text-align: left; width: 100%; }
        .hack-item { font-size: 0.9em; color: #aaa; margin-bottom: 5px; font-family: monospace; }
        .hack-status { margin-top: 10px; color: #ffd700; font-weight: bold; text-align: center; border-top: 1px solid #333; padding-top: 5px; }
    `;
    document.head.appendChild(style);
    const modalHTML = `<div id="moneyInputModal" class="money-input-modal"><div class="money-modal-content"><div class="money-modal-title">NHẬP SỐ DƯ HIỆN TẠI</div><div class="money-input-group"><input type="text" id="userMoneyInput" class="money-input-field" placeholder="0" inputmode="numeric"><span style="position:absolute; right:15px; top:50%; transform:translateY(-50%); color:#666; font-weight:bold;">VNĐ</span></div><div id="moneyError" class="money-error-msg">⚠️ Vốn phải trên 50.000 VNĐ!</div><button id="confirmHackBtn" class="money-btn-confirm">BẮT ĐẦU QUÉT (10 TOKEN)</button><div style="margin-top: 20px; color: #888; font-size: 0.85em; cursor: pointer; text-decoration: underline;" onclick="document.getElementById('moneyInputModal').style.display='none'">Đóng lại</div></div></div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Hàm lấy danh sách điểm và trọng số dựa trên vốn (chỉ 4,8,12,16,20)
function getPointsAndWeights(balance) {
    const points = [4, 8, 12, 16, 20];
    let weights;
    if (balance >= 5000000) {
        weights = [0.05, 0.1, 0.2, 0.3, 0.35];
    } else if (balance >= 2000000) {
        weights = [0.1, 0.15, 0.25, 0.3, 0.2];
    } else if (balance >= 1000000) {
        weights = [0.15, 0.25, 0.3, 0.2, 0.1];
    } else if (balance >= 500000) {
        weights = [0.3, 0.3, 0.25, 0.1, 0.05];
    } else {
        weights = [0.5, 0.3, 0.15, 0.04, 0.01];
    }
    return { points, weights };
}

// Random một điểm từ danh sách theo trọng số
function randomPointFromWeights(points, weights) {
    const rand = Math.random();
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
        sum += weights[i];
        if (rand < sum) return points[i];
    }
    return points[0];
}

// Lấy hai điểm khác nhau dựa trên trọng số và loại trừ điểm đã chọn
function getTwoDifferentPoints(balance) {
    const { points, weights } = getPointsAndWeights(balance);
    // Lấy điểm thứ nhất theo trọng số
    const first = randomPointFromWeights(points, weights);
    // Tìm index của điểm thứ nhất
    const firstIndex = points.indexOf(first);
    // Tạo mảng điểm và trọng số mới không chứa điểm đó
    const remainingPoints = [];
    const remainingWeights = [];
    for (let i = 0; i < points.length; i++) {
        if (i !== firstIndex) {
            remainingPoints.push(points[i]);
            remainingWeights.push(weights[i]);
        }
    }
    // Chuẩn hóa lại trọng số cho các điểm còn lại (tổng = 1)
    const sumWeights = remainingWeights.reduce((a,b) => a+b, 0);
    const normalizedWeights = remainingWeights.map(w => w / sumWeights);
    // Lấy điểm thứ hai từ danh sách còn lại
    const second = randomPointFromWeights(remainingPoints, normalizedWeights);
    return { first, second };
}

// Tính số vòng quay dựa trên vốn
function getSpinRounds(balance) {
    if (balance < 200000) {
        return { quayMoi: Math.floor(Math.random() * 6) + 3,   // 3-8 vòng
                 quayAuto: Math.floor(Math.random() * 8) + 5 }; // 5-12 vòng
    } else if (balance < 500000) {
        return { quayMoi: Math.floor(Math.random() * 8) + 5,   // 5-12 vòng
                 quayAuto: Math.floor(Math.random() * 11) + 8 }; // 8-18 vòng
    } else if (balance < 1000000) {
        return { quayMoi: Math.floor(Math.random() * 8) + 8,   // 8-15 vòng
                 quayAuto: Math.floor(Math.random() * 11) + 12 }; // 12-22 vòng
    } else if (balance < 2000000) {
        return { quayMoi: Math.floor(Math.random() * 9) + 10,  // 10-18 vòng
                 quayAuto: Math.floor(Math.random() * 14) + 15 }; // 15-28 vòng
    } else if (balance < 5000000) {
        return { quayMoi: Math.floor(Math.random() * 11) + 12, // 12-22 vòng
                 quayAuto: Math.floor(Math.random() * 18) + 18 }; // 18-35 vòng
    } else {
        return { quayMoi: Math.floor(Math.random() * 11) + 15, // 15-25 vòng
                 quayAuto: Math.floor(Math.random() * 21) + 20 }; // 20-40 vòng
    }
}

window.onload = () => {
    injectMoneyModal();

    const token = localStorage.getItem('ironx_token');
    if (!token) {
        alert('Vui lòng đăng nhập lại');
        window.location.href = '/';
        return;
    }

    // DOM elements
    const coinDisplay = document.getElementById('coin-display');
    const panelGameImage = document.getElementById('panel-game-image');
    const progressValue = document.getElementById('progress-value');
    const analyzeButton = document.getElementById('analyze-button');
    const endButton = document.getElementById('end-button');
    const confirmModal = document.getElementById('custom-confirm-modal');
    const confirmYesBtn = document.getElementById('confirm-yes');
    const confirmNoBtn = document.getElementById('confirm-no');
    const progressStatusText = document.querySelector('.progress-status-text');
    const infoBox1 = document.getElementById('info-box-1');
    const infoBox2 = document.getElementById('info-box-2');
    const infoBox3 = document.getElementById('info-box-3');
    const scannerBox = document.querySelector('.slot-scanner-box');
    const analysisProgressContainer = document.getElementById('analysis-progress-container');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressBarText = document.getElementById('progress-bar-text');
    const vipSlotBtn = document.getElementById('vip-slot-feature-btn');
    const vipSlotStatusText = document.getElementById('vip-slot-status-text');
    const vipResultModal = document.getElementById('vip-result-modal');
    const vipAlertModal = document.getElementById('vip-alert-modal');
    const closeVipResultBtn = document.getElementById('close-vip-result');
    const closeVipAlertBtn = document.getElementById('close-vip-alert');
    const moduleGameName = document.getElementById('module-game-name');

    // Lấy thông tin từ URL
    const urlParams = new URLSearchParams(window.location.search);
    let gameName = urlParams.get('gameName');
    let imageUrl = urlParams.get('imageUrl');
    let initialWinRate = urlParams.get('winRate') || '90';
    const username = localStorage.getItem('username');
    const selectedBrand = sessionStorage.getItem('selectedBrand');

    if (!username) {
        window.location.href = '/';
        return;
    }

    // Fallback nếu URL thiếu thông tin
    if (!gameName) {
        const saved = sessionStorage.getItem('currentGame');
        if (saved) {
            try {
                const g = JSON.parse(saved);
                gameName = g.gameName;
                imageUrl = g.imageUrl;
                initialWinRate = g.winRate || initialWinRate;
            } catch(e) {}
        }
    }

    if (moduleGameName) moduleGameName.textContent = gameName || 'Không xác định';
    if (panelGameImage && imageUrl) panelGameImage.src = imageUrl;
    if (progressValue) progressValue.textContent = `${initialWinRate}%`;

    let isAnalyzing = false;
    let isUserVip = false;
    let currentInputMoneyRaw = 0;
    let analysisTimerId = null;
    let countdownIntervalId = null;
    let progressAnimationId = null;
    const ACTIVE_ANALYSIS_KEY = 'IronxSlotActiveSlotAnalysis';
    const ANALYSIS_COST = 10;

    const stopAllTimers = () => {
        if (analysisTimerId) clearInterval(analysisTimerId);
        if (countdownIntervalId) clearInterval(countdownIntervalId);
        if (progressAnimationId) cancelAnimationFrame(progressAnimationId);
        analysisTimerId = null; countdownIntervalId = null; progressAnimationId = null;
    };
    const cleanupSession = () => sessionStorage.removeItem(ACTIVE_ANALYSIS_KEY);

    // Quản lý scanner box
    function setScannerStatus(status, extra = {}) {
        if (!scannerBox) return;
        if (status === 'online') {
            scannerBox.innerHTML = `<div class="scanner-lines"><div class="scan-text">ONLINE</div></div>`;
        } else if (status === 'scanning') {
            scannerBox.innerHTML = `<div class="scanner-lines"><div class="scan-text">SCANNING...</div></div>`;
        } else if (status === 'success') {
            const timeMs = extra.timeMs || (Math.floor(Math.random() * 15) + 1);
            const winRate = extra.winRate || progressValue?.textContent || '0%';
            scannerBox.innerHTML = `
                <div class="post-hack-content">
                    <div class="hack-item">CRACK SUCCESS</div>
                    <div class="hack-item">TIME: ${timeMs} ms</div>
                    <div class="hack-item">WIN RATE: ${winRate}</div>
                    <div class="hack-status">PHÂN TÍCH HOÀN TẤT</div>
                </div>
            `;
        }
    }

    // Lấy user info (token_balance, VIP)
    const fetchUserInfo = async () => {
        try {
            const res = await fetch(`/api/user-info?username=${username}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                const balance = data.userInfo.token_balance || 0;
                if (coinDisplay) coinDisplay.textContent = `Token: ${balance}`;
                isUserVip = !!(data.userInfo.is_vip || data.vipData?.isVip);
                if (isUserVip && vipSlotStatusText) {
                    vipSlotStatusText.textContent = "KÍCH HOẠT NGAY";
                    vipSlotStatusText.style.color = "#ffd700";
                }
                const vipBadge = document.getElementById('vip-badge-placeholder');
                if (vipBadge) {
                    vipBadge.innerHTML = isUserVip ? '<span class="vip-status-badge badge-vip">VIP</span>' : '<span class="vip-status-badge badge-normal">MEMBER</span>';
                }
            } else {
                if (coinDisplay) coinDisplay.textContent = `Token: Lỗi`;
            }
        } catch(e) {
            console.error(e);
            if (coinDisplay) coinDisplay.textContent = `Token: Lỗi kết nối`;
        }
    };

    // Hiển thị kết quả
    const displayResults = (results, isResuming = false) => {
        const safe = (val, def) => (val !== undefined && val !== null) ? val : def;
        let quayMoiVong, quayAutoVong;
        if (isResuming && results.quayMoiVong && results.quayAutoVong) {
            quayMoiVong = results.quayMoiVong;
            quayAutoVong = results.quayAutoVong;
        } else {
            const rounds = getSpinRounds(currentInputMoneyRaw);
            quayMoiVong = safe(results.quayMoiVong, rounds.quayMoi);
            quayAutoVong = safe(results.quayAutoVong, rounds.quayAuto);
        }
        // Lấy hai điểm khác nhau dựa trên vốn
        let { first: quayMoiDiem, second: quayAutoDiem } = getTwoDifferentPoints(currentInputMoneyRaw);
        quayMoiDiem = safe(results.quayMoiMucCuoc, quayMoiDiem);
        quayAutoDiem = safe(results.quayAutoMucCuoc, quayAutoDiem);
        const khungGio = safe(results.khungGio, "19h-21h");
        const finalRate = safe(results.finalRate, parseInt(initialWinRate) + Math.floor(Math.random() * 10) + 3);

        if (infoBox1) infoBox1.innerHTML = `<span>QUAY MỒI</span><small>${quayMoiVong} vòng - ${quayMoiDiem} K</small>`;
        if (infoBox2) infoBox2.innerHTML = `<span>QUAY AUTO</span><small>${quayAutoVong} vòng - ${quayAutoDiem} K</small>`;
        if (infoBox3) infoBox3.innerHTML = `<span>KHUNG GIỜ VÀNG</span><small>${khungGio}</small>`;

        if (isResuming) {
            if (progressValue) progressValue.textContent = `${finalRate}%`;
            progressValue.classList.add('success');
        } else {
            const startVal = parseInt(initialWinRate) || 0;
            const duration = 1500;
            let startTime = null;
            progressValue.classList.add('success');
            const animate = (timestamp) => {
                if (!startTime) startTime = timestamp;
                const elapsed = timestamp - startTime;
                const p = Math.min(elapsed / duration, 1);
                const current = Math.floor(startVal + p * (finalRate - startVal));
                if (progressValue) progressValue.textContent = `${current}%`;
                if (p < 1) progressAnimationId = requestAnimationFrame(animate);
                else if (progressValue) progressValue.textContent = `${finalRate}%`;
            };
            progressAnimationId = requestAnimationFrame(animate);
        }
        if (analysisProgressContainer) analysisProgressContainer.style.display = 'none';
        if (analyzeButton) analyzeButton.style.display = 'block';
        setScannerStatus('success', { winRate: `${finalRate}%` });
    };

    const startResultCountdown = (duration) => {
        stopAllTimers();
        let timeLeft = duration;
        if (endButton) endButton.style.display = 'flex';
        if (analyzeButton) analyzeButton.disabled = true;
        const updateTimer = () => {
            const mins = Math.floor(timeLeft / 60);
            const secs = timeLeft % 60;
            if (analyzeButton) analyzeButton.textContent = `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;
        };
        updateTimer();
        countdownIntervalId = setInterval(() => {
            timeLeft--;
            updateTimer();
            if (timeLeft <= 0) {
                clearInterval(countdownIntervalId);
                if (analysisTimerId) clearInterval(analysisTimerId);
                cleanupSession();
                if (progressValue) {
                    progressValue.textContent = "END";
                    progressValue.classList.remove('success');
                    progressValue.classList.add('end-state');
                }
                setTimeout(() => {
                    if (analyzeButton) {
                        analyzeButton.disabled = false;
                        analyzeButton.textContent = `HACK (${ANALYSIS_COST} TOKEN)`;
                    }
                    if (endButton) endButton.style.display = 'none';
                    isAnalyzing = false;
                    setScannerStatus('online');
                }, 3000);
            }
        }, 1000);
    };

    const initializeUI = () => {
        if (panelGameImage && imageUrl) panelGameImage.src = imageUrl;
        if (progressValue) progressValue.textContent = `${initialWinRate}%`;
        progressValue.classList.remove('success', 'end-state');
        if (analyzeButton) {
            analyzeButton.style.display = 'block';
            analyzeButton.disabled = false;
            analyzeButton.textContent = `HACK (${ANALYSIS_COST} TOKEN)`;
        }
        if (endButton) endButton.style.display = 'none';
        if (analysisProgressContainer) analysisProgressContainer.style.display = 'none';
        setScannerStatus('online');
        [infoBox1, infoBox2, infoBox3].forEach(box => {
            if (box) {
                const small = box.querySelector('small');
                if (small) small.textContent = 'Chưa có dữ liệu';
            }
        });
        isAnalyzing = false;
    };

    // Xử lý nút HACK
    analyzeButton.onclick = () => {
        if (isAnalyzing) return;
        const modal = document.getElementById('moneyInputModal');
        if (modal) modal.style.display = 'flex';
        const input = document.getElementById('userMoneyInput');
        if (input) input.focus();
    };

    // Input số dư
    const moneyInput = document.getElementById('userMoneyInput');
    const moneyErrorDiv = document.getElementById('moneyError');
    if (moneyInput) {
        moneyInput.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, "");
            currentInputMoneyRaw = parseInt(val) || 0;
            e.target.value = val.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
            if (moneyErrorDiv) moneyErrorDiv.style.display = 'none';
        });
    }

    // Xác nhận hack
    const confirmHackBtn = document.getElementById('confirmHackBtn');
    if (confirmHackBtn) {
        confirmHackBtn.onclick = async () => {
            if (currentInputMoneyRaw < 50000) {
                if (moneyErrorDiv) moneyErrorDiv.style.display = 'block';
                return;
            }
            const moneyModal = document.getElementById('moneyInputModal');
            if (moneyModal) moneyModal.style.display = 'none';
            if (isAnalyzing) return;
            isAnalyzing = true;
            if (analyzeButton) analyzeButton.style.display = 'none';
            if (analysisProgressContainer) analysisProgressContainer.style.display = 'block';
            if (progressStatusText) progressStatusText.textContent = `Đang phân tích với vốn ${currentInputMoneyRaw.toLocaleString('vi-VN')}đ...`;
            setScannerStatus('scanning');

            let prog = 0;
            const progInterval = setInterval(() => {
                prog += 2;
                if (progressBarFill) progressBarFill.style.width = `${prog}%`;
                if (progressBarText) progressBarText.textContent = `${Math.floor(prog)}%`;
                if (prog >= 100) clearInterval(progInterval);
            }, 100);

            try {
                // 1. Trừ token
                const deductRes = await fetch('/api/deduct-recurring-token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ brandName: selectedBrand })
                });
                const deductData = await deductRes.json();
                if (!deductData.success) {
                    alert(deductData.message || "Không đủ token hoặc lỗi.");
                    clearInterval(progInterval);
                    initializeUI();
                    isAnalyzing = false;
                    return;
                }
                if (coinDisplay) coinDisplay.textContent = `Token: ${deductData.newCoinBalance}`;

                // 2. Phân tích game
                const analyzeRes = await fetch('/api/analyze-game', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ username, winRate: initialWinRate, brandName: selectedBrand, currentBalance: currentInputMoneyRaw })
                });
                const analyzeData = await analyzeRes.json();
                
                await new Promise(resolve => {
                    if (prog >= 100) resolve();
                    else {
                        const check = setInterval(() => {
                            if (prog >= 100) { clearInterval(check); resolve(); }
                        }, 50);
                    }
                });
                clearInterval(progInterval);

                if (analyzeData.success) {
                    let result = analyzeData.analysisResult || {};
                    const rounds = getSpinRounds(currentInputMoneyRaw);
                    const { first, second } = getTwoDifferentPoints(currentInputMoneyRaw);
                    const finalResults = {
                        quayMoiVong: result.quayMoiVong || rounds.quayMoi,
                        quayMoiMucCuoc: result.quayMoiMucCuoc || first,
                        quayAutoVong: result.quayAutoVong || rounds.quayAuto,
                        quayAutoMucCuoc: result.quayAutoMucCuoc || second,
                        khungGio: result.khungGio || "19h-21h",
                        finalRate: result.finalRate || (Math.floor(Math.random() * 11) + 90)
                    };
                    displayResults(finalResults, false);
                    const randTime = Math.floor(Math.random() * 61) + 120;
                    const expiresAt = Date.now() + (randTime * 1000);
                    sessionStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify({
                        gameName, expiresAt, results: finalResults, initialWinRate
                    }));
                    startResultCountdown(randTime);
                } else {
                    alert(analyzeData.message || "Phân tích thất bại. Token đã bị trừ.");
                    initializeUI();
                    isAnalyzing = false;
                }
            } catch (err) {
                console.error(err);
                alert("Lỗi kết nối máy chủ: " + err.message);
                clearInterval(progInterval);
                initializeUI();
                isAnalyzing = false;
            }
        };
    }

    // VIP Feature
    if (vipSlotBtn) {
        vipSlotBtn.onclick = async () => {
            if (!isUserVip) {
                if (vipAlertModal) vipAlertModal.style.display = 'flex';
                return;
            }
            if (vipSlotStatusText) vipSlotStatusText.textContent = "ĐANG GIẢI MÃ...";
            setTimeout(() => {
                if (vipSlotStatusText) {
                    vipSlotStatusText.textContent = "HOÀN TẤT!";
                    vipSlotStatusText.style.color = "#00ff8c";
                }
                const vipBet = document.getElementById('vip-bet-value');
                const vipBig = document.getElementById('vip-big-win');
                const vipMega = document.getElementById('vip-mega-win');
                const vipSuper = document.getElementById('vip-super-win');
                let balance = currentInputMoneyRaw > 0 ? currentInputMoneyRaw : 100000;
                const { points, weights } = getPointsAndWeights(balance);
                const betPoint = randomPointFromWeights(points, weights);
                if (vipBet) vipBet.textContent = betPoint;
                if (vipBig) vipBig.textContent = `${Math.floor(Math.random()*11)+80}%`;
                if (vipMega) vipMega.textContent = `${Math.floor(Math.random()*11)+85}%`;
                if (vipSuper) vipSuper.textContent = `${Math.floor(Math.random()*9)+90}%`;
                if (vipResultModal) vipResultModal.style.display = 'flex';
                setTimeout(() => {
                    if (vipSlotStatusText) {
                        vipSlotStatusText.textContent = "KÍCH HOẠT LẠI";
                        vipSlotStatusText.style.color = "#ffd700";
                    }
                }, 2000);
            }, 3000);
        };
    }
    if (closeVipResultBtn) closeVipResultBtn.onclick = () => { if (vipResultModal) vipResultModal.style.display = 'none'; };
    if (closeVipAlertBtn) closeVipAlertBtn.onclick = () => { if (vipAlertModal) vipAlertModal.style.display = 'none'; };
    window.onclick = (e) => {
        if (e.target === vipAlertModal) vipAlertModal.style.display = 'none';
        if (e.target === vipResultModal) vipResultModal.style.display = 'none';
        if (e.target === document.getElementById('moneyInputModal')) document.getElementById('moneyInputModal').style.display = 'none';
    };

    // Nút DỪNG HACK
    if (confirmYesBtn) {
        confirmYesBtn.onclick = () => {
            stopAllTimers();
            cleanupSession();
            initializeUI();
            if (confirmModal) confirmModal.style.display = 'none';
            isAnalyzing = false;
        };
    }
    if (confirmNoBtn) confirmNoBtn.onclick = () => { if (confirmModal) confirmModal.style.display = 'none'; };
    if (endButton) endButton.onclick = () => { if (confirmModal) confirmModal.style.display = 'flex'; };

    // Khôi phục phiên
    const resumeSession = async () => {
        const saved = sessionStorage.getItem(ACTIVE_ANALYSIS_KEY);
        if (saved) {
            const data = JSON.parse(saved);
            const remain = Math.floor((data.expiresAt - Date.now()) / 1000);
            if (data.gameName === gameName && remain > 0) {
                displayResults(data.results, true);
                startResultCountdown(remain);
                return true;
            } else {
                sessionStorage.removeItem(ACTIVE_ANALYSIS_KEY);
            }
        }
        return false;
    };

    // Khởi chạy
    (async () => {
        injectMoneyModal();
        await fetchUserInfo();
        const resumed = await resumeSession();
        if (!resumed) initializeUI();
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('moneyInputModal');
            if (e.target === modal) modal.style.display = 'none';
        });
    })();
};

/* --- END OF FILE public/js/analysis.js --- */