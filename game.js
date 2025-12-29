// ゲーム定数
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const WORLD_WIDTH = 5000; // ワールドの幅を拡大
const GROUND_Y = 500;

// プレイヤーの状態
const STATE = {
    IDLE: 'IDLE',
    RUNNING: 'RUNNING',
    JUMPING: 'JUMPING',
    RIDING: 'RIDING'
};

// 難易度設定
const DIFFICULTY = {
    EASY: { name: 'Easy', logs: 10, color: '#4CAF50' },
    NORMAL: { name: 'Normal', logs: 5, color: '#FFC107' },
    HARD: { name: 'Hard', logs: 3, color: '#F44336' }
};

// グローバル変数
let gameData = {
    selectedDifficulty: DIFFICULTY.NORMAL,
    highScore: 0,
    currentScore: 0
};

// タイトルシーン
class TitleScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TitleScene' });
    }

    create() {
        this.cameras.main.setBackgroundColor('#87CEEB');

        // タイトル
        this.add.text(400, 100, '桃⚪︎白式', {
            fontSize: '48px',
            fill: '#8B4513',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(400, 160, '柱投げ移動法', {
            fontSize: '48px',
            fill: '#8B4513',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // 最高記録表示
        this.add.text(400, 230, `最高記録: ${gameData.highScore}m`, {
            fontSize: '24px',
            fill: '#333',
            backgroundColor: '#fff',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5);

        // 難易度選択
        this.add.text(400, 300, '難易度を選択してください', {
            fontSize: '20px',
            fill: '#333'
        }).setOrigin(0.5);

        // Easy ボタン
        const easyBtn = this.add.text(400, 360, 'Easy (柱　10本)', {
            fontSize: '28px',
            fill: '#fff',
            backgroundColor: DIFFICULTY.EASY.color,
            padding: { x: 30, y: 15 }
        }).setOrigin(0.5).setInteractive();

        easyBtn.on('pointerdown', () => {
            gameData.selectedDifficulty = DIFFICULTY.EASY;
            this.scene.start('GameScene');
        });

        easyBtn.on('pointerover', () => easyBtn.setStyle({ backgroundColor: '#66BB6A' }));
        easyBtn.on('pointerout', () => easyBtn.setStyle({ backgroundColor: DIFFICULTY.EASY.color }));

        // Normal ボタン
        const normalBtn = this.add.text(400, 430, 'Normal (柱　5本)', {
            fontSize: '28px',
            fill: '#fff',
            backgroundColor: DIFFICULTY.NORMAL.color,
            padding: { x: 30, y: 15 }
        }).setOrigin(0.5).setInteractive();

        normalBtn.on('pointerdown', () => {
            gameData.selectedDifficulty = DIFFICULTY.NORMAL;
            this.scene.start('GameScene');
        });

        normalBtn.on('pointerover', () => normalBtn.setStyle({ backgroundColor: '#FFD54F' }));
        normalBtn.on('pointerout', () => normalBtn.setStyle({ backgroundColor: DIFFICULTY.NORMAL.color }));

        // Hard ボタン
        const hardBtn = this.add.text(400, 500, 'Hard (柱　3本)', {
            fontSize: '28px',
            fill: '#fff',
            backgroundColor: DIFFICULTY.HARD.color,
            padding: { x: 30, y: 15 }
        }).setOrigin(0.5).setInteractive();

        hardBtn.on('pointerdown', () => {
            gameData.selectedDifficulty = DIFFICULTY.HARD;
            this.scene.start('GameScene');
        });

        hardBtn.on('pointerover', () => hardBtn.setStyle({ backgroundColor: '#EF5350' }));
        hardBtn.on('pointerout', () => hardBtn.setStyle({ backgroundColor: DIFFICULTY.HARD.color }));
    }
}

// Phaserゲームシーン
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        // グラフィックスを事前生成
        this.createPlayerGraphics();
        this.createLogGraphics();
        this.createObstacleGraphics();
    }

    create() {
        // ワールドの境界を設定
        this.physics.world.setBounds(0, 0, WORLD_WIDTH, CANVAS_HEIGHT);
        
        // 背景を設定
        this.cameras.main.setBackgroundColor('#87CEEB');
        
        // 地面を描画
        this.drawGround();
        
        // プレイヤーの初期化
        this.playerState = STATE.IDLE;
        this.player = this.physics.add.sprite(100, GROUND_Y - 30, 'player');
        this.player.setCollideWorldBounds(false);
        this.player.body.setGravityY(0);
        this.player.setScale(1);
        
        // カメラ設定（プレイヤー初期化後）
        this.cameras.main.setBounds(0, 0, WORLD_WIDTH, CANVAS_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        
        // ログの初期化
        this.log = null;
        this.ridingOffset = 0;
        
        // 障害物グループ
        this.obstacles = this.physics.add.group();
        this.createObstacles();
        
        // プレイヤーと障害物の衝突判定
        this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);
        
        // スコア
        this.maxDistance = 0;
        gameData.currentScore = 0;
        
        // ログの残数
        this.logsRemaining = gameData.selectedDifficulty.logs;
        
        // 走行からジャンプまでの時間
        this.runTimer = 0;
        
        // 角度選択用
        this.isAiming = false;
        this.aimAngle = -45; // デフォルトの角度
        this.aimLine = null;
        
        // 角度選択用
        this.aimAngle = -45; // デフォルトの角度
        this.aimLine = null;
        
        // 角度調整スライダーUI
        this.createAngleSlider();
        
        // スタート地点マーカー（複数配置）
        for (let i = 0; i < 10; i++) {
            const marker = this.add.graphics();
            marker.fillStyle(0xffffff, 0.3);
            marker.fillRect(100 + i * 500, GROUND_Y - 100, 2, 100);
        }
        
        // 状態テキスト
        this.stateText = this.add.text(10, 10, 'State: IDLE', {
            fontSize: '16px',
            fill: '#000',
            backgroundColor: '#fff',
            padding: { x: 10, y: 5 }
        });
        
        // 角度表示テキスト
        this.angleText = this.add.text(10, 40, 'Angle: 45°', {
            fontSize: '16px',
            fill: '#000',
            backgroundColor: '#fff',
            padding: { x: 10, y: 5 }
        });
        this.angleText.setScrollFactor(0);

        // ログ残数表示
        this.logsText = this.add.text(10, 70, `ログ残: ${this.logsRemaining}`, {
            fontSize: '16px',
            fill: '#000',
            backgroundColor: '#fff',
            padding: { x: 10, y: 5 }
        });
        this.logsText.setScrollFactor(0);

        // 難易度表示
        this.difficultyText = this.add.text(10, 100, `難易度: ${gameData.selectedDifficulty.name}`, {
            fontSize: '16px',
            fill: '#fff',
            backgroundColor: gameData.selectedDifficulty.color,
            padding: { x: 10, y: 5 }
        });
        this.difficultyText.setScrollFactor(0);

        // 最高記録表示
        this.highScoreText = this.add.text(10, 130, `最高記録: ${gameData.highScore}m`, {
            fontSize: '16px',
            fill: '#FFD700',
            backgroundColor: '#333',
            padding: { x: 10, y: 5 }
        });
        this.highScoreText.setScrollFactor(0);
        
        // クリックイベント
        this.input.on('pointerdown', (pointer) => this.handleClick(pointer));
    }

    createPlayerGraphics() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0xFF6B6B);
        
        // 頭
        graphics.fillCircle(20, 15, 12);
        
        // 体
        graphics.fillRect(12, 25, 16, 25);
        
        // 脚
        graphics.fillRect(8, 50, 8, 10);
        graphics.fillRect(24, 50, 8, 10);
        
        graphics.generateTexture('player', 40, 60);
        graphics.destroy();
    }

    createLogGraphics() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        
        // 丸太の本体
        graphics.fillStyle(0x8B4513);
        graphics.fillRect(0, 0, 80, 20);
        
        // 木目
        graphics.lineStyle(2, 0x654321);
        for (let i = 0; i < 3; i++) {
            graphics.lineBetween(i * 30, 0, i * 30, 20);
        }
        
        // 先端マーカー
        graphics.fillStyle(0xFFD700);
        graphics.fillRect(0, 0, 5, 20);
        
        graphics.generateTexture('log', 80, 20);
        graphics.destroy();
    }

    createObstacleGraphics() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0x696969);
        graphics.fillRect(0, 0, 30, 30);
        graphics.generateTexture('obstacle', 30, 30);
        graphics.destroy();
    }

    drawGround() {
        const ground = this.add.graphics();
        
        // 凹凸のある地形を塗りつぶし
        ground.fillStyle(0x8B7355);
        ground.beginPath();
        
        // 波状の地形の上部ライン
        ground.moveTo(0, GROUND_Y);
        for (let x = 0; x < WORLD_WIDTH; x += 200) {
            const variation = Math.sin(x / 300) * 30;
            ground.lineTo(x, GROUND_Y + variation);
        }
        ground.lineTo(WORLD_WIDTH, GROUND_Y);
        
        // 画面の下まで閉じる
        ground.lineTo(WORLD_WIDTH, CANVAS_HEIGHT);
        ground.lineTo(0, CANVAS_HEIGHT);
        ground.closePath();
        ground.fillPath();
        
        // 地面のライン（凹凸を追加）
        ground.lineStyle(3, 0x654321);
        ground.beginPath();
        ground.moveTo(0, GROUND_Y);
        
        // 凹凸のある地形を描画
        for (let x = 0; x < WORLD_WIDTH; x += 200) {
            const variation = Math.sin(x / 300) * 30; // 波状の凹凸
            ground.lineTo(x, GROUND_Y + variation);
        }
        ground.lineTo(WORLD_WIDTH, GROUND_Y);
        ground.strokePath();
    }

    createObstacles() {
        // 障害物を配置
        for (let i = 1; i < 20; i++) {
            const x = i * 250;
            const groundHeight = this.getGroundHeight(x);
            const obstacle = this.obstacles.create(x, groundHeight - 15, 'obstacle');
            obstacle.setImmovable(true);
            obstacle.body.allowGravity = false;
        }
    }

    hitObstacle(player, obstacle) {
        // 障害物に当たったらスタート位置に戻す
        if (this.playerState === STATE.RUNNING || this.playerState === STATE.JUMPING || this.playerState === STATE.RIDING) {
            this.resetToStart();
        }
    }

    createAngleSlider() {
        // スライダーの背景
        const sliderBg = this.add.graphics();
        sliderBg.fillStyle(0x333333, 0.8);
        sliderBg.fillRoundedRect(500, 20, 250, 80, 10);
        sliderBg.setScrollFactor(0);
        
        // スライダーのタイトル
        const sliderTitle = this.add.text(515, 30, '射出角度調整', {
            fontSize: '14px',
            fill: '#fff'
        });
        sliderTitle.setScrollFactor(0);
        
        // スライダーバー
        const sliderBar = this.add.graphics();
        sliderBar.fillStyle(0x555555);
        sliderBar.fillRect(515, 60, 220, 10);
        sliderBar.setScrollFactor(0);
        
        // スライダーノブ
        this.sliderKnob = this.add.circle(625, 65, 12, 0xFFD700);
        this.sliderKnob.setScrollFactor(0);
        this.sliderKnob.setInteractive({ draggable: true });
        
        // ドラッグイベント
        this.input.on('drag', (pointer, gameObject, dragX, dragY) => {
            if (gameObject === this.sliderKnob) {
                // スライダーの範囲を制限
                const minX = 515;
                const maxX = 735;
                const clampedX = Math.max(minX, Math.min(maxX, dragX));
                this.sliderKnob.x = clampedX;
                
                // 角度を計算（-80度から-10度）
                const ratio = (clampedX - minX) / (maxX - minX);
                this.aimAngle = -80 + ratio * 70;
                
                this.updateAimLine();
            }
        });
    }

    // 地形の高さを計算する関数
    getGroundHeight(x) {
        const variation = Math.sin(x / 300) * 30;
        return GROUND_Y + variation;
    }

    handleClick(pointer) {
        // スライダーエリア内のクリックは無視
        if (pointer.x >= 500 && pointer.x <= 750 && pointer.y >= 20 && pointer.y <= 100) {
            return;
        }
        
        if (this.playerState === STATE.IDLE && !this.log) {
            // ログの残数チェック
            if (this.logsRemaining <= 0) {
                return; // ログがない場合は何もしない
            }
            
            // ログを射出
            const speed = 350;
            const angleRad = this.aimAngle * Math.PI / 180;
            const vx = Math.cos(angleRad) * speed;
            const vy = Math.sin(angleRad) * speed;
            
            this.log = this.physics.add.sprite(
                this.player.x + 20,
                this.player.y,
                'log'
            );
            this.log.setVelocity(vx, vy);
            this.log.body.setGravityY(500);
            
            // ログの残数を減らす
            this.logsRemaining--;
            this.logsText.setText(`柱残: ${this.logsRemaining}`);
            
            // ログと障害物の衝突判定
            this.physics.add.overlap(this.log, this.obstacles, this.logHitObstacle, null, this);
        } else if (this.playerState === STATE.IDLE && this.log && this.log.active) {
            // 2回目のクリック：走り出す
            this.playerState = STATE.RUNNING;
            this.player.setVelocity(350, 0);
            this.runTimer = 0;
        } else if (this.playerState === STATE.RUNNING) {
            // 走行中のクリック：即座にジャンプ
            this.playerState = STATE.JUMPING;
            this.player.setVelocity(400, -360);
            this.player.body.setGravityY(500);
        }
    }

    updateAimLine() {
        if (!this.aimLine) {
            this.aimLine = this.add.graphics();
        }
        this.aimLine.clear();
        this.aimLine.lineStyle(3, 0xFFFF00);
        
        const length = 100;
        const angleRad = this.aimAngle * Math.PI / 180;
        const endX = this.player.x + Math.cos(angleRad) * length;
        const endY = this.player.y + Math.sin(angleRad) * length;
        
        this.aimLine.lineBetween(this.player.x, this.player.y, endX, endY);
        this.angleText.setText(`Angle: ${Math.abs(Math.round(this.aimAngle))}°`);
    }

    logHitObstacle(log, obstacle) {
        // ログが障害物に当たったら両方破壊
        if (log && log.active) {
            log.destroy();
            this.log = null;
        }
        if (obstacle && obstacle.active) {
            obstacle.destroy();
        }
    }

    update() {
        this.stateText.setText(`State: ${this.playerState}`);
        
        // エイムライン更新（IDLE状態の時のみ表示）
        if (this.playerState === STATE.IDLE && !this.log) {
            this.updateAimLine();
        } else if (this.aimLine) {
            this.aimLine.clear();
        }
        
        // 状態別の処理
        if (this.playerState === STATE.RUNNING) {
            this.handleRunning();
        } else if (this.playerState === STATE.JUMPING) {
            this.handleJumping();
        } else if (this.playerState === STATE.RIDING) {
            this.handleRiding();
        }
        
        // 距離を更新
        this.maxDistance = Math.max(this.maxDistance, Math.floor(this.player.x / 10));
        gameData.currentScore = this.maxDistance;
        
        // 最高記録を更新
        if (gameData.currentScore > gameData.highScore) {
            gameData.highScore = gameData.currentScore;
            this.highScoreText.setText(`最高記録: ${gameData.highScore}m`);
        }
        
        document.getElementById('distance').textContent = `距離: ${this.maxDistance}m`;
        
        // ログが無くなって地面に着いたらゲームオーバー
        if (this.logsRemaining <= 0 && !this.log && this.playerState === STATE.IDLE) {
            this.gameOver();
        }
    }

    handleRunning() {
        // 助走時間をカウント
        this.runTimer += 1;
        
        // 約0.2秒後にジャンプ（60FPSで約12フレーム）
        if (this.runTimer >= 12) {
            this.playerState = STATE.JUMPING;
            this.player.setVelocity(400, -360); // 水平400（ログより速い）, 上方向-360
            this.player.body.setGravityY(500);
        }
    }

    handleJumping() {
        // 地面に着いたら失敗（ただしジャンプ開始直後は除く）
        const groundHeight = this.getGroundHeight(this.player.x);
        if (this.player.y >= groundHeight - 30 && this.player.body.velocity.y > 0) {
            this.resetToStart();
            return;
        }
        
        // ログとの衝突判定
        if (this.log && this.log.active) {
            const playerBounds = this.player.getBounds();
            const logBounds = this.log.getBounds();
            
            // プレイヤーの足元の中心座標
            const playerFeetY = playerBounds.bottom;
            const playerCenterX = playerBounds.centerX;
            
            // ログの範囲内にプレイヤーの足元があるかチェック
            if (playerCenterX >= logBounds.left && 
                playerCenterX <= logBounds.right &&
                playerFeetY >= logBounds.top - 5 && 
                playerFeetY <= logBounds.bottom + 10) {
                
                // 騎乗成功！
                this.playerState = STATE.RIDING;
                this.ridingOffset = playerCenterX - this.log.x;
                
                // 重力をオフにして速度を同期
                this.player.body.setGravityY(0);
                this.player.setVelocity(this.log.body.velocity.x, this.log.body.velocity.y);
                
                console.log('騎乗成功！ オフセット:', this.ridingOffset);
            }
        }
    }

    handleRiding() {
        // ログが存在しない、または非アクティブになった場合はスタート位置に戻す
        if (!this.log || !this.log.active) {
            this.resetToStart();
            return;
        }
        
        // ログと座標・速度を完全に同期
        this.player.x = this.log.x + this.ridingOffset;
        this.player.y = this.log.y - 30;
        this.player.setVelocity(this.log.body.velocity.x, this.log.body.velocity.y);
        
        // 異常な落下を検知（地面より100ピクセル下に落ちたら）
        const groundHeight = this.getGroundHeight(this.log.x);
        if (this.log.y > groundHeight + 100 || this.player.y > GROUND_Y + 100) {
            console.log('無限落下を検知！スタート位置に戻します');
            this.resetToStart();
            return;
        }
        
        // 地面に達したら着地（次のステージへ）
        if (this.log.y >= groundHeight - 10) {
            this.landOnGround();
        }
    }

    landOnGroundForced() {
        // 強制着地（無限落下時の救済処理）
        const landX = Math.max(100, this.player.x);
        const groundHeight = this.getGroundHeight(landX);
        this.playerState = STATE.IDLE;
        this.player.setPosition(landX, groundHeight - 30);
        this.player.setVelocity(0, 0);
        this.player.body.setGravityY(0);
        this.ridingOffset = 0;
        this.runTimer = 0;
        
        if (this.log && this.log.active) {
            this.log.destroy();
            this.log = null;
        }
    }

    landOnGround() {
        // 現在位置で着地してIDLE状態に戻る
        const landX = this.player.x;
        const groundHeight = this.getGroundHeight(landX);
        this.playerState = STATE.IDLE;
        this.player.setPosition(landX, groundHeight - 30);
        this.player.setVelocity(0, 0);
        this.player.body.setGravityY(0);
        this.ridingOffset = 0;
        this.runTimer = 0;
        
        if (this.log && this.log.active) {
            this.log.destroy();
            this.log = null;
        }
    }

    resetToStart() {
        // スタート地点に戻る（失敗時）
        this.playerState = STATE.IDLE;
        this.player.setPosition(100, GROUND_Y - 30);
        this.player.setVelocity(0, 0);
        this.player.body.setGravityY(0);
        this.ridingOffset = 0;
        this.runTimer = 0;
        this.maxDistance = 0;
        gameData.currentScore = 0;
        
        if (this.log && this.log.active) {
            this.log.destroy();
            this.log = null;
        }
    }

    gameOver() {
        // 最高記録を更新
        if (gameData.currentScore > gameData.highScore) {
            gameData.highScore = gameData.currentScore;
        }

        // ゲームオーバー表示
        const gameOverBg = this.add.graphics();
        gameOverBg.fillStyle(0x000000, 0.7);
        gameOverBg.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        gameOverBg.setScrollFactor(0);

        this.add.text(400, 200, 'ゲームオーバー', {
            fontSize: '48px',
            fill: '#fff',
            fontStyle: 'bold'
        }).setOrigin(0.5).setScrollFactor(0);

        this.add.text(400, 280, `到達距離: ${gameData.currentScore}m`, {
            fontSize: '32px',
            fill: '#fff'
        }).setOrigin(0.5).setScrollFactor(0);

        this.add.text(400, 330, `最高記録: ${gameData.highScore}m`, {
            fontSize: '24px',
            fill: '#FFD700'
        }).setOrigin(0.5).setScrollFactor(0);

        // タイトルに戻るボタン
        const returnBtn = this.add.text(400, 420, 'タイトルに戻る', {
            fontSize: '28px',
            fill: '#fff',
            backgroundColor: '#4CAF50',
            padding: { x: 30, y: 15 }
        }).setOrigin(0.5).setInteractive().setScrollFactor(0);

        returnBtn.on('pointerdown', () => {
            this.scene.start('TitleScene');
        });

        returnBtn.on('pointerover', () => returnBtn.setStyle({ backgroundColor: '#66BB6A' }));
        returnBtn.on('pointerout', () => returnBtn.setStyle({ backgroundColor: '#4CAF50' }));
    }
}

// Phaser設定
const config = {
    type: Phaser.AUTO,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    parent: 'game',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [TitleScene, GameScene]
};

// ゲームを開始
window.addEventListener('load', () => {
    new Phaser.Game(config);
});
