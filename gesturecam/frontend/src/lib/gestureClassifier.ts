/**
 * Gesture Classifier — Pure math, no ML imports.
 * Converts MediaPipe hand landmarks to gesture classifications.
 */
import type { GestureType, LandmarkPoint } from "../types/gesture";

// MediaPipe hand landmark indices
const WRIST = 0;
const THUMB_MCP = 2, THUMB_IP = 3, THUMB_TIP = 4;
const INDEX_MCP = 5, INDEX_PIP = 6, INDEX_TIP = 8;
const MIDDLE_MCP = 9, MIDDLE_PIP = 10, MIDDLE_TIP = 12;
const RING_MCP = 13, RING_PIP = 14, RING_TIP = 16;
const PINKY_MCP = 17, PINKY_PIP = 18, PINKY_TIP = 20;

/** Check if a finger is curled (distance-based, robust to hand rotation) */
function isFingerCurled(hand: LandmarkPoint[], tipIdx: number, pipIdx: number, mcpIdx: number): boolean {
  const tip = hand[tipIdx]!;
  const pip = hand[pipIdx]!;
  const mcp = hand[mcpIdx]!;
  return distance2D(tip, mcp) < distance2D(pip, mcp);
}

/** Check if a finger is extended */
function isFingerExtended(hand: LandmarkPoint[], tipIdx: number, mcpIdx: number): boolean {
  const tip = hand[tipIdx]!;
  const mcp = hand[mcpIdx]!;
  return distance2D(tip, mcp) > handSize(hand) * 0.7;
}

/** Distance between two landmarks */
function distance(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

/** 2D distance (ignoring z) */
function distance2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/** Hand size approximation (wrist to middle finger MCP) */
function handSize(hand: LandmarkPoint[]): number {
  return distance2D(hand[WRIST]!, hand[MIDDLE_MCP]!);
}

/** THUMBS_UP: thumb tip above other thumb joints, other fingers curled */
export function classifyThumbsUp(hand: LandmarkPoint[]): boolean {
  // Robust check: thumb tip is the highest point and away from palm
  const thumbUp = hand[THUMB_TIP]!.y < hand[THUMB_IP]!.y && hand[THUMB_TIP]!.y < hand[THUMB_MCP]!.y;
  const indexCurled = isFingerCurled(hand, INDEX_TIP, INDEX_PIP, INDEX_MCP);
  const middleCurled = isFingerCurled(hand, MIDDLE_TIP, MIDDLE_PIP, MIDDLE_MCP);
  const ringCurled = isFingerCurled(hand, RING_TIP, RING_PIP, RING_MCP);
  const pinkyCurled = isFingerCurled(hand, PINKY_TIP, PINKY_PIP, PINKY_MCP);
  
  return thumbUp && indexCurled && middleCurled && ringCurled && pinkyCurled;
}

/** OPEN_PALM: all 5 fingers extended */
export function classifyOpenPalm(hand: LandmarkPoint[]): boolean {
  const indexExt = isFingerExtended(hand, INDEX_TIP, INDEX_MCP);
  const middleExt = isFingerExtended(hand, MIDDLE_TIP, MIDDLE_MCP);
  const ringExt = isFingerExtended(hand, RING_TIP, RING_MCP);
  const pinkyExt = isFingerExtended(hand, PINKY_TIP, PINKY_MCP);
  
  // Thumb extension (check distance from index MCP)
  const thumbExt = distance2D(hand[THUMB_TIP]!, hand[INDEX_MCP]!) > handSize(hand) * 0.6;
  
  return indexExt && middleExt && ringExt && pinkyExt && thumbExt;
}

/** FIST: all fingers curled, thumb tucked */
export function classifyFist(hand: LandmarkPoint[]): boolean {
  const indexCurled = isFingerCurled(hand, INDEX_TIP, INDEX_PIP, INDEX_MCP);
  const middleCurled = isFingerCurled(hand, MIDDLE_TIP, MIDDLE_PIP, MIDDLE_MCP);
  const ringCurled = isFingerCurled(hand, RING_TIP, RING_PIP, RING_MCP);
  const pinkyCurled = isFingerCurled(hand, PINKY_TIP, PINKY_PIP, PINKY_MCP);
  
  const thumbTucked = distance2D(hand[THUMB_TIP]!, hand[INDEX_MCP]!) < handSize(hand) * 0.4;
  
  return indexCurled && middleCurled && ringCurled && pinkyCurled && thumbTucked;
}

/** PEACE: index + middle extended, ring + pinky curled */
export function classifyPeace(hand: LandmarkPoint[]): boolean {
  const indexExt = isFingerExtended(hand, INDEX_TIP, INDEX_MCP);
  const middleExt = isFingerExtended(hand, MIDDLE_TIP, MIDDLE_MCP);
  const ringCurled = isFingerCurled(hand, RING_TIP, RING_PIP, RING_MCP);
  const pinkyCurled = isFingerCurled(hand, PINKY_TIP, PINKY_PIP, PINKY_MCP);
  
  return indexExt && middleExt && ringCurled && pinkyCurled;
}

/** FINGER_GUN: index extended, thumb up, others curled */
export function classifyFingerGun(hand: LandmarkPoint[]): boolean {
  const indexExt = isFingerExtended(hand, INDEX_TIP, INDEX_MCP);
  const thumbUp = hand[THUMB_TIP]!.y < hand[THUMB_MCP]!.y;
  const middleCurled = isFingerCurled(hand, MIDDLE_TIP, MIDDLE_PIP, MIDDLE_MCP);
  const ringCurled = isFingerCurled(hand, RING_TIP, RING_PIP, RING_MCP);
  const pinkyCurled = isFingerCurled(hand, PINKY_TIP, PINKY_PIP, PINKY_MCP);
  
  return indexExt && thumbUp && middleCurled && ringCurled && pinkyCurled;
}

/** PINCH: distance between thumb tip and index tip normalized to hand size */
export function getPinchDistance(hand: LandmarkPoint[]): number {
  const dist = distance(hand[THUMB_TIP]!, hand[INDEX_TIP]!);
  const size = handSize(hand);
  return size > 0 ? Math.min(1, dist / (size * 0.8)) : 1;
}

/** WAVE: track wrist x-velocity, alternating ≥2 cycles in 1s */
export function classifyWave(history: LandmarkPoint[][]): boolean {
  if (history.length < 10) return false;
  const recent = history.slice(-10);
  let dirChanges = 0;
  let lastDir = 0;
  for (let i = 1; i < recent.length; i++) {
    const dx = recent[i]![WRIST]!.x - recent[i - 1]![WRIST]!.x;
    const dir = dx > 0.005 ? 1 : dx < -0.005 ? -1 : 0;
    if (dir !== 0 && dir !== lastDir) {
      dirChanges++;
      lastDir = dir;
    }
  }
  return dirChanges >= 4; // 2 full cycles = 4 direction changes
}

/** SWIPE: open palm moving consistently in one direction */
export function classifySwipe(
  hand: LandmarkPoint[],
  history: LandmarkPoint[][]
): "LEFT" | "RIGHT" | null {
  if (history.length < 5 || !classifyOpenPalm(hand)) return null;
  const recent = history.slice(-5);
  let totalDx = 0;
  for (let i = 1; i < recent.length; i++) {
    totalDx += recent[i]![WRIST]!.x - recent[i - 1]![WRIST]!.x;
  }
  const avgVelocity = totalDx / (recent.length - 1);
  if (avgVelocity > 0.03) return "RIGHT";
  if (avgVelocity < -0.03) return "LEFT";
  return null;
}

/** Full classifier: returns dominant gesture from landmarks + history */
export function classifyGesture(
  landmarks: LandmarkPoint[][],
  history: LandmarkPoint[][][]
): GestureType {
  if (landmarks.length === 0 || !landmarks[0] || landmarks[0].length < 21) {
    return "NONE";
  }

  const hand = landmarks[0];
  const handHistory = history.map((h) => h[0]).filter(Boolean) as LandmarkPoint[][];

  // Priority order: specific gestures first
  if (classifyThumbsUp(hand)) return "THUMBS_UP";
  if (classifyPeace(hand)) return "PEACE";
  if (classifyFingerGun(hand)) return "FINGER_GUN";
  if (classifyFist(hand)) return "FIST";

  // Pinch check
  const pinchDist = getPinchDistance(hand);
  if (pinchDist < 0.15) return "PINCH";

  // Wave (requires history)
  if (classifyWave(handHistory)) return "WAVE";

  // Swipe (requires history + open palm)
  const swipeDir = classifySwipe(hand, handHistory);
  if (swipeDir === "LEFT") return "SWIPE_LEFT";
  if (swipeDir === "RIGHT") return "SWIPE_RIGHT";

  if (classifyOpenPalm(hand)) return "OPEN_PALM";

  return "NONE";
}
