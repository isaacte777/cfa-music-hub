import { describe, expect, it } from 'vitest';
import { chordSegments, isChord, originalKey, parseLyrics, transposeChord, transposeKeyLine, transposeLyrics } from '@/lib/song-transposition';

describe('Song transposition', () => {
  it('recognizes the invisible characters in the published Fue por amor lyrics without moving syllables', () => {
    const lyrics = '\u200BTono:  Db\n\n\u200BBbm       Db\n\u200BFue por amor';
    const line = parseLyrics(lyrics)[2];
    expect(line?.chords.map(c => c.text)).toEqual(['Bbm', 'Db']);
    expect(line?.chords.map(c => c.column)).toEqual([0, 10]);
    expect(line?.verse).toBe('Fue por amor');
    expect(originalKey(lyrics)).toBe('Db');
    expect(transposeKeyLine('\u200BTono:  Db', 2, true)).toBe('Tono:  Eb');
    expect(line?.chords.map(c => transposeChord(c.text, 2, true))).toEqual(['Cm', 'Eb']);
    expect(lyrics).toBe('\u200BTono:  Db\n\n\u200BBbm       Db\n\u200BFue por amor');
  });
  it('moves Db to Eb and Bbm to Cm in two semitones', () => {
    expect(transposeChord('Db', 2)).toBe('Eb');
    expect(transposeChord('Bbm', 2)).toBe('Cm');
  });
  it('transposes slash basses and preserves chord extensions', () => {
    expect(transposeChord('Dbmaj7/Ab', 2, true)).toBe('Ebmaj7/Bb');
    expect(transposeChord('F#m7', -1, false)).toBe('Fm7');
    expect(transposeChord('Gsus4', 1, true)).toBe('Absus4');
  });
  it('returns exactly to the original spelling after a complete octave', () => {
    expect(transposeChord('Db/F', 12)).toBe('Db/F');
    expect(transposeChord('Bbm', 0)).toBe('Bbm');
  });
  it('retains syllable anchors when chord names change length', () => {
    const line = parseLyrics('Bbm      Db\nFue por amor')[0];
    if (!line) throw new Error('Missing chord line');
    expect(line.chords.map(c => c.column)).toEqual([0, 9]);
    expect(chordSegments(line).map(c => c.verse)).toEqual(['Fue por a', 'mor']);
    expect(chordSegments(line)[0]?.width).toBe(9);
  });
  it('recognizes and transposes the declared key', () => {
    expect(originalKey('Tono: Db\nBbm Db\nFue por amor')).toBe('Db');
    expect(transposeKeyLine('Tono: Db', 2, true)).toBe('Tono: Eb');
  });
  it('does not interpret prose or section headings as chords', () => {
    expect(isChord('Amor')).toBe(false);
    expect(parseLyrics('Fue por amor\n[Coro]').every(l => l.chords.length === 0)).toBe(true);
    expect(parseLyrics('  Bbm   Db\n  Fue por amor')[0]?.chords[0]?.column).toBe(2);
  });
  it('copies the complete cifra in the selected key without altering prose', () => {
    const lyrics = 'Tono: Db\n\n[Coro]\nBbm      Db/F\nFue por amor';
    expect(transposeLyrics(lyrics, 2, true)).toBe('Tono: Eb\n\n[Coro]\nCm       Eb/G\nFue por amor');
    expect(lyrics).toBe('Tono: Db\n\n[Coro]\nBbm      Db/F\nFue por amor');
  });
});
