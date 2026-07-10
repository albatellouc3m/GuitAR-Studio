import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Svg, Line, Circle, Rect, Text as SvgText } from 'react-native-svg';
import type { FretboardData } from '../../types/learningModels';

// ViewBox 190 x 230
const VB_W = 190;
const VB_H = 230;

// 6 strings: x positions (string 6=E grave on left, string 1=E aguda on right)
// Index: STRING_X[stringNumber - 1]  where stringNumber = 1..6
const STRING_X = [170, 140, 110, 80, 50, 20]; // string 1 at x=170, string 6 at x=20

// 5 frets: y positions; index 0 = nut
const FRET_Y = [30, 66, 102, 138, 174, 210];

const GOLD = '#F2B263';
const MUTED_COLOR = '#8C8884';
const OPEN_COLOR = '#C0B5B3';
const STRING_COLOR = '#3A3436';
const FRET_COLOR = '#3A3436';
const NUT_COLOR = '#C0B5B3';
const TEXT_COLOR = '#100E11';

interface Props {
  data: FretboardData;
  /** Scale factor, default 1 */
  size?: number;
}

export function FretboardDiagram({ data, size = 1 }: Props) {
  const { fingers, barre } = data;

  // Determine fret_start: if all fingers are beyond fret 5, shift the view
  const maxFret = Math.max(0, ...fingers.filter(f => f.fret > 0).map(f => f.fret));
  const fretStart = maxFret > 5 ? maxFret - 4 : 1;
  const showNut = fretStart === 1;

  const svgWidth  = VB_W * size;
  const svgHeight = VB_H * size;

  // Map a chord fret number to a y coordinate in the diagram
  const fretToY = (fret: number): number => {
    // fret is displayed between FRET_Y[fret-fretStart] and FRET_Y[fret-fretStart+1]
    const idx = fret - fretStart;
    if (idx < 0 || idx >= FRET_Y.length - 1) return FRET_Y[0];
    return (FRET_Y[idx] + FRET_Y[idx + 1]) / 2;
  };

  // x coordinate for a string (1=high E on right, 6=low E on left)
  const stringToX = (s: number): number => STRING_X[s - 1] ?? STRING_X[0];

  return (
    <View style={[styles.container, { width: svgWidth, height: svgHeight }]}>
      <Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${VB_W} ${VB_H}`}>

        {/* Nut or fret-start number */}
        {showNut ? (
          <Line
            x1={STRING_X[5]} y1={FRET_Y[0]}
            x2={STRING_X[0]} y2={FRET_Y[0]}
            stroke={NUT_COLOR} strokeWidth={4}
          />
        ) : (
          <SvgText
            x={STRING_X[5] - 12} y={fretToY(fretStart) + 4}
            fontSize={11} fill={MUTED_COLOR} textAnchor="middle"
          >
            {fretStart}
          </SvgText>
        )}

        {/* Fret lines */}
        {FRET_Y.slice(showNut ? 1 : 0).map((y, i) => (
          <Line
            key={`fret-${i}`}
            x1={STRING_X[5]} y1={y}
            x2={STRING_X[0]} y2={y}
            stroke={FRET_COLOR} strokeWidth={1.5}
          />
        ))}

        {/* String lines */}
        {STRING_X.map((x, i) => (
          <Line
            key={`string-${i}`}
            x1={x} y1={FRET_Y[0]}
            x2={x} y2={FRET_Y[FRET_Y.length - 1]}
            stroke={STRING_COLOR} strokeWidth={1.2}
          />
        ))}

        {/* Barre */}
        {barre && (
          <Rect
            x={stringToX(barre.to_string) - 12}
            y={fretToY(barre.fret) - 12}
            width={stringToX(barre.from_string) - stringToX(barre.to_string) + 24}
            height={24}
            rx={12}
            fill={GOLD}
            opacity={0.6}
          />
        )}

        {/* Finger circles */}
        {fingers
          .filter(f => f.fret > 0)
          .map((f, i) => {
            const cx = stringToX(f.string);
            const cy = fretToY(f.fret);
            return (
              <React.Fragment key={`finger-${i}`}>
                <Circle cx={cx} cy={cy} r={12} fill={GOLD} />
                {f.finger != null && (
                  <SvgText
                    x={cx} y={cy + 4}
                    fontSize={11} fill={TEXT_COLOR}
                    textAnchor="middle" fontWeight="700"
                  >
                    {f.finger}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}

        {/* Open / muted string indicators above the nut */}
        {fingers
          .filter(f => f.fret === 0 || f.fret === -1)
          .map((f, i) => {
            const x = stringToX(f.string);
            const isOpen = f.fret === 0;
            return (
              <SvgText
                key={`open-muted-${i}`}
                x={x} y={14}
                fontSize={13}
                fill={isOpen ? OPEN_COLOR : MUTED_COLOR}
                textAnchor="middle"
                fontWeight="600"
              >
                {isOpen ? 'O' : '×'}
              </SvgText>
            );
          })}

      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
  },
});
