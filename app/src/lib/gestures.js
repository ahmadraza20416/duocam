export const classifyGesture = (landmarks) => {
  if (!landmarks || landmarks.length === 0) return 'NONE';

  const hand = landmarks[0];
  
  // Thumb points: 1-4
  // Index points: 5-8
  // Middle points: 9-12
  // Ring points: 13-16
  // Pinky points: 17-20

  const isExtended = (base, mid, tip) => tip.y < mid.y && mid.y < base.y;
  const isFolded = (base, mid, tip) => tip.y > mid.y;

  const indexExtended = isExtended(hand[5], hand[6], hand[8]);
  const middleExtended = isExtended(hand[9], hand[10], hand[12]);
  const ringExtended = isExtended(hand[13], hand[14], hand[16]);
  const pinkyExtended = isExtended(hand[17], hand[18], hand[20]);
  
  // Thumbs up check (simplified)
  const thumbUp = hand[4].y < hand[3].y && hand[4].y < hand[2].y && hand[4].y < hand[5].y;
  const othersFolded = !indexExtended && !middleExtended && !ringExtended && !pinkyExtended;

  if (thumbUp && othersFolded) return 'THUMBS_UP';
  
  // Peace sign
  if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) return 'PEACE';

  // Open palm
  if (indexExtended && middleExtended && ringExtended && pinkyExtended) return 'OPEN_PALM';

  // Fist
  if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended && !thumbUp) return 'FIST';
  
  // OK Sign (Pointer and Thumb touching)
  const dist = Math.sqrt(Math.pow(hand[4].x - hand[8].x, 2) + Math.pow(hand[4].y - hand[8].y, 2));
  if (dist < 0.05 && middleExtended && ringExtended && pinkyExtended) return 'OK';

  return 'NONE';
};
