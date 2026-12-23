import React, {useEffect, useState} from 'react';
import type {MovementKey} from '../types';

interface BiomechanicalSvgProps {
  movementKey: MovementKey;
  isPlaying: boolean;
  speed: 0.5 | 1;
  onPhaseChange?: (phaseLabel: string, progress: number) => void;
}

interface Pt {
  x: number;
  y: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return {x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t)};
}

/**
 * Smooth eccentric -> pause -> concentric cycle returning t in [0, 1].
 * 0 = start/extended, 1 = bottom/peak tension.
 */
function getTempoValue(raw: number, isIsometric: boolean): {t: number; phase: string} {
  if (isIsometric) {
    return {t: 0.5 + 0.5 * Math.sin(raw * Math.PI * 2), phase: 'ثبات وتنفس منتظم مع شد الجذع'};
  }
  const c = ((raw % 1) + 1) % 1;
  if (c < 0.45) {
    const p = c / 0.45;
    const eased = 0.5 - 0.5 * Math.cos(p * Math.PI);
    return {t: eased, phase: 'نزول / إطالة متحكمة'};
  }
  if (c < 0.58) {
    return {t: 1, phase: 'ثبات قصير عند أقصى مدى'};
  }
  const p = (c - 0.58) / 0.42;
  const eased = 0.5 - 0.5 * Math.cos(p * Math.PI);
  return {t: 1 - eased, phase: 'دفع / سحب قوي (انقباض)'};
}

const BONE_COLOR = '#cbd5e1';
const BONE_DIM = '#64748b';
const JOINT_COLOR = '#0f172a';
const EMERALD = '#34d399';
const EMERALD_SOFT = 'rgba(16, 185, 129, 0.35)';

function Limb({a, b, width = 8, color = BONE_COLOR}: {a: Pt; b: Pt; width?: number; color?: string}) {
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

function MuscleGlow({a, b, width = 18}: {a: Pt; b: Pt; width?: number}) {
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={EMERALD}
      strokeOpacity="0.48"
      strokeWidth={width}
      strokeLinecap="round"
      filter="url(#muscleGlowFilter)"
    />
  );
}

function Joint({p, r = 5, accent = false}: {p: Pt; r?: number; accent?: boolean}) {
  return (
    <circle
      cx={p.x}
      cy={p.y}
      r={r}
      fill={accent ? EMERALD : JOINT_COLOR}
      stroke={accent ? '#d1fae5' : '#94a3b8'}
      strokeWidth="2"
    />
  );
}

export const BiomechanicalSvg: React.FC<BiomechanicalSvgProps> = ({
  movementKey,
  isPlaying,
  speed,
  onPhaseChange,
}) => {
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const baseCycleDurationMs = movementKey === 'plank' ? 2800 : 3200;

    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      setCycle((prev) => (prev + (dt * speed) / baseCycleDurationMs) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, movementKey]);

  const {t, phase} = getTempoValue(cycle, movementKey === 'plank');

  useEffect(() => {
    if (onPhaseChange) {
      onPhaseChange(phase, t);
    }
  }, [phase, t, onPhaseChange]);

  const renderFigure = () => {
    switch (movementKey) {
      case 'bench_press': {
        // Horizontal figure lying on bench pressing barbell up and down
        const benchY = 176;
        const head = {x: 112, y: 152};
        const shoulder = {x: 138, y: 158};
        const hip = {x: 204, y: 162};
        const knee = {x: 252, y: 158};
        const ankle = {x: 266, y: 210};
        const hand = lerpPt({x: 144, y: 74}, {x: 152, y: 136}, t);
        const elbow = lerpPt({x: 140, y: 116}, {x: 154, y: 170}, t);
        return (
          <g>
            {/* Bench */}
            <rect x="94" y={benchY - 8} width="142" height="10" rx="5" fill="#1e293b" stroke="#334155" />
            <line x1="120" y1={benchY + 2} x2="120" y2="215" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
            <line x1="214" y1={benchY + 2} x2="214" y2="215" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
            {/* Rack upright */}
            <line x1="100" y1="78" x2="100" y2="215" stroke="#334155" strokeWidth="4" strokeDasharray="0" />
            {/* Motion trajectory */}
            <path d="M 144 74 Q 148 105 152 136" fill="none" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" opacity="0.85" />
            <polygon points="148,131 156,133 151,141" fill={EMERALD} opacity={t > 0.2 ? 0.9 : 0.4} />
            {/* Target chest glow */}
            <ellipse cx="152" cy="152" rx="18" ry="12" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <MuscleGlow a={shoulder} b={elbow} width={16} />
            {/* Body */}
            <Limb a={hip} b={knee} color={BONE_DIM} />
            <Limb a={knee} b={ankle} color={BONE_DIM} />
            <Limb a={shoulder} b={hip} width={12} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={shoulder} b={elbow} width={8} />
            <Limb a={elbow} b={hand} width={7} />
            {/* Barbell plate side view */}
            <circle cx={hand.x} cy={hand.y} r="20" fill="none" stroke={EMERALD} strokeWidth="3.5" opacity="0.85" />
            <circle cx={hand.x} cy={hand.y} r="8" fill="#1e293b" stroke="#e2e8f0" strokeWidth="2" />
            <Joint p={shoulder} accent />
            <Joint p={elbow} />
            <Joint p={hip} />
            <Joint p={knee} />
          </g>
        );
      }

      case 'push_up': {
        const hand = {x: 244, y: 196};
        const ankle = {x: 92, y: 196};
        const shoulderTop = {x: 234, y: 122};
        const shoulderBot = {x: 240, y: 168};
        const hipTop = {x: 160, y: 156};
        const hipBot = {x: 162, y: 181};
        const shoulder = lerpPt(shoulderTop, shoulderBot, t);
        const hip = lerpPt(hipTop, hipBot, t);
        const elbow = lerpPt({x: 236, y: 160}, {x: 210, y: 174}, t);
        const head = {x: shoulder.x + 22, y: shoulder.y - 10};
        return (
          <g>
            {/* Motion path */}
            <line x1="234" y1="122" x2="240" y2="168" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <ellipse cx={lerp(222, 228, t)} cy={lerp(132, 174, t)} rx="16" ry="10" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <MuscleGlow a={shoulder} b={elbow} width={15} />
            <Limb a={ankle} b={hip} width={9} />
            <Limb a={hip} b={shoulder} width={12} />
            <circle cx={head.x} cy={head.y} r="11" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={shoulder} b={elbow} width={8} />
            <Limb a={elbow} b={hand} width={7} />
            <Joint p={ankle} />
            <Joint p={hip} />
            <Joint p={shoulder} accent />
            <Joint p={elbow} />
            <Joint p={hand} />
          </g>
        );
      }

      case 'squat': {
        const ankle = {x: 182, y: 204};
        const knee = lerpPt({x: 186, y: 156}, {x: 222, y: 158}, t);
        const hip = lerpPt({x: 176, y: 112}, {x: 146, y: 160}, t);
        const shoulder = lerpPt({x: 180, y: 64}, {x: 186, y: 108}, t);
        const head = {x: shoulder.x + 4, y: shoulder.y - 18};
        const hand = {x: shoulder.x + 4, y: shoulder.y + 4};
        const elbow = {x: shoulder.x - 10, y: shoulder.y + 20};
        return (
          <g>
            {/* Bar vertical path guide */}
            <line x1="180" y1="62" x2="180" y2="118" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            {/* Target quads & glutes glow */}
            <MuscleGlow a={hip} b={knee} width={22} />
            <ellipse cx={hip.x - 4} cy={hip.y + 4} rx="14" ry="12" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <Limb a={ankle} b={knee} width={9} />
            <Limb a={knee} b={hip} width={11} />
            <Limb a={hip} b={shoulder} width={12} />
            <Limb a={shoulder} b={elbow} width={7} color={BONE_DIM} />
            <Limb a={elbow} b={hand} width={6} color={BONE_DIM} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            {/* Barbell plate side view */}
            <circle cx={shoulder.x - 4} cy={shoulder.y + 2} r="18" fill="none" stroke={EMERALD} strokeWidth="3.5" opacity="0.85" />
            <circle cx={shoulder.x - 4} cy={shoulder.y + 2} r="5" fill="#e2e8f0" />
            <Joint p={ankle} />
            <Joint p={knee} accent />
            <Joint p={hip} accent />
            <Joint p={shoulder} />
          </g>
        );
      }

      case 'deadlift': {
        const ankle = {x: 194, y: 204};
        const knee = lerpPt({x: 192, y: 158}, {x: 202, y: 162}, t);
        const hip = lerpPt({x: 184, y: 114}, {x: 132, y: 122}, t);
        const shoulder = lerpPt({x: 186, y: 66}, {x: 210, y: 106}, t);
        const head = lerpPt({x: 188, y: 46}, {x: 224, y: 94}, t);
        const hand = lerpPt({x: 198, y: 126}, {x: 212, y: 174}, t);
        return (
          <g>
            {/* Straight bar path */}
            <line x1="205" y1="120" x2="205" y2="180" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={hip} b={knee} width={20} />
            <MuscleGlow a={hip} b={shoulder} width={16} />
            <Limb a={ankle} b={knee} width={9} />
            <Limb a={knee} b={hip} width={11} />
            <Limb a={hip} b={shoulder} width={12} />
            <Limb a={shoulder} b={hand} width={7} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            {/* Plate */}
            <circle cx={hand.x} cy={hand.y} r="22" fill="none" stroke={EMERALD} strokeWidth="3.5" opacity="0.85" />
            <circle cx={hand.x} cy={hand.y} r="5" fill="#e2e8f0" />
            <Joint p={ankle} />
            <Joint p={knee} />
            <Joint p={hip} accent />
            <Joint p={shoulder} />
            <Joint p={hand} />
          </g>
        );
      }

      case 'pull_up': {
        const bar = {x: 180, y: 44};
        const shoulder = lerpPt({x: 180, y: 102}, {x: 180, y: 66}, t);
        const head = {x: shoulder.x, y: shoulder.y - 20};
        const elbow = lerpPt({x: 152, y: 74}, {x: 142, y: 92}, t);
        const elbowR = lerpPt({x: 208, y: 74}, {x: 218, y: 92}, t);
        const handL = {x: 146, y: bar.y};
        const handR = {x: 214, y: bar.y};
        const hip = {x: 180, y: shoulder.y + 52};
        const knee = {x: 180, y: hip.y + 42};
        return (
          <g>
            {/* Pull-up bar */}
            <line x1="90" y1={bar.y} x2="270" y2={bar.y} stroke="#475569" strokeWidth="7" strokeLinecap="round" />
            <line x1="180" y1="62" x2="180" y2="108" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            {/* Target lats glow */}
            <ellipse cx="162" cy={shoulder.y + 20} rx="12" ry="20" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <ellipse cx="198" cy={shoulder.y + 20} rx="12" ry="20" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <Limb a={handL} b={elbow} width={7} />
            <Limb a={elbow} b={{x: shoulder.x - 16, y: shoulder.y + 4}} width={8} />
            <Limb a={handR} b={elbowR} width={7} />
            <Limb a={elbowR} b={{x: shoulder.x + 16, y: shoulder.y + 4}} width={8} />
            {/* Torso */}
            <line x1={shoulder.x - 16} y1={shoulder.y + 4} x2={shoulder.x + 16} y2={shoulder.y + 4} stroke={BONE_COLOR} strokeWidth="10" strokeLinecap="round" />
            <Limb a={shoulder} b={hip} width={16} />
            <Limb a={{x: hip.x - 6, y: hip.y}} b={{x: knee.x - 10, y: knee.y}} width={8} color={BONE_DIM} />
            <Limb a={{x: hip.x + 6, y: hip.y}} b={{x: knee.x + 10, y: knee.y}} width={8} color={BONE_DIM} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Joint p={handL} />
            <Joint p={handR} />
            <Joint p={elbow} accent />
            <Joint p={elbowR} accent />
          </g>
        );
      }

      case 'row': {
        const ankle = {x: 170, y: 204};
        const knee = {x: 184, y: 162};
        const hip = {x: 146, y: 124};
        const shoulder = {x: 206, y: 94};
        const head = {x: 224, y: 80};
        const hand = lerpPt({x: 214, y: 162}, {x: 188, y: 118}, t);
        const elbow = lerpPt({x: 210, y: 128}, {x: 176, y: 84}, t);
        return (
          <g>
            {/* Row path */}
            <line x1="214" y1="162" x2="188" y2="118" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={shoulder} b={hip} width={18} />
            <MuscleGlow a={shoulder} b={elbow} width={14} />
            <Limb a={ankle} b={knee} width={9} color={BONE_DIM} />
            <Limb a={knee} b={hip} width={10} color={BONE_DIM} />
            <Limb a={hip} b={shoulder} width={12} />
            <Limb a={shoulder} b={elbow} width={8} />
            <Limb a={elbow} b={hand} width={7} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <circle cx={hand.x} cy={hand.y} r="16" fill="none" stroke={EMERALD} strokeWidth="3.5" opacity="0.85" />
            <circle cx={hand.x} cy={hand.y} r="5" fill="#e2e8f0" />
            <Joint p={shoulder} accent />
            <Joint p={elbow} accent />
            <Joint p={hip} />
          </g>
        );
      }

      case 'overhead_press': {
        const hip = {x: 180, y: 136};
        const ankle = {x: 180, y: 206};
        const shoulder = {x: 180, y: 82};
        const head = {x: 180, y: 58};
        const handL = lerpPt({x: 146, y: 78}, {x: 152, y: 24}, t);
        const handR = lerpPt({x: 214, y: 78}, {x: 208, y: 24}, t);
        const elbowL = lerpPt({x: 138, y: 108}, {x: 148, y: 54}, t);
        const elbowR = lerpPt({x: 222, y: 108}, {x: 212, y: 54}, t);
        return (
          <g>
            {/* Bar vertical path */}
            <line x1="150" y1="24" x2="150" y2="78" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <line x1="210" y1="24" x2="210" y2="78" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <ellipse cx="154" cy="80" rx="12" ry="10" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <ellipse cx="206" cy="80" rx="12" ry="10" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <Limb a={{x: hip.x - 10, y: hip.y}} b={{x: ankle.x - 16, y: ankle.y}} width={9} color={BONE_DIM} />
            <Limb a={{x: hip.x + 10, y: hip.y}} b={{x: ankle.x + 16, y: ankle.y}} width={9} color={BONE_DIM} />
            <Limb a={hip} b={shoulder} width={16} />
            <line x1="156" y1="82" x2="204" y2="82" stroke={BONE_COLOR} strokeWidth="10" strokeLinecap="round" />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={{x: 156, y: 82}} b={elbowL} width={8} />
            <Limb a={elbowL} b={handL} width={7} />
            <Limb a={{x: 204, y: 82}} b={elbowR} width={8} />
            <Limb a={elbowR} b={handR} width={7} />
            {/* Bar */}
            <line x1={handL.x - 26} y1={handL.y} x2={handR.x + 26} y2={handR.y} stroke={EMERALD} strokeWidth="4" strokeLinecap="round" />
            <rect x={handL.x - 24} y={handL.y - 10} width="7" height="20" rx="2" fill={EMERALD} />
            <rect x={handR.x + 17} y={handR.y - 10} width="7" height="20" rx="2" fill={EMERALD} />
            <Joint p={{x: 156, y: 82}} accent />
            <Joint p={{x: 204, y: 82}} accent />
          </g>
        );
      }

      case 'lateral_raise': {
        const hip = {x: 180, y: 136};
        const ankle = {x: 180, y: 206};
        const head = {x: 180, y: 58};
        const shL = {x: 158, y: 84};
        const shR = {x: 202, y: 84};
        const ang = lerp(1.42, 0.08, t);
        const armLen = 58;
        const handL = {x: shL.x - Math.cos(ang) * armLen, y: shL.y + Math.sin(ang) * armLen};
        const handR = {x: shR.x + Math.cos(ang) * armLen, y: shR.y + Math.sin(ang) * armLen};
        return (
          <g>
            {/* Arc path */}
            <path d="M 149 141 A 58 58 0 0 1 100 89" fill="none" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <path d="M 211 141 A 58 58 0 0 0 260 89" fill="none" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <ellipse cx={shL.x - 4} cy={shL.y} rx="12" ry="10" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <ellipse cx={shR.x + 4} cy={shR.y} rx="12" ry="10" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <Limb a={{x: hip.x - 10, y: hip.y}} b={{x: ankle.x - 14, y: ankle.y}} width={9} color={BONE_DIM} />
            <Limb a={{x: hip.x + 10, y: hip.y}} b={{x: ankle.x + 14, y: ankle.y}} width={9} color={BONE_DIM} />
            <Limb a={hip} b={{x: 180, y: 84}} width={16} />
            <line x1={shL.x} y1={shL.y} x2={shR.x} y2={shR.y} stroke={BONE_COLOR} strokeWidth="10" strokeLinecap="round" />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={shL} b={handL} width={8} />
            <Limb a={shR} b={handR} width={8} />
            <circle cx={handL.x} cy={handL.y} r="7" fill={EMERALD} />
            <circle cx={handR.x} cy={handR.y} r="7" fill={EMERALD} />
            <Joint p={shL} accent />
            <Joint p={shR} accent />
          </g>
        );
      }

      case 'bicep_curl': {
        const shoulder = {x: 176, y: 74};
        const head = {x: 178, y: 50};
        const elbow = {x: 180, y: 118};
        const hip = {x: 172, y: 132};
        const ankle = {x: 174, y: 206};
        const ang = lerp(1.35, -0.95, t);
        const hand = {x: elbow.x + Math.cos(ang) * 44, y: elbow.y + Math.sin(ang) * 44};
        return (
          <g>
            {/* Curl arc */}
            <path d="M 190 161 A 44 44 0 0 0 206 82" fill="none" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={shoulder} b={elbow} width={18} />
            <Limb a={hip} b={ankle} width={10} color={BONE_DIM} />
            <Limb a={hip} b={shoulder} width={13} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={shoulder} b={elbow} width={9} />
            <Limb a={elbow} b={hand} width={8} />
            <circle cx={hand.x} cy={hand.y} r="8" fill={EMERALD} />
            <Joint p={shoulder} />
            <Joint p={elbow} accent />
          </g>
        );
      }

      case 'tricep_ext': {
        const shoulder = {x: 174, y: 80};
        const head = {x: 180, y: 54};
        const elbow = {x: 178, y: 40};
        const hip = {x: 172, y: 136};
        const ankle = {x: 174, y: 206};
        const hand = lerpPt({x: 144, y: 58}, {x: 182, y: 10}, t);
        return (
          <g>
            <path d="M 144 58 A 38 38 0 0 1 182 10" fill="none" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={shoulder} b={elbow} width={16} />
            <Limb a={hip} b={ankle} width={10} color={BONE_DIM} />
            <Limb a={hip} b={shoulder} width={13} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={shoulder} b={elbow} width={9} />
            <Limb a={elbow} b={hand} width={8} />
            <circle cx={hand.x} cy={hand.y} r="8" fill={EMERALD} />
            <Joint p={elbow} accent />
          </g>
        );
      }

      case 'lunge': {
        const hip = lerpPt({x: 176, y: 112}, {x: 176, y: 152}, t);
        const shoulder = {x: hip.x + 2, y: hip.y - 48};
        const head = {x: shoulder.x + 2, y: shoulder.y - 18};
        const frontKnee = lerpPt({x: 204, y: 154}, {x: 222, y: 156}, t);
        const frontAnkle = {x: 226, y: 204};
        const backKnee = lerpPt({x: 146, y: 156}, {x: 134, y: 194}, t);
        const backAnkle = {x: 98, y: 204};
        const hand = {x: hip.x + 8, y: hip.y + 18};
        return (
          <g>
            <line x1="176" y1="110" x2="176" y2="156" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={hip} b={frontKnee} width={18} />
            <MuscleGlow a={hip} b={backKnee} width={16} />
            <Limb a={backAnkle} b={backKnee} width={8} color={BONE_DIM} />
            <Limb a={backKnee} b={hip} width={9} color={BONE_DIM} />
            <Limb a={frontAnkle} b={frontKnee} width={9} />
            <Limb a={frontKnee} b={hip} width={11} />
            <Limb a={hip} b={shoulder} width={12} />
            <Limb a={shoulder} b={hand} width={6} />
            <circle cx={hand.x} cy={hand.y} r="7" fill={EMERALD} />
            <circle cx={head.x} cy={head.y} r="12" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Joint p={frontKnee} accent />
            <Joint p={hip} accent />
            <Joint p={backKnee} />
          </g>
        );
      }

      case 'plank': {
        const elbow = {x: 242, y: 188};
        const hand = {x: 266, y: 188};
        const ankle = {x: 88, y: 188};
        const shoulder = {x: 238, y: 148};
        const hip = {x: 162, y: 164};
        const head = {x: 262, y: 138};
        const breatheOffset = (t - 0.5) * 4;
        return (
          <g>
            {/* Straight alignment guide line */}
            <line x1="88" y1="184" x2="246" y2="144" stroke={EMERALD} strokeWidth="1.5" strokeDasharray="5 5" opacity="0.65" />
            {/* Core highlight */}
            <ellipse cx="182" cy={162 + breatheOffset} rx="28" ry="12" fill={EMERALD_SOFT} filter="url(#muscleGlowFilter)" />
            <Limb a={ankle} b={{x: hip.x, y: hip.y + breatheOffset}} width={9} />
            <Limb a={{x: hip.x, y: hip.y + breatheOffset}} b={shoulder} width={12} />
            <Limb a={shoulder} b={elbow} width={8} />
            <Limb a={elbow} b={hand} width={7} />
            <circle cx={head.x} cy={head.y} r="11" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Joint p={shoulder} />
            <Joint p={{x: hip.x, y: hip.y + breatheOffset}} accent />
            <Joint p={elbow} />
          </g>
        );
      }

      case 'leg_press': {
        const hip = {x: 112, y: 168};
        const shoulder = {x: 86, y: 120};
        const head = {x: 74, y: 102};
        const sledShift = lerp(0, -48, t);
        const foot = {x: 232 + sledShift, y: 108 - sledShift * 0.45};
        const knee = lerpPt({x: 184, y: 132}, {x: 150, y: 102}, t);
        return (
          <g>
            {/* Seat */}
            <line x1="76" y1="126" x2="112" y2="176" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
            <line x1="108" y1="176" x2="144" y2="176" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
            {/* Sled track */}
            <line x1="176" y1="140" x2="262" y2="86" stroke="#334155" strokeWidth="4" />
            <line x1="196" y1="128" x2="242" y2="98" stroke={EMERALD} strokeWidth="2" strokeDasharray="4 4" />
            <MuscleGlow a={hip} b={knee} width={22} />
            <Limb a={hip} b={shoulder} width={12} />
            <circle cx={head.x} cy={head.y} r="11" fill={JOINT_COLOR} stroke={BONE_COLOR} strokeWidth="2.5" />
            <Limb a={hip} b={knee} width={11} />
            <Limb a={knee} b={foot} width={9} />
            {/* Sled plate */}
            <g transform={`translate(${foot.x + 8}, ${foot.y - 26}) rotate(-28)`}>
              <rect x="0" y="0" width="12" height="58" rx="4" fill="#1e293b" stroke={EMERALD} strokeWidth="2.5" />
            </g>
            <Joint p={hip} />
            <Joint p={knee} accent />
            <Joint p={foot} />
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 360 232"
      className="w-full h-full select-none"
      role="img"
      aria-label="محاكاة بيوميكانيكية متحركة لمسار التمرين"
    >
      <defs>
        <filter id="muscleGlowFilter" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="bioGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.06)" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Subtle biomechanical grid */}
      <rect width="360" height="232" fill="url(#bioGrid)" />
      {/* Floor reference line */}
      <line x1="28" y1="210" x2="332" y2="210" stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />

      {renderFigure()}
    </svg>
  );
};
