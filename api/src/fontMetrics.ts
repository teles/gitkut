/** What the card layout needs to know about a font. */
export type FontMetrics = {
  /** Whether the font can draw this character. */
  has(character: string): boolean;
  /** The width of a line of text at a font size. */
  width(text: string, size: number): number;
};

/**
 * Reads the character map and the advance widths of a TrueType font. It covers
 * what our own font file uses (a format 4 character map), not every font.
 */
export function readFontMetrics(font: ArrayBuffer): FontMetrics {
  const view = new DataView(font);
  const tables = new Map<string, number>();

  for (let index = 0; index < view.getUint16(4); index += 1) {
    const record = 12 + index * 16;
    const tag = String.fromCharCode(
      view.getUint8(record),
      view.getUint8(record + 1),
      view.getUint8(record + 2),
      view.getUint8(record + 3),
    );

    tables.set(tag, view.getUint32(record + 8));
  }

  const table = (tag: string) => {
    const offset = tables.get(tag);

    if (offset === undefined) {
      throw new Error(`The font has no ${tag} table.`);
    }

    return offset;
  };

  const unitsPerEm = view.getUint16(table("head") + 18);
  const metricCount = view.getUint16(table("hhea") + 34);
  const hmtx = table("hmtx");
  const glyphs = readCharacterMap(view, table("cmap"));
  const advance = (glyph: number) =>
    view.getUint16(hmtx + Math.min(glyph, metricCount - 1) * 4);

  return {
    has: (character) => glyphs.has(character.codePointAt(0) ?? 0),
    width(text, size) {
      let units = 0;

      for (const character of text) {
        units += advance(glyphs.get(character.codePointAt(0) ?? 0) ?? 0);
      }

      return (units * size) / unitsPerEm;
    },
  };
}

function readCharacterMap(view: DataView, cmap: number): Map<number, number> {
  const glyphs = new Map<number, number>();

  for (let index = 0; index < view.getUint16(cmap + 2); index += 1) {
    const subtable = cmap + view.getUint32(cmap + 4 + index * 8 + 4);

    if (view.getUint16(subtable) !== 4) {
      continue;
    }

    const doubledCount = view.getUint16(subtable + 6);
    const ends = subtable + 14;
    const starts = ends + doubledCount + 2;
    const deltas = starts + doubledCount;
    const offsets = deltas + doubledCount;

    for (let segment = 0; segment < doubledCount; segment += 2) {
      const start = view.getUint16(starts + segment);
      const end = view.getUint16(ends + segment);
      const delta = view.getUint16(deltas + segment);
      const offset = view.getUint16(offsets + segment);

      for (let code = start; code <= end && code !== 0xffff; code += 1) {
        const raw =
          offset === 0
            ? code
            : view.getUint16(offsets + segment + offset + (code - start) * 2);
        const glyph = offset !== 0 && raw === 0 ? 0 : (raw + delta) & 0xffff;

        if (glyph !== 0) {
          glyphs.set(code, glyph);
        }
      }
    }

    return glyphs;
  }

  throw new Error("The font has no character map this reader understands.");
}
