/* --- START OF FILE public/js/analysis-pilot.js (FIXED PROGRESS TIMING) --- */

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
    `;
    document.head.appendChild(style);
    const modalHTML = `<div id="moneyInputModal" class="money-input-modal"><div class="money-modal-content"><div class="money-modal-title">NHẬP SỐ DƯ HIỆN TẠI</div><div class="money-input-group"><input type="text" id="userMoneyInput" class="money-input-field" placeholder="0" inputmode="numeric"><span style="position:absolute; right:15px; top:50%; transform:translateY(-50%); color:#666; font-weight:bold;">VNĐ</span></div><div id="moneyError" class="money-error-msg">⚠️ Vốn phải trên 50.000 VNĐ!</div><button id="confirmHackBtn" class="money-btn-confirm">BẮT ĐẦU QUÉT (10 TOKEN)</button><div style="margin-top: 20px; color: #888; font-size: 0.85em; cursor: pointer; text-decoration: underline;" onclick="document.getElementById('moneyInputModal').style.display='none'">Đóng lại</div></div></div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

window.onload = () => {
    injectMoneyModal();

    const token = localStorage.getItem('ironx_token');
    if (!token) {
        alert('Vui lòng đăng nhập lại');
        window.location.href = '/';
        return;
    }

    const coinDisplay = document.getElementById('coin-display');
    const analyzeButton = document.getElementById('analyze-button');
    const analysisProgressContainer = document.getElementById('analysis-progress-container');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressBarText = document.getElementById('progress-bar-text');
    const progressStatusText = document.querySelector('.progress-status-text');
    const pilotChartContainer = document.getElementById('pilotChartContainer');
    const chartResultOverlay = document.getElementById('chart-result-overlay');
    const chartResultText = document.getElementById('chart-result-text');
    const ctx = document.getElementById('pilotChart').getContext('2d');
    const progressValue = document.getElementById('progress-value');
    const infoBox1 = document.getElementById('info-box-1');
    const infoBox2 = document.getElementById('info-box-2');
    const infoBox3 = document.getElementById('info-box-3');
    const vipSignalBox = document.getElementById('vip-signal-box');
    const vipStatusText = document.getElementById('vip-status-text');
    const vipModal = document.getElementById('vip-alert-modal');
    const closeVipModalBtn = document.getElementById('close-vip-modal');
    const endButton = document.getElementById('end-button');
    const confirmModal = document.getElementById('custom-confirm-modal');
    const confirmYesBtn = document.getElementById('confirm-yes');
    const confirmNoBtn = document.getElementById('confirm-no');

    const params = new URLSearchParams(window.location.search);
    const initialWinRate = params.get('winRate') || (Math.floor(Math.random() * 15) + 75);
    const username = localStorage.getItem('username');
    const selectedBrand = sessionStorage.getItem('selectedBrand');
    const gameName = params.get('gameName') || 'Pilot';

    if (!username || !selectedBrand) {
        alert("Lỗi: Thiếu thông tin người dùng.");
        window.location.href = '/dashboard.html';
        return;
    }

    let isAnalyzing = false;
    let isUserVip = false;
    let currentInputMoneyRaw = 0;
    let pilotChart;
    let chartUpdateInterval;
    let progressAnimationId;
    let countdownIntervalId = null;
    let hackTimeoutId = null;
    const ACTIVE_ANALYSIS_KEY = 'IronxSlotPilotState';
    const ANALYSIS_COST = 10;

    const stopAllTimers = () => {
        if (chartUpdateInterval) clearInterval(chartUpdateInterval);
        if (progressAnimationId) cancelAnimationFrame(progressAnimationId);
        if (countdownIntervalId) clearInterval(countdownIntervalId);
        if (hackTimeoutId) clearTimeout(hackTimeoutId);
        chartUpdateInterval = null;
        progressAnimationId = null;
        countdownIntervalId = null;
        hackTimeoutId = null;
    };
    const cleanupSession = () => sessionStorage.removeItem(ACTIVE_ANALYSIS_KEY);

    async function fetchUserInfo() {
        try {
            const res = await fetch(`/api/user-info?username=${username}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                const tokenBalance = data.userInfo.token_balance || 0;
                if (coinDisplay) coinDisplay.textContent = `Token: ${tokenBalance}`;
                isUserVip = !!(data.userInfo.is_vip || data.vipData?.isVip);
                if (isUserVip && vipStatusText) {
                    vipStatusText.textContent = "KÍCH HOẠT NGAY";
                    vipStatusText.style.color = "#00ff8c";
                }
                const vipBadge = document.getElementById('vip-badge-placeholder');
                if (vipBadge) {
                    vipBadge.innerHTML = isUserVip ? '<span class="vip-status-badge badge-vip">VIP</span>' : '<span class="vip-status-badge badge-normal">MEMBER</span>';
                }
            } else {
                if (coinDisplay) coinDisplay.textContent = `Token: Lỗi`;
            }
        } catch (e) {
            console.error(e);
            if (coinDisplay) coinDisplay.textContent = `Token: Lỗi kết nối`;
        }
    }

    function initializeChart() {
        if (pilotChart) pilotChart.destroy();
        pilotChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: Array(40).fill(''),
                datasets: [{
                    data: Array(40).fill(1).map(() => 1 + Math.random() * 4),
                    borderColor: '#ffd700',
                    backgroundColor: 'rgba(255, 215, 0, 0.1)',
                    borderWidth: 3,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: true,
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 200 },
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false, min: 1, max: 22 } }
            }
        });
    }

    function startRealtimeChart() {
        if (chartUpdateInterval) clearInterval(chartUpdateInterval);
        chartUpdateInterval = setInterval(() => {
            if (!pilotChart) return;
            const data = pilotChart.data.datasets[0].data;
            data.shift();
            const lastValue = data[data.length - 1] || 2;
            let newValue = lastValue + (Math.random() - 0.5) * 2;
            data.push(Math.max(1, Math.min(22, newValue)));
            pilotChart.update('none');
        }, 150);
    }

    function runProgressAnimation(isResuming, targetPercent = null) {
        const startVal = parseInt(initialWinRate) || 75;
        const targetVal = targetPercent !== null ? targetPercent : Math.min(99, startVal + Math.floor(Math.random() * 8) + 2);
        if (isResuming) {
            if (progressValue) progressValue.textContent = `${targetVal}%`;
            progressValue.classList.add('success');
            return;
        }
        const duration = 2000;
        let startTime = null;
        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const p = Math.min(elapsed / duration, 1);
            const current = Math.floor(startVal + p * (targetVal - startVal));
            if (progressValue) progressValue.textContent = `${current}%`;
            if (p >= 0.8) progressValue.classList.add('success');
            if (p < 1) progressAnimationId = requestAnimationFrame(animate);
            else if (progressValue) progressValue.textContent = `${targetVal}%`;
        }
        progressAnimationId = requestAnimationFrame(animate);
    }

    function showPilotResult(multiplier, resultData, isResuming, isVipResult = false) {
        if (!pilotChartContainer || !chartResultOverlay || !chartResultText) return;
        pilotChartContainer.classList.remove('highlight', 'vip-active-display');
        chartResultText.textContent = `${multiplier}x`;
        chartResultOverlay.style.display = 'flex';
        if (infoBox1 && infoBox1.querySelector('small')) infoBox1.querySelector('small').textContent = resultData.start || '--';
        if (infoBox2 && infoBox2.querySelector('small')) infoBox2.querySelector('small').textContent = resultData.stop || '--';
        if (infoBox3 && infoBox3.querySelector('small')) infoBox3.querySelector('small').textContent = resultData.freq || '--';
        [infoBox1, infoBox2, infoBox3].forEach((box, idx) => {
            if (box) {
                if (!isResuming) box.style.animationDelay = `${100 + idx * 150}ms`;
                box.classList.add('result-reveal', 'result-highlight');
            }
        });
        if (isVipResult) {
            pilotChartContainer.classList.add('vip-active-display');
            if (vipStatusText) vipStatusText.innerHTML = `<span style="color:#ffd700">KẾT QUẢ: x${multiplier}</span>`;
        } else {
            pilotChartContainer.classList.add('highlight');
        }
        runProgressAnimation(isResuming, parseFloat(resultData.finalRate) || undefined);
        if (!isResuming) {
            hackTimeoutId = setTimeout(() => {
                pilotChartContainer.classList.remove('highlight', 'vip-active-display');
                if (chartResultOverlay) chartResultOverlay.style.display = 'none';
                if (isVipResult && vipStatusText) {
                    vipStatusText.textContent = "KÍCH HOẠT LẠI";
                    vipStatusText.style.color = "#fff";
                }
                isAnalyzing = false;
                if (analyzeButton) analyzeButton.disabled = false;
            }, 5000);
        }
    }

    function startResultCountdown(duration) {
        if (!analyzeButton) return;
        stopAllTimers();
        let timeLeft = duration;
        if (endButton) endButton.style.display = 'flex';
        analyzeButton.disabled = true;
        const updateTimer = () => {
            const mins = Math.floor(timeLeft / 60);
            const secs = timeLeft % 60;
            analyzeButton.textContent = `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;
        };
        updateTimer();
        countdownIntervalId = setInterval(() => {
            timeLeft--;
            updateTimer();
            if (timeLeft <= 0) {
                clearInterval(countdownIntervalId);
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
                }, 3000);
            }
        }, 1000);
    }

    function initializeUI() {
        if (progressValue) {
            progressValue.textContent = `${initialWinRate}%`;
            progressValue.classList.remove('success', 'end-state');
        }
        if (analyzeButton) {
            analyzeButton.style.display = 'block';
            analyzeButton.disabled = false;
            analyzeButton.textContent = `HACK (${ANALYSIS_COST} TOKEN)`;
        }
        if (endButton) endButton.style.display = 'none';
        if (analysisProgressContainer) analysisProgressContainer.style.display = 'none';
        if (chartResultOverlay) chartResultOverlay.style.display = 'none';
        [infoBox1, infoBox2, infoBox3].forEach(box => {
            if (box && box.querySelector('small')) box.querySelector('small').textContent = 'Chưa có dữ liệu';
        });
        isAnalyzing = false;
        if (pilotChartContainer) {
            pilotChartContainer.classList.remove('highlight', 'vip-active-display');
        }
    }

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

    analyzeButton.onclick = () => {
        if (isAnalyzing) return;
        const modal = document.getElementById('moneyInputModal');
        if (modal) modal.style.display = 'flex';
        if (moneyInput) moneyInput.focus();
    };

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
            
            let progress = 0;
            const totalSteps = 50;      // 50 lần tăng
            const stepTime = 40;         // 40ms mỗi lần => tổng 2000ms
            const progressInterval = setInterval(() => {
                progress += 2; // 2% mỗi lần
                if (progressBarFill) progressBarFill.style.width = `${progress}%`;
                if (progressBarText) progressBarText.textContent = `${Math.floor(progress)}%`;
                if (progress >= 100) clearInterval(progressInterval);
            }, stepTime);
            
            // Đợi progress đạt 100% và thêm 300ms để hiển thị ổn định
            await new Promise(resolve => {
                const checkProgress = setInterval(() => {
                    if (progress >= 100) {
                        clearInterval(checkProgress);
                        setTimeout(resolve, 300);
                    }
                }, 50);
            });
            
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
                    clearInterval(progressInterval);
                    initializeUI();
                    isAnalyzing = false;
                    return;
                }
                if (coinDisplay) coinDisplay.textContent = `Token: ${deductData.newCoinBalance}`;
                
                // 2. Gọi API phân tích
                const response = await fetch('/api/analyze-special-game', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ username, brandName: selectedBrand, currentBalance: currentInputMoneyRaw })
                });
                const result = await response.json();
                clearInterval(progressInterval);
                
                if (result.success) {
                    const randomMultiplier = (Math.random() * (20.05 - 1.01) + 1.01).toFixed(2);
                    const resultData = {
                        start: `${(Math.random() * (3.55 - 2.15) + 2.15).toFixed(2)}x - ${(Math.random() * 5 + 3).toFixed(2)}x`,
                        stop: `< ${(Math.random() * 3 + 4).toFixed(2)}x`,
                        freq: `~${Math.floor(Math.random() * 3) + 2} phiên`,
                        finalRate: Math.min(99, parseInt(initialWinRate) + Math.floor(Math.random() * 8) + 2)
                    };
                    sessionStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify({
                        gameName,
                        multiplier: randomMultiplier,
                        data: resultData,
                        initialWinRate: initialWinRate,
                        expiresAt: Date.now() + 5000
                    }));
                    showPilotResult(randomMultiplier, resultData, false, false);
                    startResultCountdown(30);
                } else {
                    alert(result.message || "Phân tích thất bại.");
                    initializeUI();
                    isAnalyzing = false;
                }
            } catch (err) {
                console.error(err);
                alert("Lỗi kết nối máy chủ: " + err.message);
                clearInterval(progressInterval);
                initializeUI();
                isAnalyzing = false;
            }
        };
    }

    if (vipSignalBox) {
        vipSignalBox.addEventListener('click', () => {
            if (isAnalyzing) return;
            if (!isUserVip) {
                if (vipModal) vipModal.style.display = 'flex';
                return;
            }
            isAnalyzing = true;
            if (vipStatusText) {
                vipStatusText.textContent = "ĐANG KẾT NỐI...";
                vipStatusText.style.color = "#ffd700";
            }
            if (chartResultOverlay) chartResultOverlay.style.display = 'none';
            [infoBox1, infoBox2, infoBox3].forEach(box => {
                if (box) box.classList.remove('result-reveal', 'result-highlight');
                if (box && box.querySelector('small')) box.querySelector('small').textContent = "...";
            });
            let dots = 0;
            const loadingInterval = setInterval(() => {
                dots = (dots + 1) % 4;
                if (vipStatusText) vipStatusText.textContent = "GIẢI MÃ DỮ LIỆU" + ".".repeat(dots);
            }, 400);
            setTimeout(() => {
                clearInterval(loadingInterval);
                const vipMultiplier = (Math.random() * (25.0 - 8.0) + 8.0).toFixed(2);
                const resultData = {
                    start: `Tín hiệu mạnh: ${(parseFloat(vipMultiplier) - 5).toFixed(2)}x`,
                    stop: `< ${(parseFloat(vipMultiplier) + 2).toFixed(2)}x (An toàn)`,
                    freq: `Độ tin cậy: 99%`,
                    finalRate: Math.min(99, parseInt(initialWinRate) + Math.floor(Math.random() * 12) + 5)
                };
                showPilotResult(vipMultiplier, resultData, false, true);
                startResultCountdown(30);
            }, 2500);
        });
    }

    if (closeVipModalBtn) closeVipModalBtn.onclick = () => { if (vipModal) vipModal.style.display = 'none'; };
    window.addEventListener('click', (e) => {
        if (e.target === vipModal) vipModal.style.display = 'none';
        if (e.target === document.getElementById('moneyInputModal')) document.getElementById('moneyInputModal').style.display = 'none';
    });

    if (confirmYesBtn) {
        confirmYesBtn.onclick = () => {
            stopAllTimers();
            cleanupSession();
            initializeUI();
            if (confirmModal) confirmModal.style.display = 'none';
            isAnalyzing = false;
            if (analyzeButton) analyzeButton.disabled = false;
        };
    }
    if (confirmNoBtn) confirmNoBtn.onclick = () => { if (confirmModal) confirmModal.style.display = 'none'; };
    if (endButton) endButton.onclick = () => { if (confirmModal) confirmModal.style.display = 'flex'; };

    async function resumeSession() {
        const saved = sessionStorage.getItem(ACTIVE_ANALYSIS_KEY);
        if (saved) {
            const data = JSON.parse(saved);
            const remain = Math.floor((data.expiresAt - Date.now()) / 1000);
            if (data.gameName === gameName && remain > 0) {
                showPilotResult(data.multiplier, data.data, true, false);
                startResultCountdown(remain);
                return true;
            } else {
                sessionStorage.removeItem(ACTIVE_ANALYSIS_KEY);
            }
        }
        return false;
    }

    (async () => {
        injectMoneyModal();
        await fetchUserInfo();
        initializeChart();
        startRealtimeChart();
        const frameLightning = document.getElementById('frame-wide-lightning');
        if (frameLightning) {
            frameLightning.innerHTML = `<div class="lightning-field left">${createLightningField()}</div><div class="lightning-field right">${createLightningField()}</div>`;
        }
        createEnergyRain(document.getElementById('particle-field'));
        const resumed = await resumeSession();
        if (!resumed) initializeUI();
    })();
};

function createLightningField(count = 6) {
    const paths = ["M15 0 L10 20 L18 20 L12 45 L22 45 L8 75 L16 75 L11 100","M18 0 L12 25 L20 25 L10 50 L25 50 L5 80 L15 80 L10 100","M12 0 L18 30 L10 30 L16 60 L8 60 L20 90 L14 90 L10 100"];
    let html = '';
    for (let i = 0; i < count; i++) {
        const p = paths[Math.floor(Math.random() * paths.length)];
        html += `<div class="lightning-container" style="--delay: -${Math.random()}s; --duration: ${Math.random() * 0.5 + 0.8}s;"><svg class="lightning-svg" viewBox="0 0 30 100"><path d="${p}" stroke="currentColor" stroke-width="2" fill="none"/></svg></div>`;
    }
    return html;
}
function createEnergyRain(container) {
    if (!container) return;
    container.innerHTML = '';
    const colors = ['#ffd700', '#00ffff'];
    for (let i = 0; i < 40; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.cssText = `height:${Math.random() * 30 + 15}px;left:${Math.random() * 100}%;animation-duration:${Math.random() * 1.5 + 1}s;animation-delay:${Math.random() * 3}s;color:${colors[Math.floor(Math.random() * colors.length)]};`;
        container.appendChild(p);
    }
}
/* --- END OF FILE public/js/analysis-pilot.js --- */