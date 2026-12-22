export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export const PALETTE = {
  bgDeep: 0x090b1a,
  panel: 0x111633,
  accent: 0x22d3ee,
  accentLight: 0xa5f3fc,
  danger: 0xf43f5e,
  planetCore: 0x1e294f,
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  accentCss: '#22d3ee',
} as const;

export const GAME_CONSTANTS = {
  GAME_ID: 'GAME-003',
  TITLE: 'ORBIT HOP',
  STORAGE_KEY: 'orbit_hop_v1',
  RING_COLLAPSE_SEC: 3.0,
  LAUNCH_SPEED: 640,
  FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
  MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace",
} as const;

export const SCENES = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  MENU: 'MenuScene',
  GAME: 'GameScene',
  PAUSE: 'PauseScene',
  GAME_OVER: 'GameOverScene',
} as const;
