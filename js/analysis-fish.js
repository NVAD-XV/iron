/* --- START OF FILE public/js/analysis-fish.js (FIXED TOKEN) --- */

function injectMoneyModal() {
    if (document.getElementById('moneyInputModal')) return;
    const style = document.createElement('style');
    style.innerHTML = `
        .money-input-modal { display: none; position: fixed; z-index: 10001; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.9); backdrop-filter: blur(8px); justify-content: center; align-items: center; animation: fadeIn 0.3s ease-out; }
        .money-modal-content { background: linear-gradient(145deg, #1a0000, #000); border: 2px solid #d90429; box-shadow: 0 0 30px rgba(217, 4, 41, 0.4); padding: 30px 20px; border-radius: 16px; width: 90%; max-width: 380px; text-align: center; display: flex; flex-direction: column; align-items: center; }
        .money-modal-title { color: #ffd700; font-family: 'Poppins', sans-serif; font-size: 1.3em; margin-bottom: 25px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700;}
        .money-input-group { position: relative; margin-bottom: 25px; width: 100%; display: flex; justify-content: center; align-items: center; }
        .money-input-field { width: 100%; padding: 12px 50px 12px 20px; font-size: 1.6em; text-align: center; background: #050505; border: 1px solid #d90429; color: #00ff8c; border-radius: 8px; font-weight: bold; outline: none; box-shadow: inset 0 0 10px rgba(0,0,0,0.5); }
        .money-input-field:focus { border-color: #00ff8c; box-shadow: 0 0 15px rgba(0, 255, 140, 0.2); }
        .money-currency { position: absolute; right: 15px; top: 50%; transform: translateY(-50%); color: #666; font-weight: bold; font-size: 1em; pointer-events: none; }
        .money-btn-confirm { background: linear-gradient(90deg, #d90429, #ff3333); color: white; width: 100%; padding: 14px; border: none; border-radius: 50px; font-weight: bold; font-size: 1em; cursor: pointer; text-transform: uppercase; transition: 0.2s; box-shadow: 0 5px 15px rgba(217, 4, 41, 0.3); }
        .money-btn-confirm:active { transform: scale(0.95); }
        .money-error-msg { color: #ff3333; margin-bottom: 15px; font-size: 0.85em; display: none; animation: shake 0.3s; font-weight: bold; }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    `;
    document.head.appendChild(style);
    const modalHTML = `
        <div id="moneyInputModal" class="money-input-modal">
            <div class="money-modal-content">
                <div class="money-modal-title">NHẬP SỐ DƯ HIỆN TẠI</div>
                <div class="money-input-group">
                    <input type="text" id="userMoneyInput" class="money-input-field" placeholder="0" autocomplete="off" inputmode="numeric">
                    <span class="money-currency">VNĐ</span>
                </div>
                <div id="moneyError" class="money-error-msg">⚠️ Vốn phải trên 50.000 VNĐ mới có thể HACK!</div>
                <button id="confirmHackBtn" class="money-btn-confirm">BẮT ĐẦU QUÉT (10 TOKEN)</button>
                <div style="margin-top: 20px; color: #888; font-size: 0.85em; cursor: pointer; text-decoration: underline;" onclick="document.getElementById('moneyInputModal').style.display='none'">Đóng lại</div>
            </div>
        </div>
    `;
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
    const panelGameImage = document.getElementById('panel-game-image');
    const progressValue = document.getElementById('progress-value');
    const analyzeButton = document.getElementById('analyze-button');
    const endButton = document.getElementById('end-button');
    const confirmModal = document.getElementById('custom-confirm-modal');
    const confirmYesBtn = document.getElementById('confirm-yes');
    const confirmNoBtn = document.getElementById('confirm-no');
    const gameNameBottom = document.getElementById('game-name-display-bottom');
    const moduleGameName = document.getElementById('module-game-name');
    const analysisProgressContainer = document.getElementById('analysis-progress-container');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressBarText = document.getElementById('progress-bar-text');
    const progressStatusText = document.querySelector('.progress-status-text');
    const infoBox1 = document.getElementById('info-box-1');
    const infoBox2 = document.getElementById('info-box-2');
    const infoBox3 = document.getElementById('info-box-3');

    const vipFishBtn = document.getElementById('vip-fish-feature-btn');
    const vipFishStatusText = document.getElementById('vip-fish-status-text');
    const vipFishResultModal = document.getElementById('vip-fish-result-modal');
    const closeVipFishResultBtn = document.getElementById('close-vip-fish-result');
    const vipAlertModal = document.getElementById('vip-alert-modal');
    
    const fishNormalRate = document.getElementById('fish-normal-rate');
    const fishMediumRate = document.getElementById('fish-medium-rate');
    const fishSpecialRate = document.getElementById('fish-special-rate');

    const moneyInputModal = document.getElementById('moneyInputModal');
    const userMoneyInput = document.getElementById('userMoneyInput');
    const confirmHackBtn = document.getElementById('confirmHackBtn');
    const moneyError = document.getElementById('moneyError');

    let isUserVip = false;
    let currentInputMoneyRaw = 0;

    const params = new URLSearchParams(window.location.search);
    const gameName = params.get('gameName');
    const imageUrl = params.get('imageUrl');
    const initialWinRate = params.get('winRate');
    const lobbyName = decodeURIComponent(params.get('lobbyName'));
    const username = localStorage.getItem('username');
    const selectedBrand = sessionStorage.getItem('selectedBrand');

    if (!username || !gameName || !imageUrl || !lobbyName || !selectedBrand) {
        alert("Lỗi thông tin.");
        window.location.href = '/dashboard-fish.html';
        return;
    }

    let isAnalyzing = false;
    let analysisTimerId = null;
    let countdownIntervalId = null;
    let progressAnimationId = null; 
    const ACTIVE_ANALYSIS_KEY = 'IronxSlotActiveFishAnalysis';

    // === UTILS ===
    const createParticleBurstEffect = () => { 
        const container = document.querySelector('.particle-burst'); 
        if (!container) return; 
        container.innerHTML = ''; 
        const particleCount = 40; 
        const radius = 200; 
        for (let i = 0; i < particleCount; i++) { 
            const particle = document.createElement('div'); 
            particle.className = 'particle'; 
            const angle = Math.random() * 360; 
            const duration = Math.random() * 1.5 + 1; 
            const delay = Math.random() * 2.5; 
            particle.style.setProperty('--angle', `${angle}deg`); 
            particle.style.setProperty('--duration', `${duration}s`); 
            particle.style.setProperty('--delay', `${delay}s`); 
            particle.style.setProperty('--radius', `${radius}px`); 
            container.appendChild(particle); 
        } 
    };
    const createScrollingText = (element, text) => { if (element) element.innerHTML = `<span class="scrolling-text">${text}</span>`; };
    const createEnergyRain = (container) => { 
        if (!container) return; 
        container.innerHTML = ''; 
        const count = 40; 
        const colors = ['#ffd700', '#00ffff']; 
        for (let i = 0; i < count; i++) { 
            const p = document.createElement('div'); 
            p.className = 'particle'; 
            p.style.cssText = `height:${Math.random()*30+15}px;left:${Math.random()*100}%;animation-duration:${Math.random()*1.5+1}s;animation-delay:${Math.random()*3}s;color:${colors[Math.floor(Math.random()*colors.length)]};`; 
            container.appendChild(p); 
        } 
    };
    const createLightningField = (count = 6) => { 
        const paths=["M15 0 L10 20 L18 20 L12 45 L22 45 L8 75 L16 75 L11 100","M18 0 L12 25 L20 25 L10 50 L25 50 L5 80 L15 80 L10 100","M12 0 L18 30 L10 30 L16 60 L8 60 L20 90 L14 90 L10 100","M12 0 L18 30 L10 30 L16 60 L8 60 L20 90 L14 90 L10 100"]; 
        let html=''; 
        for(let i=0;i<count;i++){const p=paths[Math.floor(Math.random()*paths.length)];html+=`<div class="lightning-container" style="--delay: -${Math.random()}s; --duration: ${Math.random()*0.5+0.8}s;"><svg class="lightning-svg" viewBox="0 0 30 100"><path d="${p}" stroke="currentColor" stroke-width="2" fill="none"/></svg></div>`;} 
        return html; 
    };

    // Lấy thông tin user (có token)
    const fetchUserInfoFromServer = async () => { 
        try { 
            const res = await fetch(`/api/user-info?username=${username}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            }); 
            const data = await res.json(); 
            if (data.success) { 
                // Lấy token từ token_balance (giống pilot)
                const balance = data.userInfo.token_balance || 0;
                if (coinDisplay) coinDisplay.textContent = `Token: ${balance}`; 
                isUserVip = (data.userInfo.is_vip === 1 || data.userInfo.is_vip === true);
                if (isUserVip && vipFishStatusText) {
                    vipFishStatusText.textContent = "KÍCH HOẠT NGAY";
                    vipFishStatusText.style.color = "#ffd700";
                }
            } 
        } catch (e) { console.error(e); } 
    };

    const cleanupSession = () => { sessionStorage.removeItem(ACTIVE_ANALYSIS_KEY); };
    const handleInsufficientTokens = (message) => { stopAllTimers(); cleanupSession(); alert(message); window.location.href = '/dashboard-fish.html'; };
    const stopAllTimers = () => { 
        if (analysisTimerId) clearInterval(analysisTimerId); 
        if (countdownIntervalId) clearInterval(countdownIntervalId); 
        if (progressAnimationId) cancelAnimationFrame(progressAnimationId); 
        analysisTimerId = null; countdownIntervalId = null; progressAnimationId = null;
    };
    
    const handleRecurringDeduction = async () => { 
        try { 
            const response = await fetch('/api/deduct-recurring-token', { 
                method: 'POST', 
                headers: { 
                    'Content-Type': 'application/json', 
                    'Authorization': `Bearer ${token}` 
                }, 
                body: JSON.stringify({ brandName: selectedBrand }) 
            }); 
            const result = await response.json(); 
            if (result.success && coinDisplay) { 
                coinDisplay.textContent = `Token: ${result.newCoinBalance}`; 
                if (progressStatusText) progressStatusText.textContent = `Đã trừ 10 Token để duy trì hack...`; 
            } else if (result.outOfTokens) { 
                handleInsufficientTokens(result.message); 
            } 
        } catch (error) { console.error(error); } 
    };
    
    function showBossExplosion() { 
        const frame = document.querySelector('.analysis-content'); 
        if(!frame) return; 
        const overlay = document.createElement('div'); 
        overlay.className = 'scatter-popup-overlay'; 
        overlay.innerHTML = `<div class="sunburst-bg"></div><div class="scatter-popup-content"><img src="/assets/images/fish-bonus.gif" class="scatter-icon-img" alt="Boss"><div class="scatter-text-main">BOSS<br>ĐÃ NỔ</div><div class="scatter-subtext">Vui lòng HACK lại lượt mới</div></div>`; 
        frame.appendChild(overlay); 
        setTimeout(() => { if(overlay) overlay.remove(); }, 4000);
    }
    function hideBossExplosion() { 
        const overlay = document.querySelector('.scatter-popup-overlay'); 
        if(overlay) overlay.remove(); 
    }
    function setupVisuals() { 
        if (moduleGameName) moduleGameName.textContent = gameName; 
        createScrollingText(gameNameBottom, gameName); 
        if (panelGameImage) panelGameImage.src = imageUrl; 
        document.querySelectorAll('.glitch-layer').forEach(layer => { 
            if(layer) layer.style.backgroundImage = `url(${imageUrl})`; 
        }); 
        const frameLightning = document.getElementById('frame-wide-lightning'); 
        if (frameLightning) { 
            frameLightning.innerHTML = `<div class="lightning-field left">${createLightningField()}</div><div class="lightning-field right">${createLightningField()}</div>`; 
        } 
        createEnergyRain(document.getElementById('particle-field')); 
        createParticleBurstEffect(); 
    }
    
    function initializeUI() {
        setupVisuals(); 
        hideBossExplosion();
        const startPercent = (initialWinRate && initialWinRate !== 'null') ? initialWinRate : 0;
        if (progressValue) progressValue.textContent = `${startPercent}%`;
        progressValue.classList.remove('success', 'end-state');
        [infoBox1, infoBox2, infoBox3].forEach(box => { 
            if (box) { box.classList.remove('result-reveal', 'result-highlight'); const small = box.querySelector('small'); if(small) small.textContent = 'Chưa có dữ liệu'; }
        });
        if (analyzeButton) {
            analyzeButton.style.display = 'block'; 
            analyzeButton.disabled = false; 
            analyzeButton.textContent = "HACK (10 TOKEN)";
        }
        if (endButton) endButton.style.display = 'none';
        if (analysisProgressContainer) analysisProgressContainer.style.display = 'none';
        if (progressStatusText) progressStatusText.textContent = "";
        isAnalyzing = false;
    }

    function forceStopHack() { if(confirmModal) confirmModal.style.display = 'none'; stopAllTimers(); cleanupSession(); initializeUI(); }

    function displayResults(results, isResuming = false) {
        const targetVal = results.finalRate;
        if (infoBox1) infoBox1.innerHTML = `<span>BẮN MỒI CÁ NHỎ</span><small>${results.banMoi}</small>`;
        if (infoBox2) infoBox2.innerHTML = `<span>BẮN AUTO CÁ LỚN</span><small>${results.banAuto}</small>`;
        if (infoBox3) infoBox3.innerHTML = `<span>BẮN BOSS ĐẠN LỚN</span><small>${results.banBoss}</small>`;
        [infoBox1, infoBox2, infoBox3].forEach((box, index) => { 
            if (box) { if (isResuming) box.style.animationDelay = '0s'; else box.style.animationDelay = `${index * 0.15}s`; box.classList.add('result-reveal', 'result-highlight'); }
        });
        if (analysisProgressContainer) analysisProgressContainer.style.display = 'none';
        if (analyzeButton) analyzeButton.style.display = 'block';
        if (isResuming) { 
            if (progressValue) progressValue.textContent = `${targetVal}%`; 
            progressValue.classList.add('success'); 
            return; 
        }
        const startVal = parseInt(initialWinRate) || 0; 
        const finalDisplayVal = targetVal; 
        const duration = 1500; 
        let startTime = null;
        progressValue.classList.add('success'); 
        progressValue.style.color = '#00ff8c'; 
        progressValue.style.textShadow = '0 0 10px #00ff8c, 0 0 20px #00b894';
        function animationStep(timestamp) { 
            if (!startTime) startTime = timestamp; 
            const progress = Math.min((timestamp - startTime) / duration, 1); 
            const currentValue = Math.floor(startVal + (progress * (finalDisplayVal - startVal))); 
            if (progressValue) progressValue.textContent = `${currentValue}%`; 
            if (progress < 1) { progressAnimationId = requestAnimationFrame(animationStep); } 
            else { if (progressValue) progressValue.textContent = `${finalDisplayVal}%`; } 
        }
        progressAnimationId = requestAnimationFrame(animationStep);
    }

    function startResultCountdown(durationInSeconds) {
        stopAllTimers(); 
        let timeLeft = durationInSeconds; 
        if (endButton) endButton.style.display = 'flex'; 
        const updateTimer = () => { 
            const minutes = Math.floor(timeLeft / 60); 
            const seconds = timeLeft % 60; 
            if (analyzeButton) analyzeButton.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`; 
        };
        if (analyzeButton) analyzeButton.disabled = true; 
        updateTimer();
        countdownIntervalId = setInterval(() => { 
            timeLeft--; 
            updateTimer(); 
            if (timeLeft <= 0) { 
                clearInterval(countdownIntervalId); 
                if (analysisTimerId) clearInterval(analysisTimerId); 
                cleanupSession(); 
                if (progressValue) progressValue.textContent = "END"; 
                progressValue.classList.remove('success'); 
                progressValue.classList.add('end-state'); 
                showBossExplosion(); 
                setTimeout(() => { 
                    if (analyzeButton) { analyzeButton.disabled = false; analyzeButton.textContent = "HACK (10 TOKEN)"; }
                    if (endButton) endButton.style.display = 'none'; 
                    isAnalyzing = false; 
                }, 4000); 
            } 
        }, 1000);
        analysisTimerId = setInterval(handleRecurringDeduction, 60000);
    }

    function resumeAnalysis(savedState) {
        const remainingTime = Math.floor((savedState.expiresAt - Date.now()) / 1000);
        if (remainingTime > 0) { 
            setupVisuals(); 
            displayResults(savedState.results, true); 
            startResultCountdown(remainingTime); 
            if (progressStatusText) progressStatusText.textContent = `Đã khôi phục phiên phân tích.`; 
        } else { 
            cleanupSession(); 
            initializeUI(); 
        }
    }

    // Money input logic
    if (userMoneyInput) {
        userMoneyInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, "");
            if (value.length > 20) value = value.slice(0, 20);
            currentInputMoneyRaw = parseInt(value) || 0;
            e.target.value = value.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
            if (moneyError) moneyError.style.display = 'none';
        });
    }

    if (analyzeButton) {
        analyzeButton.onclick = (e) => {
            e.preventDefault();
            if (isAnalyzing) return;
            if (userMoneyInput) userMoneyInput.value = ''; 
            currentInputMoneyRaw = 0; 
            if (moneyError) moneyError.style.display = 'none';
            if (moneyInputModal) moneyInputModal.style.display = 'flex';
            if (userMoneyInput) userMoneyInput.focus();
        };
    }

    if (confirmHackBtn) {
        confirmHackBtn.onclick = async () => {
            if (currentInputMoneyRaw < 50000) { if (moneyError) moneyError.style.display = 'block'; return; }
            if (moneyInputModal) moneyInputModal.style.display = 'none';
            if (isAnalyzing) return;
            isAnalyzing = true;
            initializeUI(); stopAllTimers(); cleanupSession();
            if (analyzeButton) analyzeButton.style.display = 'none'; 
            if (endButton) endButton.style.display = 'none';
            if (analysisProgressContainer) analysisProgressContainer.style.display = 'block';
            if (progressStatusText) progressStatusText.textContent = `Đang phân tích mục tiêu với mức vốn ${currentInputMoneyRaw.toLocaleString('vi-VN')}đ...`;
            
            let progress = 0;
            const progressInterval = setInterval(() => { 
                progress += 2; 
                if (progressBarFill) progressBarFill.style.width = `${progress}%`; 
                if (progressBarText) progressBarText.textContent = `${Math.floor(progress)}%`; 
                if (progress >= 100) clearInterval(progressInterval); 
            }, 100);

            setTimeout(async () => {
                clearInterval(progressInterval);
                try {
                    const deductRes = await fetch('/api/deduct-recurring-token', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify({ brandName: selectedBrand })
                    });
                    const deductData = await deductRes.json();
                    if (!deductData.success) {
                        alert(deductData.message);
                        initializeUI();
                        return;
                    }
                    if (coinDisplay) coinDisplay.textContent = `Token: ${deductData.newCoinBalance}`;

                    const response = await fetch('/api/analyze-game', { 
                        method: 'POST', 
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, 
                        body: JSON.stringify({ username, winRate: initialWinRate, brandName: selectedBrand, currentBalance: currentInputMoneyRaw }) 
                    });
                    const result = await response.json();

                    if (result.success) {
                        const svResult = result.analysisResult || {};
                        const startRate = parseInt(initialWinRate) || 0;
                        const calculatedRate = Math.min(99, startRate + Math.floor(Math.random()*3)+2);

                        let danMoi = "1K"; let danBoss = "5K";
                        if(currentInputMoneyRaw > 5000000) { danMoi = "10K"; danBoss = "50K"; }
                        else if(currentInputMoneyRaw > 1000000) { danMoi = "5K"; danBoss = "20K"; }

                        const analysisResults = { 
                            finalRate: calculatedRate, 
                            banMoi: `${svResult.quayMoiVong || Math.floor(Math.random() * 20) + 10} lượt (Đạn ${danMoi})`, 
                            banAuto: `${svResult.quayAutoVong || Math.floor(Math.random() * 30) + 15} lượt`, 
                            banBoss: `${Math.floor(Math.random() * 20) + 10} lượt (Đạn ${danBoss})` 
                        };
                        
                        const randomTime = Math.floor(Math.random() * (180 - 120 + 1)) + 120;
                        const expiresAt = Date.now() + (randomTime * 1000);
                        const stateToSave = { gameName, expiresAt, results: analysisResults, initialWinRate: initialWinRate };
                        sessionStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(stateToSave));
                        displayResults(analysisResults, false);
                        startResultCountdown(randomTime);
                    } else if (result.outOfTokens) {
                        handleInsufficientTokens(result.message);
                    } else {
                        if (progressStatusText) progressStatusText.textContent = result.message;
                        setTimeout(() => { initializeUI(); }, 2000);
                    }
                } catch (error) {
                    console.error(error);
                    if (progressStatusText) progressStatusText.textContent = 'Lỗi kết nối máy chủ.';
                    setTimeout(() => { initializeUI(); }, 2000);
                }
            }, 5000);
        };
    }

    if (vipFishBtn) {
        vipFishBtn.addEventListener('click', () => {
            if (isAnalyzing) return;
            if (!isUserVip) { if(vipAlertModal) vipAlertModal.style.display = 'flex'; } 
            else {
                if (vipFishStatusText) {
                    vipFishStatusText.textContent = "ĐANG QUÉT MỤC TIÊU..."; 
                    vipFishStatusText.style.color = "#fff";
                }
                let dots = 0; 
                const loadingInterval = setInterval(() => { 
                    dots = (dots + 1) % 4; 
                    if (vipFishStatusText) vipFishStatusText.textContent = "ĐANG QUÉT" + ".".repeat(dots); 
                }, 400);
                setTimeout(() => {
                    clearInterval(loadingInterval); 
                    if (vipFishStatusText) {
                        vipFishStatusText.textContent = "HOÀN TẤT!"; 
                        vipFishStatusText.style.color = "#00ff8c";
                    }
                    const rate1 = Math.floor(Math.random() * 21) + 10; 
                    const rate2 = Math.floor(Math.random() * 36) + 35; 
                    const rate3 = Math.floor(Math.random() * 16) + 80;
                    if (fishNormalRate) fishNormalRate.textContent = `${rate1}%`; 
                    if (fishMediumRate) fishMediumRate.textContent = `${rate2}%`; 
                    if (fishSpecialRate) fishSpecialRate.textContent = `${rate3}%`;
                    if (vipFishResultModal) vipFishResultModal.style.display = 'flex';
                    setTimeout(() => { 
                        if (vipFishStatusText) {
                            vipFishStatusText.textContent = "KÍCH HOẠT LẠI"; 
                            vipFishStatusText.style.color = "#ffd700";
                        }
                    }, 2000);
                }, 3000);
            }
        });
    }

    if(closeVipFishResultBtn) closeVipFishResultBtn.onclick = () => { if(vipFishResultModal) vipFishResultModal.style.display = 'none'; };
    if(vipAlertModal) { const closeAlert = vipAlertModal.querySelector('.btn-vip-action'); if(closeAlert) closeAlert.onclick = () => vipAlertModal.style.display = 'none'; }
    window.addEventListener('click', (e) => {
        if (e.target == moneyInputModal) moneyInputModal.style.display = 'none';
        if (e.target == vipFishResultModal) vipFishResultModal.style.display = 'none';
        if (e.target == vipAlertModal) vipAlertModal.style.display = 'none';
        if (e.target == confirmModal) confirmModal.style.display = 'none';
    });
    if (endButton) {
        endButton.addEventListener('click', () => { if(confirmModal) confirmModal.style.display = 'flex'; });
    }
    if (confirmNoBtn) confirmNoBtn.addEventListener('click', () => { if(confirmModal) confirmModal.style.display = 'none'; });
    if (confirmYesBtn) confirmYesBtn.addEventListener('click', () => { forceStopHack(); });

    (async () => {
        await fetchUserInfoFromServer();
        const savedAnalysisJSON = sessionStorage.getItem(ACTIVE_ANALYSIS_KEY);
        if (savedAnalysisJSON) {
            const savedAnalysis = JSON.parse(savedAnalysisJSON);
            if (savedAnalysis.gameName === gameName) { resumeAnalysis(savedAnalysis); } 
            else { initializeUI(); }
        } else { initializeUI(); }
    })();
    window.addEventListener('pageshow', function(event) { if (event.persisted) fetchUserInfoFromServer(); });
};

/* --- END OF FILE public/js/analysis-fish.js --- */