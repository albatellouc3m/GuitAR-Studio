import React, { useEffect, useRef, useState } from 'react';
import { NativeModules } from 'react-native';
import {
  ViroARScene,
  ViroAnimations,
  ViroBox,
  ViroDirectionalLight,
  ViroAmbientLight,
  ViroMaterials,
  ViroNode,
  ViroSphere,
  ViroText,
} from '@viro-community/react-viro';
import { fretsToMarkers } from '../../hooks/useARBridge';
import type { ChordEntry } from '../../types/models';

// ── Geometry constants ───────────────────────────────────────────────────────

const STRING_SPACING = 0.009;  // ~9 mm between strings at nut
const SCALE_LENGTH   = 0.648;  // 25.5" standard scale in metres
const FRET_COUNT     = 5;      // number of frets to display

const nutToWire = (n: number): number =>
  SCALE_LENGTH * (1 - Math.pow(2, -n / 12));

const FRET_WIRE_Z: number[] = Array.from(
  { length: FRET_COUNT + 1 },
  (_, i) => nutToWire(i),
);

const NECK_WIDTH    = STRING_SPACING * 5 + 0.006;
const NECK_DEPTH    = FRET_WIRE_Z[FRET_COUNT] + 0.008;
const NECK_CENTER_X = (STRING_SPACING * 5) / 2;
const NECK_CENTER_Z = NECK_DEPTH / 2;

// ── Material / animation guards ──────────────────────────────────────────────
// Module-level flags prevent double-registration across hot-reloads and
// React Strict Mode double-effect runs (kept as-is per user request).

let _materialsRegistered  = false;
let _animationsRegistered = false;

function ensureViroResources(): boolean {
  if (!NativeModules.VRTMaterialManager) { return false; }

  if (!_materialsRegistered) {
    ViroMaterials.createMaterials({
      chordDot:     { diffuseColor: '#F2B263', lightingModel: 'Blinn', shininess: 2.5 },
      openDot:      { diffuseColor: '#A8E063', lightingModel: 'Blinn', shininess: 1.5 },
      barreDot:     { diffuseColor: '#F2B263', lightingModel: 'Blinn', shininess: 2.0 },
      fretboard:    { diffuseColor: '#2D1B0E', lightingModel: 'Constant' },
      fretWire:     { diffuseColor: '#B8A88A', lightingModel: 'Blinn', shininess: 1.0 },
      guitarString: { diffuseColor: '#B0B0A0', lightingModel: 'Blinn', shininess: 2.0 },
    });
    _materialsRegistered = true;
  }

  if (!_animationsRegistered) {
    ViroAnimations.registerAnimations({
      // Active chord: fade in from transparent over 250 ms
      chordFadeIn: {
        properties: { opacity: 1.0 },
        duration:   250,
        easing:     'EaseOut',
      },
    });
    _animationsRegistered = true;
  }

  return true;
}

// ── Types ────────────────────────────────────────────────────────────────────

interface NudgePending {
  dx: number; dy: number; dz: number;
  dRotX: number; dRotZ: number;
  seq: number;
}

interface AppProps {
  chords:           ChordEntry[];
  activeChordIndex: number;
  /** Index of the upcoming chord shown as a ghost preview, or null. */
  ghostChordIndex:  number | null;
  isFixed:          boolean;
  onAnchored:       () => void;
  /** Incremental position delta sent by HUD nudge buttons; seq prevents double-apply. */
  nudgePending:     NudgePending | null;
}

interface SceneProps {
  arSceneNavigator: { viroAppProps: AppProps };
}

const GESTURE_START = 1;

// ── Fretboard ────────────────────────────────────────────────────────────────

function Fretboard() {
  return (
    <>
      {/* Fingerboard — semi-transparent dark wood overlay so the real guitar shows through */}
      <ViroBox
        position={[NECK_CENTER_X, 0, NECK_CENTER_Z]}
        scale={[NECK_WIDTH, 0.002, NECK_DEPTH]}
        materials={['fretboard']}
        opacity={0.35}
      />

      {/* Fret wires: nut (index 0) plus FRET_COUNT frets */}
      {FRET_WIRE_Z.map((z, i) => (
        <ViroBox
          key={`fret-${i}`}
          position={[NECK_CENTER_X, 0.0015, z]}
          scale={[NECK_WIDTH, 0.003, 0.001]}
          materials={['fretWire']}
        />
      ))}

      {/* Strings — 6 thin rods running along the neck */}
      {Array.from({ length: 6 }, (_, idx) => (
        <ViroBox
          key={`str-${idx}`}
          position={[idx * STRING_SPACING, 0.003, NECK_CENTER_Z]}
          scale={[0.001, 0.001, NECK_DEPTH]}
          materials={['guitarString']}
        />
      ))}
    </>
  );
}

// ── Chord overlay ────────────────────────────────────────────────────────────

const mutedTextStyle = { color: '#8B1A2A', fontSize: 14, fontWeight: '700' as const };

interface ChordOverlayProps {
  chord: ChordEntry;
}

function ChordOverlay({ chord }: ChordOverlayProps) {
  const { dots, barre, openStrings, mutedStrings } = fretsToMarkers(chord.frets);

  return (
    <>
      {/* Barre bar — golden ViroBox spanning fromString → toString */}
      {barre && (
        <ViroBox
          position={[(barre.x_start + barre.x_end) / 2, 0.012, barre.z]}
          scale={[barre.x_end - barre.x_start + 0.012, 0.012, 0.010]}
          materials={['barreDot']}
          opacity={0.9}
        />
      )}

      {/* Individual finger dots — golden spheres at fret centre */}
      {dots.map(m => (
        <ViroSphere
          key={`dot-${m.stringIndex}-${m.fret}`}
          position={[m.x, 0.01, m.z]}
          radius={0.006}
          materials={['chordDot']}
        />
      ))}

      {/* Open strings — small green spheres before the nut */}
      {openStrings.map(idx => (
        <ViroSphere
          key={`open-${idx}`}
          position={[idx * STRING_SPACING, 0.015, -0.015]}
          radius={0.004}
          materials={['openDot']}
        />
      ))}

      {/* Muted strings — "×" in granate before the nut */}
      {mutedStrings.map(idx => (
        <ViroText
          key={`muted-${idx}`}
          text="×"
          position={[idx * STRING_SPACING, 0.022, -0.015]}
          scale={[0.04, 0.04, 0.04]}
          style={mutedTextStyle}
        />
      ))}
    </>
  );
}

// ── Scene ────────────────────────────────────────────────────────────────────

export function GuitarARScene({ arSceneNavigator }: SceneProps) {
  const { chords, activeChordIndex, ghostChordIndex, isFixed, onAnchored, nudgePending } =
    arSceneNavigator.viroAppProps;

  const [nativeReady, setNativeReady] = useState(false);
  const [anchorPos,   setAnchorPos]   = useState<[number, number, number] | null>(null);
  const [rotationX,   setRotationX]   = useState(0);
  const [rotationY,   setRotationY]   = useState(0);
  const [rotationZ,   setRotationZ]   = useState(0);
  const [nodeScale,   setNodeScale]   = useState(1);

  const initDone       = useRef(false);
  const baseRotYRef    = useRef(0);
  const baseScaleRef   = useRef(1);
  const lastNudgeSeq   = useRef(-1);

  useEffect(() => {
    if (initDone.current) { return; }
    initDone.current = true;
    try {
      setNativeReady(ensureViroResources());
    } catch {
      setNativeReady(false);
    }
  }, []);

  // Apply nudge deltas from HUD buttons without lifting anchorPos state.
  useEffect(() => {
    if (!nudgePending || nudgePending.seq === lastNudgeSeq.current) { return; }
    lastNudgeSeq.current = nudgePending.seq;
    if (nudgePending.dx !== 0 || nudgePending.dy !== 0 || nudgePending.dz !== 0) {
      setAnchorPos(prev =>
        prev ? [prev[0] + nudgePending.dx, prev[1] + nudgePending.dy, prev[2] + nudgePending.dz]
             : prev,
      );
    }
    if (nudgePending.dRotX !== 0) { setRotationX(r => r + nudgePending.dRotX); }
    if (nudgePending.dRotZ !== 0) { setRotationZ(r => r + nudgePending.dRotZ); }
  }, [nudgePending]);

  if (!nativeReady) { return null; }

  const chord      = chords[Math.max(0, activeChordIndex)] ?? chords[0];
  const ghostChord = ghostChordIndex != null ? chords[ghostChordIndex] : null;

  // ── Gesture handlers ───────────────────────────────────────────────────────

  const handleSceneClick = (position: number[]) => {
    if (anchorPos !== null) { return; }
    // ViroARScene onClick passes null position when no AR plane is detected yet.
    // Fall back to a point 50 cm forward from the world origin so the node
    // at least appears and the user can reposition with drag gestures.
    const valid =
      Array.isArray(position) &&
      position.length >= 3 &&
      position.every(v => typeof v === 'number' && isFinite(v));
    const pos: [number, number, number] = valid
      ? [position[0], position[1], position[2]]
      : [0, -0.2, -0.5];
    setAnchorPos(pos);
    onAnchored();
  };

  const handleDrag = (dragToPos: number[]) => {
    if (isFixed) { return; }
    setAnchorPos(dragToPos as [number, number, number]);
  };

  const handlePinch = (pinchState: number, scaleFactor: number) => {
    if (isFixed) { return; }
    if (pinchState === GESTURE_START) {
      baseScaleRef.current = nodeScale;
    } else {
      setNodeScale(Math.max(0.3, Math.min(3, baseScaleRef.current * scaleFactor)));
    }
  };

  const handleRotate = (rotateState: number, rotationFactor: number) => {
    if (isFixed) { return; }
    if (rotateState === GESTURE_START) {
      baseRotYRef.current = rotationY;
    } else {
      setRotationY(baseRotYRef.current + rotationFactor);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <ViroARScene onClick={anchorPos === null ? handleSceneClick : undefined}>
      <ViroAmbientLight color="#ffffff" intensity={500} />
      <ViroDirectionalLight color="#fff4e0" direction={[0.2, -1, -0.5]} intensity={0.7} />

      {anchorPos && (
        <ViroNode
          position={anchorPos}
          rotation={[rotationX, rotationY, rotationZ]}
          scale={[nodeScale, nodeScale, nodeScale]}
          dragType="FixedDistance"
          onDrag={!isFixed   ? handleDrag   : undefined}
          onPinch={!isFixed  ? handlePinch  : undefined}
          onRotate={!isFixed ? handleRotate : undefined}
        >
          <Fretboard />

          {/* Ghost: next chord preview at low opacity, rendered behind the active one */}
          {ghostChord && (
            <ViroNode opacity={0.25}>
              <ChordOverlay chord={ghostChord} />
            </ViroNode>
          )}

          {/* Active chord: key forces remount on chord change, animation fades in */}
          {chord && (
            <ViroNode
              key={`chord-${activeChordIndex}`}
              opacity={0}
              animation={{ name: 'chordFadeIn', run: true, loop: false }}
            >
              <ChordOverlay chord={chord} />
            </ViroNode>
          )}
        </ViroNode>
      )}
    </ViroARScene>
  );
}
