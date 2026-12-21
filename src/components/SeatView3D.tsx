"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import { useRef } from "react";
import type { Mesh, Group } from "three";

function Field() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -70]}><circleGeometry args={[110, 64, Math.PI * 0.75, Math.PI * 1.5]} /><meshStandardMaterial color="#166534" /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, -45]}><circleGeometry args={[30, 48]} /><meshStandardMaterial color="#a16207" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.04, -43]}><planeGeometry args={[19, 19]} /><meshStandardMaterial color="#15803d" /></mesh>
      {[[0, -30], [13.5, -43], [0, -56], [-13.5, -43]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]}><boxGeometry args={[1, 0.3, 1]} /><meshStandardMaterial color="white" /></mesh>
      ))}
      {/* Gradas alrededor */}
      {[38, 62, 86].map((r, i) => (
        <mesh key={r} position={[0, 3 + i * 8, -30]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[r, r + 14, 64, 1, -Math.PI * 0.3, Math.PI * 1.6]} />
          <meshStandardMaterial color={["#3b82f6", "#10b981", "#ef4444"][i]} side={2} />
        </mesh>
      ))}
      {/* Torres de luz */}
      {[[-70, -90], [70, -90], [-90, 0], [90, 0]].map(([x, z], i) => (
        <mesh key={i} position={[x, 25, z]}><boxGeometry args={[1.5, 50, 1.5]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      ))}
    </group>
  );
}

function Game() {
  const ball = useRef<Mesh>(null);
  const runner = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() % 4;
    if (ball.current) {
      // lanzamiento → batazo hacia el jardín
      if (t < 1) ball.current.position.set(0, 2, -48 + t * 18);
      else { const k = t - 1; ball.current.position.set(k * 12, 2 + k * 14 - k * k * 4.5, -30 - k * 30); }
    }
    if (runner.current) {
      const k = Math.min(1, Math.max(0, (t - 1) / 3));
      runner.current.position.set(k * 13.5, 1, -30 - k * 13);
    }
  });
  const player = (p: [number, number, number], c: string) => (
    <mesh position={p}><capsuleGeometry args={[0.6, 1.6]} /><meshStandardMaterial color={c} /></mesh>
  );
  return (
    <group>
      <mesh ref={ball}><sphereGeometry args={[0.5]} /><meshStandardMaterial color="white" emissive="white" emissiveIntensity={0.4} /></mesh>
      <group ref={runner}>{player([0, 0, 0], "#dc2626")}</group>
      {player([0, 1.4, -48], "#1d4ed8")}
      {[[13.5, -43], [0, -56], [-13.5, -43], [-6, -52], [-45, -95], [0, -110], [45, -95], [0, -27]].map(([x, z], i) =>
        <group key={i}>{player([x, 1.4, z], "#1d4ed8")}</group>)}
    </group>
  );
}

export default function SeatView3D({ pos, mode }: { pos: { x: number; y: number; z: number }; mode: "vacio" | "juego" }) {
  // objetivo a 0.1 m frente al ojo, mirando al infield → al arrastrar "giras la cabeza" sin moverte del asiento
  const eye: [number, number, number] = [pos.x, pos.y + 1.2, pos.z];
  const dx = 0 - eye[0], dy = 0 - eye[1], dz = -45 - eye[2], len = Math.hypot(dx, dy, dz);
  const target: [number, number, number] = [eye[0] + dx / len * 0.1, eye[1] + dy / len * 0.1, eye[2] + dz / len * 0.1];
  return (
    <Canvas key={eye.join()} camera={{ position: eye, fov: 60 }} className="rounded-xl">
      <Sky sunPosition={[50, 20, -100]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[50, 80, 30]} intensity={1.2} />
      <Field />
      {mode === "juego" && <Game />}
      <OrbitControls target={target} enablePan={false} enableZoom={false} rotateSpeed={-0.35} />
    </Canvas>
  );
}
