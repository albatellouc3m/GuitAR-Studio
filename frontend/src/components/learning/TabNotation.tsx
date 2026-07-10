/**
 * TabNotation
 *
 * Renderiza tablatura de guitarra en formato ASCII estándar:
 *
 *   e|--0-2-3--|
 *   B|--1-1-1--|
 *   G|--0-0-0--|
 *   D|--2-2-2--|
 *   A|--3-3-3--|
 *   E|---------|
 *
 * Problemas que resuelve respecto al Text con fontFamily:'Courier New':
 *   1. "Courier New" no existe en Android → usamos 'monospace' como familia
 *      universal que garantiza alineación correcta en ambas plataformas.
 *   2. Distingue visualmente cada cuerda con su color de identificador.
 *   3. Si el formato no es tablaturas estándar, cae en texto plano igualmente
 *      corregido (monospace + scroll horizontal).
 */

import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

// ── Constantes ────────────────────────────────────────────────────────────────

/** Orden estándar de cuerdas en tablatura (de aguda a grave, de arriba a abajo) */
const STRING_ORDER = ['e', 'B', 'G', 'D', 'A', 'E'];

/** Color de identificador por nombre de cuerda */
const STRING_COLORS: Record<string, string> = {
  e: '#9BD49B', // Mi agudo — verde suave
  B: '#69ADE0', // Si      — azul suave
  G: '#C5A8E0', // Sol     — violeta suave
  D: '#F2B263', // Re      — dorado
  A: '#E8734A', // La      — naranja
  E: '#E05252', // Mi grave — rojo
};

/** Regex para detectar una línea de tablatura ("e|--0-2--|", "B|3-3-3|", etc.) */
const TAB_LINE_RE = /^([eEBGDA])\|(.+)$/;

// ── Fuente monospace multiplataforma ─────────────────────────────────────────
// 'Courier New' no está disponible en Android; 'monospace' sí existe en ambas.
const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

// ── Tipos internos ────────────────────────────────────────────────────────────

interface ParsedLine {
  name: string;   // 'e', 'B', …
  content: string; // '--0-2-3--|'
}

// ── Función de parseo ─────────────────────────────────────────────────────────

function parseTabNotation(raw: string): ParsedLine[] | null {
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const parsed: ParsedLine[] = [];

  for (const line of lines) {
    const match = line.match(TAB_LINE_RE);
    if (match) {
      parsed.push({ name: match[1], content: match[2] });
    }
  }

  // Sólo consideramos que es tablatura estándar si encontramos ≥3 cuerdas
  return parsed.length >= 3 ? parsed : null;
}

// ── Componente ─────────────────────────────────────────────────────────────────

interface Props {
  notation: string;
}

export function TabNotation({ notation }: Props) {
  const parsed = useMemo(() => parseTabNotation(notation), [notation]);

  // ── Modo parseable: tablatura estándar ─────────────────────────────────────
  if (parsed) {
    // Ordenar según STRING_ORDER; las cuerdas que no aparezcan en el texto se omiten
    const ordered = STRING_ORDER
      .map(name => parsed.find((p: ParsedLine) => p.name === name))
      .filter((p: ParsedLine | undefined): p is ParsedLine => p !== undefined);

    return (
      <View style={styles.card}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.tabBlock}>
            {ordered.map(({ name, content }) => (
              <View key={name} style={styles.stringRow}>
                {/* Identificador de cuerda */}
                <Text style={[styles.stringName, { color: STRING_COLORS[name] ?? '#F2E6C2' }]}>
                  {name}
                </Text>

                {/* Separador */}
                <Text style={styles.pipe}>{'|'}</Text>

                {/* Contenido de la cuerda */}
                <Text style={styles.tabContent}>{content}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  // ── Modo fallback: texto plano con monospace corregido ─────────────────────
  return (
    <View style={styles.card}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.plainText}>{notation}</Text>
      </ScrollView>
    </View>
  );
}

// ── Estilos ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1718',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A2526',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },

  tabBlock: {
    gap: 2,
  },

  stringRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  stringName: {
    fontFamily: MONO,
    fontSize: 13,
    fontWeight: '700',
    width: 14,
    textAlign: 'right',
  },

  pipe: {
    fontFamily: MONO,
    fontSize: 13,
    color: '#4A4446',
    marginHorizontal: 2,
  },

  tabContent: {
    fontFamily: MONO,
    fontSize: 13,
    color: '#F2E6C2',
    letterSpacing: 0,
  },

  plainText: {
    fontFamily: MONO,
    fontSize: 13,
    color: '#F2E6C2',
    lineHeight: 20,
  },
});
