import { addAmbientBackdrop, burstFX, showInstructionsModal } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, PALETTE, SCENES } from '../config/constants';
import { saveManager } from '../storage/SaveManager';
import { createButton } from '../ui/Theme';
import { formatScore, getTextResolution } from '../utils/helpers';

export class MenuScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Graphics;
  private phase = 0;

  constructor() { super(SCENES.MENU); }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 22);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => burstFX(this, p.x, p.y, PALETTE.accent, 10));
    const { width, height } = this.scale;
    const res = getTextResolution();
    this.bg = this.add.graphics();

    this.add.text(width / 2, Math.max(48, height * 0.12), `BEST  ${formatScore(saveManager.getBestScore())}`, {
      fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '13px', fontStyle: 'bold',
      color: PALETTE.accentCss, backgroundColor: '#161d40', padding: { x: 14, y: 6 },
    }).setOrigin(0.5).setResolution(res);

    const t = this.add.text(width / 2, height * 0.3, 'ORBIT\nHOP', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 52 : 68}px`,
      fontStyle: 'bold', color: PALETTE.textPrimary, align: 'center', lineSpacing: -6,
    }).setOrigin(0.5).setResolution(res);
    t.setShadow(0, 6, '#02040d', 14, false, true);

    this.add.text(width / 2, height * 0.45, 'Tap to leap between spinning rings before they collapse.', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 13 : 15}px`,
      color: PALETTE.textSecondary, align: 'center', wordWrap: { width: Math.min(340, width - 36) },
    }).setOrigin(0.5).setResolution(res);

    const bw = Math.min(240, width - 64);
    createButton(this, width / 2, height * 0.58, {
      w: bw, h: 54, label: 'PLAY', primary: true,
      onClick: () => { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); },
    });
    createButton(this, width / 2, height * 0.68, {
      w: Math.min(180, bw), h: 40, label: audioManager.isMuted() ? 'SOUND: OFF' : 'SOUND: ON', primary: false,
      onClick: () => { audioManager.unlock(); audioManager.toggleMute(); this.scene.restart(); },
    });
    createButton(this, width / 2, Math.min(height - 64, height * 0.77), {
      w: Math.min(180, bw),
      h: 40,
      label: 'HOW TO PLAY',
      primary: false,
      onClick: () => {
        audioManager.unlock();
        audioManager.playClick();
        showInstructionsModal(this, {"title":"ORBIT HOP","goal":"Launch outward from each spinning planet ring to land on the next ring before your current ring collapses.","desktop":"Click / Space / W / Up to leap · Esc/P to pause · M to mute","mobile":"Tap anywhere to leap · Top-right ❚❚ to pause","tip":"Use the subtle aim line extending from your orb to time the jump."});
      },
    });


    this.add.text(width / 2, height - 26, 'Tap / Click / Space to Leap', {
      fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '12px', color: PALETTE.textMuted,
    }).setOrigin(0.5).setResolution(res);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME);
      }
    };
    window.addEventListener('keydown', onKey);
    const onResize = () => this.scene.restart();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKey);
      this.scale.off('resize', onResize);
    });

    (window as unknown as Record<string, unknown>).__ORBIT_HOP__ = { state: 'MENU', bestScore: saveManager.getBestScore() };
  }

  public update(_t: number, delta: number): void {
    this.phase += delta * 0.0018;
    const g = this.bg;
    const { width, height } = this.scale;
    g.clear();
    
    // Decorative twin orbits
    const cx = width / 2;
    const cy = height * 0.34;
    g.lineStyle(3, PALETTE.accent, 0.22);
    g.strokeCircle(cx, cy, Math.min(width, height) * 0.34);
    g.lineStyle(2, PALETTE.accentLight, 0.14);
    g.strokeCircle(cx, cy, Math.min(width, height) * 0.44);
    const r = Math.min(width, height) * 0.34;
    g.fillStyle(PALETTE.accent, 0.9);
    g.fillCircle(cx + Math.cos(this.phase) * r, cy + Math.sin(this.phase) * r, 7);
    g.fillStyle(PALETTE.accentLight, 0.7);
    g.fillCircle(cx + Math.cos(-this.phase * 0.7) * (r * 1.29), cy + Math.sin(-this.phase * 0.7) * (r * 1.29), 5);
  }
}
