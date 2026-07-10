import React from 'react';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { fretWindow } from '../../utils/chordUtils';
import { COLORS } from '../../utils/constants';
import type { ChordEntry } from '../../types/models';

const STRINGS = 6;
const VISIBLE_FRETS = 4;
const W = 120;
const H = 140;
const PAD_LEFT = 22;
const PAD_TOP = 28;
const STRING_GAP = (W - PAD_LEFT - 10) / (STRINGS - 1);
const FRET_GAP = (H - PAD_TOP - 20) / VISIBLE_FRETS;

interface Props {
  chord: ChordEntry;
  size?: number;
  active?: boolean;
}

export function ChordDiagram({ chord, size = 1, active = false }: Props) {
  const { frets } = chord;
  const { minFret, maxFret } = fretWindow(frets);
  const showNut = maxFret <= VISIBLE_FRETS;
  const startFret = showNut ? 1 : minFret;

  const sx = (i: number) => PAD_LEFT + i * STRING_GAP;
  const fy = (f: number) => PAD_TOP + (f - startFret + 0.5) * FRET_GAP;

  const viewWidth = W * size;
  const viewHeight = H * size;

  return (
    <Svg width={viewWidth} height={viewHeight} viewBox={`0 0 ${W} ${H}`}>
      {/* Chord name */}
      <SvgText
        x={W / 2}
        y={16}
        textAnchor="middle"
        fontSize={13}
        fontWeight="700"
        fill={active ? COLORS.accent : COLORS.text}
      >
        {chord.chord}
      </SvgText>

      {/* Nut or fret number */}
      {showNut ? (
        <Rect x={PAD_LEFT - 2} y={PAD_TOP} width={(STRINGS - 1) * STRING_GAP + 4} height={3} fill={COLORS.text} />
      ) : (
        <SvgText x={6} y={PAD_TOP + FRET_GAP * 0.5 + 4} fontSize={9} fill={COLORS.textDim}>
          {startFret}fr
        </SvgText>
      )}

      {/* Fret lines */}
      {Array.from({ length: VISIBLE_FRETS + 1 }, (_, i) => (
        <Line
          key={i}
          x1={PAD_LEFT}
          y1={PAD_TOP + i * FRET_GAP}
          x2={PAD_LEFT + (STRINGS - 1) * STRING_GAP}
          y2={PAD_TOP + i * FRET_GAP}
          stroke={COLORS.border}
          strokeWidth={1}
        />
      ))}

      {/* Strings */}
      {Array.from({ length: STRINGS }, (_, i) => (
        <Line
          key={i}
          x1={sx(i)}
          y1={PAD_TOP}
          x2={sx(i)}
          y2={PAD_TOP + VISIBLE_FRETS * FRET_GAP}
          stroke={COLORS.border}
          strokeWidth={1}
        />
      ))}

      {/* Finger dots / open / muted markers */}
      {frets.map((fret, si) => {
        const x = sx(si);
        if (fret === -1) {
          // Muted
          return (
            <SvgText key={si} x={x} y={PAD_TOP - 6} textAnchor="middle" fontSize={10} fill={COLORS.textDim}>×</SvgText>
          );
        }
        if (fret === 0) {
          // Open
          return (
            <Circle key={si} cx={x} cy={PAD_TOP - 7} r={4} fill="none" stroke={COLORS.text} strokeWidth={1.5} />
          );
        }
        if (fret >= startFret && fret < startFret + VISIBLE_FRETS) {
          return (
            <Circle key={si} cx={x} cy={fy(fret)} r={6} fill={active ? COLORS.accent : COLORS.textDim} />
          );
        }
        return null;
      })}
    </Svg>
  );
}
