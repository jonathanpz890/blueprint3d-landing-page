import { useLayoutEffect } from 'react';

// Use the same sRGB swatch as the filament. Keep lettering legible on both snow white and charcoal.
function useAccent(hex: string) {
  const rgb = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>('.bp-home')!;
    root.style.setProperty('--filament', hex);
    root.style.setProperty('--on-filament', luminance > 0.19 ? '#07112b' : 'white');
    root.style.setProperty('--edge', luminance > 0.63 ? '#66738c' : 'transparent');
    return () => {
      for (const prop of ['--filament', '--on-filament', '--edge']) root.style.removeProperty(prop);
    };
  }, [hex, luminance]);
}

// Recolor only warm filament pixels in the raster illustrations. Preserve neutral
// surfaces and highlights, including the metal reel, shadows and clear background.
export function PrintTint({ hex }: { hex: string }) {
  useAccent(hex);
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const shades = channels.map((c) => [0, c * 0.48, c, c + (1 - c) * 0.53, 1].join(' '));
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <filter id="bp-tint" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2 0 -2 0 -.13"
            result="warm"
          />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values=".37 .33 .30 0 0 .37 .33 .30 0 0 .37 .33 .30 0 0 0 0 0 1 0"
          />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={shades[0]} />
            <feFuncG type="table" tableValues={shades[1]} />
            <feFuncB type="table" tableValues={shades[2]} />
          </feComponentTransfer>
          <feComposite in2="warm" operator="in" />
          <feComposite in2="SourceGraphic" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}
