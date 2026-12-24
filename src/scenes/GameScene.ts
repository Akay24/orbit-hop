import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';

interface PlanetRing {
  id: number;
  x: number;
  y: number;
  radius: number;
  coreRadius: number;
  rotSpeed: number;
  collapsing: boolean;
  collapseLeft: number;
}

export class GameScene extends Phaser.Scene {
  private gameState: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private pauseBtn!: Phaser.GameObjects.Text;

  private rings: PlanetRing[] = [];
  private nextId = 1;
  private currentRing!: PlanetRing;
  private targetRing!: PlanetRing;
  private angle = 0;
  private flying = false;
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private score = 0;
  private camY = 0;
  private stars: Array<{ x: number; y: number; r: number; a: number }> = [];

  constructor() { super(SCENES.GAME); }

  public create(): void {
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.gameState === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.gameState = 'PLAYING';
    this.rings = [];
    this.score = 0;
    this.flying = false;
    this.angle = -Math.PI / 2;
    this.nextId = 1;

    const { width, height } = this.scale;
    this.stars = Array.from({ length: 60 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 1.8,
      a: 0.2 + Math.random() * 0.55,
    }));

    this.gfx = this.add.graphics().setDepth(5);
    const first = this.spawnRing(width / 2, height * 0.68, 0);
    const second = this.spawnNextRing(first);
    this.currentRing = first;
    this.targetRing = second;
    this.camY = 0;
    this.px = first.x + Math.cos(this.angle) * first.radius;
    this.py = first.y + Math.sin(this.angle) * first.radius;

    const res = getTextResolution();
    this.scoreText = this.add.text(width / 2, 34, '0', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '38px', fontStyle: 'bold', color: PALETTE.textPrimary,
    }).setOrigin(0.5, 0).setResolution(res).setDepth(30);

    this.bestText = this.add.text(width / 2, 78, `BEST ${formatScore(saveManager.getBestScore())}`, {
      fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '12px', fontStyle: 'bold', color: PALETTE.accentCss,
    }).setOrigin(0.5, 0).setResolution(res).setDepth(30);

    this.pauseBtn = this.add.text(width - 24, 34, '❚❚', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '18px', fontStyle: 'bold',
      color: '#cbd5e1', backgroundColor: '#161d40', padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setResolution(res).setDepth(35).setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      this.togglePause();
    });

    const onTap = () => this.leap();
    this.input.on('pointerdown', onTap);

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.leap();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        this.togglePause();
      } else if (e.code === 'KeyM') {
        audioManager.toggleMute();
      }
    };
    window.addEventListener('keydown', onKey, { passive: false });

    this.events.once('shutdown', () => {
      this.input.off('pointerdown', onTap);
      window.removeEventListener('keydown', onKey);
    });

    audioManager.unlock();
    platformAdapter.reportGameStart();
    this.publish();
  }

  private spawnRing(x: number, y: number, diff: number): PlanetRing {
    const baseR = Math.max(40, 62 - diff * 1.1);
    const speed = (1.7 + Math.min(2.2, diff * 0.08)) * (Math.random() < 0.5 ? 1 : -1);
    const ring: PlanetRing = {
      id: this.nextId++,
      x, y,
      radius: baseR,
      coreRadius: baseR * 0.42,
      rotSpeed: speed,
      collapsing: false,
      collapseLeft: GAME_CONSTANTS.RING_COLLAPSE_SEC,
    };
    this.rings.push(ring);
    return ring;
  }

  private spawnNextRing(from: PlanetRing): PlanetRing {
    const { width } = this.scale;
    const spread = Math.min(180, width * 0.3);
    const dir = from.x > width / 2 ? -1 : 1;
    const nx = Phaser.Math.Clamp(width / 2 + dir * (40 + Math.random() * spread * 0.7), 90, width - 90);
    const ny = from.y - (175 + Math.random() * 65);
    return this.spawnRing(nx, ny, this.score);
  }

  private leap(): void {
    if (this.gameState !== 'PLAYING' || this.flying) return;
    audioManager.unlock();
    this.flying = true;
    this.currentRing.collapsing = true;
    // Launch directly outward from planet center along current orbital ray
    const dx = Math.cos(this.angle);
    const dy = Math.sin(this.angle);
    this.vx = dx * GAME_CONSTANTS.LAUNCH_SPEED;
    this.vy = dy * GAME_CONSTANTS.LAUNCH_SPEED;
    audioManager.playFlip(dx > 0);
    this.publish();
  }

  private togglePause(): void {
    if (this.gameState !== 'PLAYING') return;
    this.gameState = 'PAUSED';
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE);
  }

  public resumeFromPause(): void {
    if (this.gameState !== 'PAUSED') return;
    this.gameState = 'PLAYING';
    this.scene.resume();
  }

  private gameOver(): void {
    if (this.gameState === 'GAME_OVER') return;
    this.gameState = 'GAME_OVER';
    audioManager.playCrash();
    this.cameras.main.shake(180, 0.012);
    const isNewBest = saveManager.recordRun(this.score, this.score, 0);
    platformAdapter.reportScore(this.score);
    this.time.delayedCall(260, () => {
      this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore: saveManager.getBestScore(), isNewBest });
    });
    this.publish();
  }

  private publish(): void {
    (window as unknown as Record<string, unknown>).__ORBIT_HOP__ = {
      state: this.gameState, score: this.score, bestScore: Math.max(saveManager.getBestScore(), this.score),
      flying: this.flying, rings: this.rings.length,
    };
  }

  public update(_t: number, delta: number): void {
    if (this.gameState !== 'PLAYING') return;
    const dt = Math.min(0.05, delta / 1000);
    const { width, height } = this.scale;

    // Smooth camera follow so current/target planet stay comfortably framed
    const desiredCamY = this.currentRing.y - height * 0.64;
    this.camY += (desiredCamY - this.camY) * Math.min(1, dt * 6);

    // Tick collapsing rings
    for (const r of this.rings) {
      if (r.collapsing) {
        r.collapseLeft -= dt;
        if (r.id === this.currentRing.id && !this.flying && r.collapseLeft <= 0) {
          this.gameOver();
          return;
        }
      }
    }
    this.rings = this.rings.filter((r) => r.collapseLeft > 0);

    if (!this.flying) {
      this.angle += this.currentRing.rotSpeed * dt;
      this.px = this.currentRing.x + Math.cos(this.angle) * this.currentRing.radius;
      this.py = this.currentRing.y + Math.sin(this.angle) * this.currentRing.radius;
    } else {
      this.px += this.vx * dt;
      this.py += this.vy * dt;

      // Capture on target ring
      const dist = Math.hypot(this.px - this.targetRing.x, this.py - this.targetRing.y);
      if (dist <= this.targetRing.radius + 22) {
        this.flying = false;
        this.score += 1;
        audioManager.playBlock();
        this.currentRing = this.targetRing;
        this.angle = Math.atan2(this.py - this.currentRing.y, this.px - this.currentRing.x);
        this.targetRing = this.spawnNextRing(this.currentRing);
        this.scoreText.setText(formatScore(this.score));
        this.bestText.setText(`BEST ${formatScore(Math.max(saveManager.getBestScore(), this.score))}`);
      } else {
        const screenY = this.py - this.camY;
        if (this.px < -120 || this.px > width + 120 || screenY < -140 || screenY > height + 140) {
          this.gameOver();
          return;
        }
      }
    }

    this.render();
    this.publish();
  }

  private render(): void {
    const g = this.gfx;
    const { width, height } = this.scale;
    g.clear();
    g.fillStyle(PALETTE.bgDeep, 1);
    g.fillRect(0, 0, width, height);

    // Subtle parallax stars
    for (const s of this.stars) {
      const sy = ((s.y - this.camY * 0.2) % height + height) % height;
      g.fillStyle(0xffffff, s.a);
      g.fillCircle(s.x, sy, s.r);
    }

    // Subtle dotted sightline from current ring to target ring
    if (!this.flying) {
      g.lineStyle(1.5, PALETTE.accentLight, 0.22);
      g.lineBetween(this.currentRing.x, this.currentRing.y - this.camY, this.targetRing.x, this.targetRing.y - this.camY);
    }

    // Draw planet rings
    for (const r of this.rings) {
      const sy = r.y - this.camY;
      const danger = r.collapsing ? 1 - r.collapseLeft / GAME_CONSTANTS.RING_COLLAPSE_SEC : 0;
      const ringColor = danger > 0.45 ? PALETTE.danger : PALETTE.accent;
      g.fillStyle(PALETTE.planetCore, 1);
      g.fillCircle(r.x, sy, r.coreRadius);
      g.lineStyle(r.id === this.targetRing.id ? 4 : 3, ringColor, r.collapsing ? 0.5 + Math.sin(danger * 18) * 0.4 : 0.9);
      g.strokeCircle(r.x, sy, r.radius);
      if (r.collapsing) {
        const frac = Math.max(0, r.collapseLeft / GAME_CONSTANTS.RING_COLLAPSE_SEC);
        g.lineStyle(5, PALETTE.danger, 0.95);
        g.beginPath();
        g.arc(r.x, sy, r.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.strokePath();
      }
    }

    // Player capsule + radial aim indicator
    const psy = this.py - this.camY;
    if (!this.flying) {
      const ax = this.px + Math.cos(this.angle) * 26;
      const ay = psy + Math.sin(this.angle) * 26;
      g.lineStyle(2.5, PALETTE.accentLight, 0.85);
      g.lineBetween(this.px, psy, ax, ay);
    }
    g.fillStyle(PALETTE.accent, 0.3);
    g.fillCircle(this.px, psy, 16);
    g.fillStyle(0xf8fafc, 1);
    g.fillCircle(this.px, psy, 8);
  }
}
