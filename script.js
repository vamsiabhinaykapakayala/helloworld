// Game Elements
const gameArea = document.getElementById('gameArea');
const scoreDisplay = document.getElementById('score');
const highScoreDisplay = document.getElementById('highScore');
const timerDisplay = document.getElementById('timer');

// Game State
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;
let targets = [];
let difficulty = 1;
let timeLeft = 60;
let gameActive = false;

// Sounds
const sounds = {
    zap: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-short-laser-gun-shot-1670.mp3'),
    boom: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-arcade-game-explosion-2759.mp3'),
    powerup: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-achievement-bell-600.mp3'),
    bomb: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-explosion-impact-1684.mp3')
};

// Initialize
function initGame() {
    Object.values(sounds).forEach(sound => sound.volume = 0.3);
    
    const startScreen = document.createElement('div');
    startScreen.className = 'start-screen';
    startScreen.innerHTML = `
        <div class="start-container">
            <h1>TARGET ZAP PRO</h1>
            <p>High Score: ${highScore}</p>
            <button id="startBtn">START GAME</button>
            <div class="controls">
                <p>🔫 Click/Tap to shoot</p>
                <p>⭐ Gold stars = 25 points</p>
                <p>💣 Max 2 bombs (-15 points)</p>
                <p>⏱ 60 second time limit</p>
            </div>
        </div>
    `;
    document.body.prepend(startScreen);
    
    document.getElementById('startBtn').addEventListener('click', startGame);
}

// Start Game
function startGame() {
    document.querySelector('.start-screen').remove();
    gameActive = true;
    score = 0;
    timeLeft = 60;
    difficulty = 1;
    targets = [];
    scoreDisplay.textContent = `Score: ${score}`;
    highScoreDisplay.textContent = `High Score: ${highScore}`;
    
    for (let i = 0; i < 8; i++) createTarget(); // Start with 8 targets
    
    const timer = setInterval(() => {
        timeLeft--;
        timerDisplay.textContent = `Time: ${timeLeft}s`;
        
        if (timeLeft <= 0 || !gameActive) {
            clearInterval(timer);
            endGame();
        }
    }, 1000);
    
    gameLoop();
}

// End Game
function endGame() {
    gameActive = false;
    targets.forEach(target => target.element.remove());
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('highScore', highScore);
        setTimeout(() => alert(`New High Score: ${highScore}!`), 300);
    }
    
    setTimeout(() => initGame(), 2000);
}

// Create Targets
function createTarget() {
    const target = document.createElement('div');
    target.className = 'target';
    
    const size = 40 + Math.random() * 40;
    const x = Math.random() * (window.innerWidth - size);
    const y = Math.random() * (window.innerHeight - size);
    const xSpeed = (Math.random() - 0.5) * 6 * difficulty;
    const ySpeed = (Math.random() - 0.5) * 6 * difficulty;
    
    if (Math.random() < 0.25) { // 25% chance for power-up
        target.classList.add('power-up');
        target.textContent = '⭐';
    }
    
    target.style.width = `${size}px`;
    target.style.height = `${size}px`;
    target.style.left = `${x}px`;
    target.style.top = `${y}px`;
    
    gameArea.appendChild(target);
    
    targets.push({
        element: target,
        x, y,
        xSpeed, ySpeed,
        size,
        isPowerUp: target.classList.contains('power-up')
    });
}

// Create Bombs (Optimized)
function createBomb() {
    const currentBombs = targets.filter(t => t.element.classList.contains('bomb')).length;
    
    // 5% chance and max 2 bombs active
    if (Math.random() < 0.05 && currentBombs < 2) {
        const bomb = document.createElement('div');
        bomb.className = 'target bomb';
        bomb.textContent = '💣';
        
        bomb.style.width = '60px';
        bomb.style.height = '60px';
        bomb.style.left = `${Math.random() * (window.innerWidth - 60)}px`;
        bomb.style.top = '-60px';
        
        gameArea.appendChild(bomb);
        
        const bombObj = {
            element: bomb,
            y: -60,
            speed: 3 * difficulty,
            update: function() {
                this.y += this.speed;
                this.element.style.top = `${this.y}px`;
                
                if (this.y > window.innerHeight) {
                    this.element.remove();
                    return false;
                }
                return true;
            }
        };
        
        targets.push(bombObj);
    }
}

// Move Targets
function moveTargets() {
    targets = targets.filter(target => {
        if (target.update) {
            return target.update();
        } else {
            target.x += target.xSpeed;
            target.y += target.ySpeed;
            
            if (target.x <= 0 || target.x >= window.innerWidth - target.size) {
                target.xSpeed *= -1;
            }
            if (target.y <= 0 || target.y >= window.innerHeight - target.size) {
                target.ySpeed *= -1;
            }
            
            target.element.style.left = `${target.x}px`;
            target.element.style.top = `${target.y}px`;
            return true;
        }
    });
}

// Handle Hits
function checkHit(clickX, clickY) {
    if (!gameActive) return;
    
    sounds.zap.currentTime = 0;
    sounds.zap.play();
    
    targets.forEach((target, index) => {
        const targetRect = target.element.getBoundingClientRect();
        if (
            clickX >= targetRect.left &&
            clickX <= targetRect.right &&
            clickY >= targetRect.top &&
            clickY <= targetRect.bottom
        ) {
            // Explosion effect
            const explosion = document.createElement('div');
            explosion.className = 'explosion';
            explosion.style.left = `${target.x}px`;
            explosion.style.top = `${target.y}px`;
            gameArea.appendChild(explosion);
            
            setTimeout(() => explosion.remove(), 500);
            
            // Play sound
            if (target.isPowerUp) {
                sounds.powerup.currentTime = 0;
                sounds.powerup.play();
            } else if (target.element.classList.contains('bomb')) {
                sounds.bomb.currentTime = 0;
                sounds.bomb.play();
            } else {
                sounds.boom.currentTime = 0;
                sounds.boom.play();
            }
            
            // Update score
            let points = 10;
            if (target.isPowerUp) {
                points = 25;
            } else if (target.element.classList.contains('bomb')) {
                points = -15;
            }
            
            score = Math.max(0, score + points);
            scoreDisplay.textContent = `Score: ${score}`;
            
            // Increase difficulty
            if (score > 0 && score % 50 === 0) {
                difficulty += 0.2;
            }
            
            // Remove target
            target.element.remove();
            targets.splice(index, 1);
            
            // Update high score
            if (score > highScore) {
                highScore = score;
                highScoreDisplay.textContent = `High Score: ${highScore}`;
                localStorage.setItem('highScore', highScore);
            }
        }
    });
}

// Event Listeners
gameArea.addEventListener('click', (e) => {
    checkHit(e.clientX, e.clientY);
});

gameArea.addEventListener('touchstart', (e) => {
    e.preventDefault();
    checkHit(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

// Game Loop
function gameLoop() {
    if (!gameActive) return;
    
    moveTargets();
    createBomb();
    
    // Maintain 8-12 targets
    if (targets.length < 8 + Math.min(Math.floor(score/50), 4)) {
        createTarget();
    }
    
    requestAnimationFrame(gameLoop);
}

// Initialize
initGame();