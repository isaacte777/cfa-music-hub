import { get as getChord } from '@tonaljs/chord';
import { fromSemitones } from '@tonaljs/interval';
import { chroma, simplify, transpose } from '@tonaljs/note';

export type ChordToken = { text: string; column: number };
export type LyricsLine = { text: string; chords: ChordToken[]; verse: string | null };
const shape = /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/;
const flats = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const sharps = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// Pasted chord sheets can contain zero-width formatting characters. They have
// no visible column, so remove them only from the display/parser copy.
function visibleText(text: string): string {
  return text.replace(/[\u200B\u200C\u200D\u2060\uFEFF]/g, '');
}

export function isChord(text: string): boolean {
  const match = shape.exec(text);
  return Boolean(match && !getChord(`${match[1] ?? ''}${match[2] ?? ''}`).empty);
}

export function transposeChord(text: string, semitones: number, preferFlats = text.includes('b')): string {
  const match = shape.exec(text);
  if (!match || !isChord(text) || semitones % 12 === 0) return text;
  const shift = (note: string) => {
    const moved = simplify(transpose(note, fromSemitones(semitones)));
    const pitch = chroma(moved);
    return pitch === undefined ? note : (preferFlats ? flats : sharps)[pitch] ?? note;
  };
  return `${shift(match[1] ?? '')}${match[2] ?? ''}${match[3] ? `/${shift(match[3])}` : ''}`;
}

export function chordTokens(line: string): ChordToken[] {
  const tokens = [...visibleText(line).matchAll(/\S+/g)];
  const chords: ChordToken[] = [];
  for (const token of tokens) {
    if (/^[|:()[\]{}]+$/.test(token[0])) continue;
    const text = token[0].replace(/^[|:()[\]{}]+|[|:()[\]{}]+$/g, '');
    if (!isChord(text)) return [];
    chords.push({ text, column: (token.index ?? 0) + token[0].indexOf(text) });
  }
  return chords;
}

export function parseLyrics(lyrics: string): LyricsLine[] {
  const lines = visibleText(lyrics).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  const result: LyricsLine[] = [];
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i] ?? '';
    const chords = chordTokens(text);
    const next = lines[i + 1];
    const verse = chords.length && next !== undefined && next.trim() && !chordTokens(next).length && !/^\s*(?:Tono|Tonalidad|Key)\s*:/i.test(next) ? next : null;
    result.push({ text, chords, verse });
    if (verse !== null) i++;
  }
  return result;
}

export function originalKey(lyrics: string): string | null {
  const declared = /^\s*(?:Tono|Tonalidad|Key)\s*:\s*([A-G](?:#|b)?(?:m|maj|min)?)(?=\s|$)/im.exec(visibleText(lyrics))?.[1];
  if (declared && isChord(declared)) return declared;
  const first = parseLyrics(lyrics).flatMap(line => line.chords)[0]?.text;
  return first?.match(/^[A-G](?:#|b)?/)?.[0] ?? null;
}

export function transposeKeyLine(line: string, semitones: number, preferFlats: boolean): string {
  return visibleText(line).replace(/^(\s*(?:Tono|Tonalidad|Key)\s*:\s*)([A-G](?:#|b)?(?:m|maj|min)?)(?=\s|$)/i,
    (_, prefix: string, key: string) => `${prefix}${transposeChord(key, semitones, preferFlats)}`);
}

/** Copies the complete chord sheet in the selected key without changing the saved song. */
export function transposeLyrics(lyrics: string, semitones: number, preferFlats: boolean): string {
  return visibleText(lyrics).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n').map(line => {
    const keyLine = transposeKeyLine(line, semitones, preferFlats);
    if (keyLine !== visibleText(line) || !chordTokens(line).length) return keyLine;
    return line.replace(/\S+/g, token => {
      const text = token.replace(/^[|:()[\]{}]+|[|:()[\]{}]+$/g, '');
      return isChord(text) ? token.replace(text, transposeChord(text, semitones, preferFlats)) : token;
    });
  }).join('\n');
}

export function chordSegments(line: LyricsLine) {
  return line.chords.map((chord, i) => {
    const end = line.chords[i + 1]?.column;
    const text = (line.verse ?? '').slice(chord.column, end);
    const longest = Math.max(...Array.from({ length: 12 }, (_, n) => transposeChord(chord.text, n).length));
    return { ...chord, verse: text, width: Math.max(text.length, longest + 1, end === undefined ? 0 : end - chord.column) };
  });
}
