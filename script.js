/**
 * Neon Tic Tac Toe - Logic & Effects
 */

// --- Audio System (Web Audio API Synthesizer) ---
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;
let soundEnabled = true;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    if (!soundEnabled || !audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    
    switch (type) {
        case 'hover':
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
            break;
            
        case 'click':
            osc.type = 'square';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
            break;
            
        case 'place-x':
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
            break;
            
        case 'place-o':
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.15);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
            break;
            
        case 'win':
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554.37, now + 0.1);
            osc.frequency.setValueAtTime(659.25, now + 0.2);
            osc.frequency.setValueAtTime(880, now + 0.3);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.linearRampToValueAtTime(0, now + 1);
            osc.start(now);
            osc.stop(now + 1);
            break;
            
        case 'draw':
            osc.type = 'square';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.5);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
            break;
    }
}

// --- Particle System ---
function createParticles(x, y, color) {
    const container = document.getElementById('particles-container');
    const particleCount = 30;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random properties
        const size = Math.random() * 6 + 2;
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 100 + 50;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.backgroundColor = color;
        particle.style.boxShadow = `0 0 ${size * 2}px ${color}`;
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        particle.style.setProperty('--tx', `${tx}px`);
        particle.style.setProperty('--ty', `${ty}px`);
        
        container.appendChild(particle);
        
        // Clean up
        setTimeout(() => {
            if (particle.parentNode) {
                particle.parentNode.removeChild(particle);
            }
        }, 1000);
    }
}

// --- Game Logic & State ---
const state = {
    board: Array(9).fill(null),
    currentPlayer: 'X',
    isGameActive: false,
    mode: 'pvp', // 'pvp' or 'pve'
    difficulty: 'easy', // 'easy', 'medium', 'hard'
    scores: { X: 0, O: 0 }
};

const WINNING_COMBINATIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

// DOM Elements
const els = {
    mainMenu: document.getElementById('main-menu'),
    gameScreen: document.getElementById('game-screen'),
    cells: document.querySelectorAll('.cell'),
    board: document.getElementById('board'),
    statusText: document.getElementById('status-text'),
    scoreX: document.getElementById('score-x'),
    scoreO: document.getElementById('score-o'),
    badgeX: document.querySelector('.player-x'),
    badgeO: document.querySelector('.player-o'),
    winningLine: document.getElementById('winning-line'),
    winningLineSvg: document.getElementById('winning-line-svg'),
    resultModal: document.getElementById('result-modal'),
    resultTitle: document.getElementById('result-title'),
    resultMessage: document.getElementById('result-message'),
    p2Label: document.getElementById('p2-label'),
    modalContent: document.querySelector('.modal-content')
};

// --- Initialization & Events ---
function bindEvents() {
    // Menu Buttons
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('mouseenter', () => playSound('hover'));
        btn.addEventListener('click', (e) => {
            playSound('click');
            initAudio();
            const mode = e.currentTarget.dataset.mode;
            const diff = e.currentTarget.dataset.difficulty || 'easy';
            startGame(mode, diff);
        });
    });
    document.getElementById('back-btn').addEventListener('click', () => {
        playSound('click');
        showScreen('main-menu');
        state.isGameActive = false;
    });

    document.getElementById('restart-btn').addEventListener('click', () => {
        playSound('click');
        resetBoard();
    });

    document.getElementById('reset-score-btn').addEventListener('click', () => {
        playSound('click');
        state.scores = { X: 0, O: 0 };
        updateScores();
        resetBoard();
    });

    // Modal Controls
    document.getElementById('play-again-btn').addEventListener('click', () => {
        playSound('click');
        els.resultModal.classList.remove('active');
        els.modalContent.className = 'modal-content glass-panel-glow';
        resetBoard();
    });

    document.getElementById('menu-btn').addEventListener('click', () => {
        playSound('click');
        els.resultModal.classList.remove('active');
        els.modalContent.className = 'modal-content glass-panel-glow';
        showScreen('main-menu');
    });

    // Sound Toggles
    const toggleSound = () => {
        soundEnabled = !soundEnabled;
        const icon = soundEnabled ? '🔊' : '🔇';
        document.querySelectorAll('.sound-toggle .sound-icon').forEach(el => el.textContent = icon);
        if (soundEnabled) initAudio();
    };
    document.getElementById('toggle-sound-menu').addEventListener('click', toggleSound);
    document.getElementById('toggle-sound-game').addEventListener('click', toggleSound);

    // Board Cells
    els.cells.forEach(cell => {
        cell.addEventListener('mouseenter', () => {
            if (state.isGameActive && !state.board[cell.dataset.index] && 
                !(state.mode === 'pve' && state.currentPlayer === 'O')) {
                playSound('hover');
            }
        });
        cell.addEventListener('click', handleCellClick);
    });

    // 3D Board Tilt Effect
    document.addEventListener('mousemove', (e) => {
        if (!els.gameScreen.classList.contains('active')) return;
        const xAxis = (window.innerWidth / 2 - e.pageX) / 25;
        const yAxis = (window.innerHeight / 2 - e.pageY) / 25;
        els.board.style.setProperty('--ry', `${-xAxis}deg`);
        els.board.style.setProperty('--rx', `${yAxis}deg`);
        els.board.classList.add('board-tilt');
    });
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function startGame(mode, difficulty = 'easy') {
    state.mode = mode;
    state.difficulty = difficulty;
    state.scores = { X: 0, O: 0 };
    updateScores();
    
    if (mode === 'pve') {
        els.p2Label.textContent = `AI (${difficulty})`;
    } else {
        els.p2Label.textContent = 'P2 (O)';
    }

    resetBoard();
    showScreen('game-screen');
}

function resetBoard() {
    state.board.fill(null);
    state.currentPlayer = 'X';
    state.isGameActive = true;
    
    els.cells.forEach(cell => {
        cell.innerHTML = '';
        cell.className = 'cell';
    });

    els.winningLine.classList.remove('draw');
    els.winningLineSvg.className = 'winning-line-svg';
    els.gameScreen.classList.remove('shake');
    
    updateStatusDisplay();
}

function updateStatusDisplay() {
    els.statusText.textContent = state.mode === 'pve' && state.currentPlayer === 'O' 
        ? 'AI is thinking...' 
        : `Player ${state.currentPlayer}'s Turn`;
        
    els.statusText.style.color = state.currentPlayer === 'X' ? 'var(--neon-cyan)' : 'var(--neon-pink)';
    els.statusText.style.textShadow = state.currentPlayer === 'X' ? 'var(--glow-cyan)' : 'var(--glow-pink)';
    
    document.querySelector('.status-board').className = `status-board glass-panel turn-${state.currentPlayer.toLowerCase()}`;
    
    if (state.currentPlayer === 'X') {
        els.badgeX.classList.add('active-player-badge');
        els.badgeO.classList.remove('active-player-badge');
    } else {
        els.badgeO.classList.add('active-player-badge');
        els.badgeX.classList.remove('active-player-badge');
    }
}

function updateScores() {
    els.scoreX.textContent = state.scores.X;
    els.scoreO.textContent = state.scores.O;
}

// --- Gameplay Mechanics ---
function handleCellClick(e) {
    if (!state.isGameActive) return;
    
    const cell = e.target.closest('.cell');
    const index = parseInt(cell.dataset.index);

    // Prevent move if cell taken or it's AI's turn
    if (state.board[index] || (state.mode === 'pve' && state.currentPlayer === 'O')) return;

    makeMove(index);
}

function makeMove(index) {
    state.board[index] = state.currentPlayer;
    
    // Render Mark
    const cell = els.cells[index];
    cell.classList.add('occupied');
    const markEl = document.createElement('div');
    markEl.className = `mark ${state.currentPlayer.toLowerCase()}`;
    cell.appendChild(markEl);
    
    playSound(`place-${state.currentPlayer.toLowerCase()}`);
    
    // Check Win/Draw
    const winInfo = checkWin(state.board, state.currentPlayer);
    if (winInfo) {
        handleWin(winInfo);
    } else if (checkDraw(state.board)) {
        handleDraw();
    } else {
        // Next Turn
        state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
        updateStatusDisplay();
        
        if (state.mode === 'pve' && state.currentPlayer === 'O') {
            setTimeout(makeAIMove, 600); // Artificial delay for effect
        }
    }
}

function checkWin(boardState, player) {
    for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
        const [a, b, c] = WINNING_COMBINATIONS[i];
        if (boardState[a] === player && boardState[b] === player && boardState[c] === player) {
            return { combination: WINNING_COMBINATIONS[i], player };
        }
    }
    return null;
}

function checkDraw(boardState) {
    return boardState.every(cell => cell !== null);
}

function handleWin(winInfo) {
    state.isGameActive = false;
    state.scores[winInfo.player]++;
    updateScores();
    
    playSound('win');
    els.gameScreen.classList.add('shake');
    drawWinningLine(winInfo.combination, winInfo.player);
    
    // Particles
    const color = winInfo.player === 'X' ? '#00f3ff' : '#ff00ff';
    winInfo.combination.forEach(idx => {
        const rect = els.cells[idx].getBoundingClientRect();
        createParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, color);
    });

    setTimeout(() => {
        showResultModal(`${winInfo.player === 'O' && state.mode === 'pve' ? 'AI' : 'Player ' + winInfo.player} Wins!`, color);
    }, 1500);
}

function handleDraw() {
    state.isGameActive = false;
    playSound('draw');
    setTimeout(() => {
        showResultModal('Draw! System Override.', '#fff');
    }, 1000);
}

function drawWinningLine(combination, player) {
    const startCell = els.cells[combination[0]];
    const endCell = els.cells[combination[2]];
    
    const boardRect = els.board.getBoundingClientRect();
    const startRect = startCell.getBoundingClientRect();
    const endRect = endCell.getBoundingClientRect();
    
    // Calculate relative coordinates
    const x1 = startRect.left - boardRect.left + startRect.width / 2;
    const y1 = startRect.top - boardRect.top + startRect.height / 2;
    const x2 = endRect.left - boardRect.left + endRect.width / 2;
    const y2 = endRect.top - boardRect.top + endRect.height / 2;
    
    // Extend line slightly past centers
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const extension = 20;
    
    els.winningLine.setAttribute('x1', x1 - Math.cos(angle) * extension);
    els.winningLine.setAttribute('y1', y1 - Math.sin(angle) * extension);
    els.winningLine.setAttribute('x2', x2 + Math.cos(angle) * extension);
    els.winningLine.setAttribute('y2', y2 + Math.sin(angle) * extension);
    
    els.winningLineSvg.className = `winning-line-svg win-${player.toLowerCase()}`;
    
    // Force reflow
    void els.winningLine.offsetWidth;
    els.winningLine.classList.add('draw');
}

function showResultModal(message, color) {
    els.resultTitle.textContent = message.includes('Draw') ? 'STALEMATE' : 'VICTORY';
    els.resultTitle.style.color = color;
    els.resultTitle.style.textShadow = `0 0 10px ${color}, 0 0 20px ${color}`;
    
    els.resultMessage.textContent = message;
    
    if (!message.includes('Draw')) {
        els.modalContent.classList.add('pulse-win');
    }
    
    els.resultModal.classList.add('active');
}

// --- AI Engine ---
function makeAIMove() {
    if (!state.isGameActive) return;
    
    let bestMove;
    const emptyIndices = state.board.map((val, idx) => val === null ? idx : null).filter(val => val !== null);
    
    if (state.difficulty === 'easy') {
        bestMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    } else if (state.difficulty === 'medium') {
        // Try to win
        bestMove = findWinningMove('O') ?? findWinningMove('X') ?? emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    } else if (state.difficulty === 'hard') {
        // Minimax
        bestMove = getBestMoveMinimax();
        if (bestMove === undefined || bestMove === null) {
             bestMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        }
    }
    
    makeMove(bestMove);
}

function findWinningMove(player) {
    for (let i = 0; i < state.board.length; i++) {
        if (state.board[i] === null) {
            const tempBoard = [...state.board];
            tempBoard[i] = player;
            if (checkWin(tempBoard, player)) return i;
        }
    }
    return null;
}

// Minimax Algorithm
function getBestMoveMinimax() {
    let bestScore = -Infinity;
    let move;
    
    for (let i = 0; i < 9; i++) {
        if (state.board[i] === null) {
            state.board[i] = 'O';
            let score = minimax(state.board, 0, false);
            state.board[i] = null;
            if (score > bestScore) {
                bestScore = score;
                move = i;
            }
        }
    }
    return move;
}

const scores = {
    O: 10,
    X: -10,
    tie: 0
};

function minimax(boardState, depth, isMaximizing) {
    if (checkWin(boardState, 'O')) return scores.O - depth;
    if (checkWin(boardState, 'X')) return scores.X + depth;
    if (checkDraw(boardState)) return scores.tie;

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (boardState[i] === null) {
                boardState[i] = 'O';
                let score = minimax(boardState, depth + 1, false);
                boardState[i] = null;
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (boardState[i] === null) {
                boardState[i] = 'X';
                let score = minimax(boardState, depth + 1, true);
                boardState[i] = null;
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

// Bootstrap
document.addEventListener('DOMContentLoaded', bindEvents);
