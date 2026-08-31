/**
 * AR overlay types for GestureCAM.
 */

export interface TrailPoint {
  x: number;
  y: number;
  age: number;
  color: string;
  size: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface RippleState {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  color: string;
}

export interface OverlayConfig {
  showTrail: boolean;
  showCountdown: boolean;
  showZoomHUD: boolean;
  showRipples: boolean;
  showRecording: boolean;
  showParticles: boolean;
  showFPS: boolean;
}
