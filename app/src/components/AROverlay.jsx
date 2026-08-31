import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

const FacePoints = ({ landmarks }) => {
  const pointsRef = useRef();
  
  // Convert MediaPipe landmarks to Three.js positions
  const positions = useMemo(() => {
    const pos = new Float32Array(478 * 3); // FaceMesh has 478 points
    return pos;
  }, []);

  useFrame(() => {
    if (!landmarks || landmarks.length === 0 || !pointsRef.current) return;
    
    const face = landmarks[0];
    const attribute = pointsRef.current.geometry.attributes.position;
    
    face.forEach((lm, i) => {
      // Map normalized coordinates (0-1) to Three.js space
      // Since video is scaled to cover, we need to match that aspect
      // For now, center around 0,0
      attribute.setXYZ(
        i,
        (lm.x - 0.5) * 10,  // Scale up for visibility
        -(lm.y - 0.5) * 10, // Invert Y
        -lm.z * 10          // Depth
      );
    });
    attribute.needsUpdate = true;
  });

  return (
    <Points ref={pointsRef} positions={positions}>
      <PointMaterial
        transparent
        color="#00ffff"
        size={0.05}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </Points>
  );
};

export const AROverlay = ({ landmarks }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} />
        <ambientLight intensity={0.5} />
        <FacePoints landmarks={landmarks} />
      </Canvas>
    </div>
  );
};
