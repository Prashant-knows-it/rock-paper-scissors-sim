class Entity {
    constructor(x, y, type, size) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.size = size;
        this.radius = size / 2;
        
        // Random velocity
        const speed = 0.5 + Math.random() * 1.5;
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        
        // Visual properties
        this.image = new Image();
        this.imageLoaded = false;
        this.image.onload = () => {
            this.imageLoaded = true;
        };
        
        // Set image source based on type
        const imageUrls = {
            rock: 'https://user-gen-media-assets.s3.amazonaws.com/gpt4o_images/358d59dd-fafa-43f5-80ae-aa26d27f451b.png',
            paper: 'https://user-gen-media-assets.s3.amazonaws.com/gpt4o_images/4e7c7e95-17aa-498c-a902-e3f4e2b62727.png',
            scissors: 'https://user-gen-media-assets.s3.amazonaws.com/gpt4o_images/fd964a39-5c92-438b-a5ed-646071e76a7a.png'
        };
        this.image.src = imageUrls[type];
        
        // Battle effects
        this.flashTime = 0;
        this.isFlashing = false;
    }
    
    update(canvas, speedMultiplier) {
        // Update position
        this.x += this.vx * speedMultiplier;
        this.y += this.vy * speedMultiplier;
        
        // Bounce off walls
        if (this.x - this.radius <= 0 || this.x + this.radius >= canvas.width) {
            this.vx *= -1;
            this.x = Math.max(this.radius, Math.min(canvas.width - this.radius, this.x));
        }
        if (this.y - this.radius <= 0 || this.y + this.radius >= canvas.height) {
            this.vy *= -1;
            this.y = Math.max(this.radius, Math.min(canvas.height - this.radius, this.y));
        }
        
        // Add slight random movement variation
        if (Math.random() < 0.02) {
            this.vx += (Math.random() - 0.5) * 0.1;
            this.vy += (Math.random() - 0.5) * 0.1;
            
            // Limit speed
            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (speed > 2) {
                this.vx = (this.vx / speed) * 2;
                this.vy = (this.vy / speed) * 2;
            }
        }
        
        // Update flash effect
        if (this.isFlashing) {
            this.flashTime -= 16; // Assuming ~60fps
            if (this.flashTime <= 0) {
                this.isFlashing = false;
            }
        }
    }
    
    render(ctx) {
        ctx.save();
        
        // Flash effect
        if (this.isFlashing) {
            ctx.globalAlpha = 0.7 + 0.3 * Math.sin(this.flashTime * 0.05);
        }
        
        if (this.imageLoaded) {
            ctx.drawImage(
                this.image,
                this.x - this.radius,
                this.y - this.radius,
                this.size,
                this.size
            );
        } else {
            // Fallback rendering
            ctx.fillStyle = this.getColor();
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw type letter
            ctx.fillStyle = 'white';
            ctx.font = `${this.size / 2}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.type[0].toUpperCase(), this.x, this.y);
        }
        
        ctx.restore();
    }
    
    getColor() {
        const colors = {
            rock: '#8B4513',
            paper: '#FFFFFF',
            scissors: '#FF0000'
        };
        return colors[this.type] || '#000000';
    }
    
    collidesWith(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (this.radius + other.radius);
    }
    
    battle(other) {
        const rules = {
            rock: 'scissors',
            paper: 'rock',
            scissors: 'paper'
        };
        
        if (this.type === other.type) {
            return null; // No winner
        }
        
        if (rules[this.type] === other.type) {
            return this; // This entity wins
        } else {
            return other; // Other entity wins
        }
    }
    
    flash() {
        this.isFlashing = true;
        this.flashTime = 300; // Flash for ~300ms
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.life = 30;
        this.maxLife = 30;
        this.color = color;
        this.size = 2 + Math.random() * 3;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.1; // Gravity
        this.life--;
    }
    
    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    isDead() {
        return this.life <= 0;
    }
}

// New function to check if there is a winner
function checkWinner(entities) {
    let rockAlive = false;
    let paperAlive = false;
    let scissorsAlive = false;

    for (const entity of entities) {
        if (entity.type === 'rock') rockAlive = true;
        if (entity.type === 'paper') paperAlive = true;
        if (entity.type === 'scissors') scissorsAlive = true;
        if (rockAlive && paperAlive && scissorsAlive) return null; // all types alive, no winner yet
    }

    if (rockAlive && !paperAlive && !scissorsAlive) return 'Rock';
    if (!rockAlive && paperAlive && !scissorsAlive) return 'Paper';
    if (!rockAlive && !paperAlive && scissorsAlive) return 'Scissors';
    return null;
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.entities = [];
        this.particles = [];
        this.isRunning = true;
        this.lastSpawnTime = 0;
        this.spawnDelay = 500; // milliseconds
        
        // Settings
        this.settings = {
            entityCount: 75,
            speed: 1.0,
            entitySize: 25,
            spawnRate: 2
        };
        
        // Statistics
        this.stats = {
            rock: 0,
            paper: 0,
            scissors: 0,
            total: 0
        };
        
        this.winner = null; // Track winner state
        
        this.setupCanvas();
        this.bindEvents();
        this.initializeEntities();
        this.gameLoop();
    }
    
    setupCanvas() {
        // Set canvas size
        const container = this.canvas.parentElement;
        this.canvas.width = Math.min(800, container.clientWidth - 32);
        this.canvas.height = Math.min(600, window.innerHeight - 300);
        
        // Handle window resize
        window.addEventListener('resize', () => {
            const container = this.canvas.parentElement;
            this.canvas.width = Math.min(800, container.clientWidth - 32);
            this.canvas.height = Math.min(600, window.innerHeight - 300);
        });
    }
    
    bindEvents() {
        document.getElementById('playPauseBtn').addEventListener('click', () => {
            this.togglePlayPause();
        });
        
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.reset();
        });
        
        document.getElementById('entityCountSlider').addEventListener('input', (e) => {
            this.settings.entityCount = parseInt(e.target.value);
            document.getElementById('entityCountValue').textContent = e.target.value;
        });
        
        document.getElementById('speedSlider').addEventListener('input', (e) => {
            this.settings.speed = parseFloat(e.target.value);
            document.getElementById('speedValue').textContent = e.target.value;
        });
        
        document.getElementById('sizeSlider').addEventListener('input', (e) => {
            this.settings.entitySize = parseInt(e.target.value);
            document.getElementById('sizeValue').textContent = e.target.value;
            // Update existing entities
            this.entities.forEach(entity => {
                entity.size = this.settings.entitySize;
                entity.radius = this.settings.entitySize / 2;
            });
        });
    }
    
    initializeEntities() {
        this.entities = [];
        this.winner = null;
        const types = ['rock', 'paper', 'scissors'];
        
        for (let i = 0; i < this.settings.entityCount; i++) {
            const x = this.settings.entitySize + Math.random() * (this.canvas.width - this.settings.entitySize * 2);
            const y = this.settings.entitySize + Math.random() * (this.canvas.height - this.settings.entitySize * 2);
            const type = types[Math.floor(Math.random() * types.length)];
            
            this.entities.push(new Entity(x, y, type, this.settings.entitySize));
        }
    }
    
    spawnEntity() {
        if (this.entities.length >= this.settings.entityCount) return;
        
        const types = ['rock', 'paper', 'scissors'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        let x, y;
        let attempts = 0;
        do {
            x = this.settings.entitySize + Math.random() * (this.canvas.width - this.settings.entitySize * 2);
            y = this.settings.entitySize + Math.random() * (this.canvas.height - this.settings.entitySize * 2);
            attempts++;
        } while (attempts < 50 && this.isPositionOccupied(x, y));
        
        this.entities.push(new Entity(x, y, type, this.settings.entitySize));
    }
    
    isPositionOccupied(x, y) {
        return this.entities.some(entity => {
            const dx = entity.x - x;
            const dy = entity.y - y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            return distance < (entity.radius + this.settings.entitySize / 2) * 2;
        });
    }
    
    update() {
        if (!this.isRunning) return;

        // No update if winner declared
        if (this.winner) return;
        
        // Update entities
        this.entities.forEach(entity => {
            entity.update(this.canvas, this.settings.speed);
        });
        
        // Check collisions and battles
        for (let i = 0; i < this.entities.length; i++) {
            for (let j = i + 1; j < this.entities.length; j++) {
                const entity1 = this.entities[i];
                const entity2 = this.entities[j];
                
                if (entity1.collidesWith(entity2)) {
                    const winner = entity1.battle(entity2);
                    if (winner) {
                        // Convert loser to winner's type
                        const loser = winner === entity1 ? entity2 : entity1;
                        
                        // Create particles
                        this.createBattleParticles(loser.x, loser.y, loser.getColor());
                        
                        // Flash effect
                        winner.flash();
                        loser.flash();
                        
                        // Convert loser
                        loser.type = winner.type;
                        loser.image.src = winner.image.src;
                        loser.imageLoaded = false;
                        loser.image.onload = () => {
                            loser.imageLoaded = true;
                        };
                        
                        // Separate entities to prevent continuous collision
                        const dx = entity2.x - entity1.x;
                        const dy = entity2.y - entity1.y;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        if (distance > 0) {
                            const separationDistance = entity1.radius + entity2.radius + 2;
                            const separationRatio = separationDistance / distance;
                            const separationX = dx * separationRatio * 0.5;
                            const separationY = dy * separationRatio * 0.5;
                            
                            entity1.x -= separationX;
                            entity1.y -= separationY;
                            entity2.x += separationX;
                            entity2.y += separationY;
                        }
                    }
                }
            }
        }
        
        // Update particles
        this.particles = this.particles.filter(particle => {
            particle.update();
            return !particle.isDead();
        });
        
        // Spawn new entities if needed
        const currentTime = Date.now();
        if (currentTime - this.lastSpawnTime > this.spawnDelay / this.settings.spawnRate) {
            this.spawnEntity();
            this.lastSpawnTime = currentTime;
        }
        
        // Update statistics
        this.updateStats();

        // Check winner condition
        const possibleWinner = checkWinner(this.entities);
        if (possibleWinner) {
            this.winner = possibleWinner;
            this.isRunning = false; // pause the simulation
        }
    }
    
    createBattleParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#f8f9fa';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Render entities
        this.entities.forEach(entity => {
            entity.render(this.ctx);
        });
        
        // Render particles
        this.particles.forEach(particle => {
            particle.render(this.ctx);
        });
        
        // Render winner message if there is one
        if (this.winner) {
            this.ctx.save();
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = 'white';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`${this.winner} won the battle!`, this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.restore();
        }
        
        // Render game status
        if (!this.isRunning && !this.winner) {
            this.ctx.save();
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = 'white';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.restore();
        }
    }
    
    updateStats() {
        this.stats = { rock: 0, paper: 0, scissors: 0, total: 0 };
        
        this.entities.forEach(entity => {
            this.stats[entity.type]++;
            this.stats.total++;
        });
        
        // Update UI
        document.getElementById('rockCount').textContent = this.stats.rock;
        document.getElementById('paperCount').textContent = this.stats.paper;
        document.getElementById('scissorsCount').textContent = this.stats.scissors;
        document.getElementById('totalCount').textContent = this.stats.total;
    }
    
    togglePlayPause() {
        if (this.winner) return; // disable pause after winner
        
        this.isRunning = !this.isRunning;
        const btn = document.getElementById('playPauseBtn');
        btn.textContent = this.isRunning ? 'Pause' : 'Play';
        btn.className = this.isRunning ? 'btn btn--primary' : 'btn btn--secondary';
    }
    
    reset() {
        this.entities = [];
        this.particles = [];
        this.isRunning = true;
        this.winner = null;
        this.lastSpawnTime = 0;
        
        const btn = document.getElementById('playPauseBtn');
        btn.textContent = 'Pause';
        btn.className = 'btn btn--primary';
        
        this.initializeEntities();
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
