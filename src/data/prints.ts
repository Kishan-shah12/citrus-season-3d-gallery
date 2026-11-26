export const SHEET_W = 1744;
export const SHEET_H = 2336;

export const SHEET_PROXY_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261120_071134_02d2d6ba-ed91-4c3f-87c4-1354b61b5882.png&w=1744&q=85';

export const SHEET_DIRECT_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261120_071134_02d2d6ba-ed91-4c3f-87c4-1354b61b5882.png';

const COL_BOUNDS: readonly [number, number][] = [
  [0, 575],
  [585, 1158],
  [1168, 1743],
];

const ROW_BOUNDS: readonly [number, number][] = [
  [0, 769],
  [779, 1545],
  [1555, 2335],
];

const GUTTER_INSET = 6;

export interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PrintItem {
  id: number;
  title: string;
  artist: string;
  year: number;
  price: number;
  description: string;
  crop: CropBox;
}

const DESC_SUFFIX =
  ', painted in flat gouache tones. Printed on archival paper with a soft matte finish.';

export function getPrintCrop(index: number): CropBox {
  const safeIndex = ((index % 9) + 9) % 9;
  const col = safeIndex % 3;
  const row = Math.floor(safeIndex / 3);
  const [colStart, colEnd] = COL_BOUNDS[col];
  const [rowStart, rowEnd] = ROW_BOUNDS[row];
  return {
    x: colStart + GUTTER_INSET,
    y: rowStart + GUTTER_INSET,
    w: colEnd - colStart - GUTTER_INSET * 2,
    h: rowEnd - rowStart - GUTTER_INSET * 2,
  };
}

const RAW_PRINTS: ReadonlyArray<{
  title: string;
  artist: string;
  year: number;
  price: number;
  descStart: string;
}> = [
  {
    title: 'Lemons on Gingham',
    artist: 'Tova Lindqvist',
    year: 2024,
    price: 60,
    descStart: 'A sunny tabletop of lemons, a striped jug and blue gingham',
  },
  {
    title: 'Oranges & Stripe',
    artist: 'Elise Marten',
    year: 2024,
    price: 60,
    descStart: 'A striped bowl heaped with oranges on a candy-stripe cloth',
  },
  {
    title: 'Pink Blooms',
    artist: 'Soren Vale',
    year: 2023,
    price: 55,
    descStart: 'Pink garden flowers in a cobalt striped jug against warm yellow',
  },
  {
    title: 'Citrus Jug',
    artist: 'Nora Feldt',
    year: 2024,
    price: 60,
    descStart: 'Leafy lemon branches in a striped jug on a sunlit table',
  },
  {
    title: 'Teacup & Lemon',
    artist: 'Ada Kerrow',
    year: 2023,
    price: 50,
    descStart: 'A blue-patterned teacup with a slice of lemon, all morning light',
  },
  {
    title: 'Blood Orange Bowl',
    artist: 'Pim Halden',
    year: 2024,
    price: 60,
    descStart: 'Halved blood oranges glowing in a white bowl on deep blue',
  },
  {
    title: 'Lemon Tree, Window',
    artist: 'Ines Morrow',
    year: 2022,
    price: 65,
    descStart: 'A potted lemon tree by an open window on a gingham table',
  },
  {
    title: 'Grapefruit Halves',
    artist: 'Juno Basset',
    year: 2024,
    price: 55,
    descStart: 'Pink grapefruit halves on a hand-painted checked plate',
  },
  {
    title: 'Daisies in Stripes',
    artist: 'Wren Calloway',
    year: 2023,
    price: 55,
    descStart: 'White daisies in a tall striped pitcher against blush pink',
  },
];

export const PRINTS: readonly PrintItem[] = RAW_PRINTS.map((p, id) => ({
  id,
  title: p.title,
  artist: p.artist,
  year: p.year,
  price: p.price,
  description: `${p.descStart}${DESC_SUFFIX}`,
  crop: getPrintCrop(id),
}));

export const PAPER_OPTIONS = [
  'Art Paper',
  'Fine Art Paper',
  'Recycled Paper',
] as const;

export const SIZE_OPTIONS = [
  '11.7 × 16.5" (A3)',
  '16.5 × 23.4" (A2)',
  '23.4 × 33.1" (A1)',
  '33.1 × 46.8" (A0)',
] as const;

export const SIGNATURE_OPTIONS = ['Unsigned', 'Signed and Numbered'] as const;

export const FRAME_OPTIONS = [
  { id: 'Unframed', label: 'Unframed', style: 'none' as const },
  { id: 'Classic Frame', label: 'Classic Frame', style: 'wood' as const },
  { id: 'Framed Canvas', label: 'Framed Canvas', style: 'dark' as const },
] as const;

export const ACCORDION_ITEMS = [
  {
    id: 'paper',
    title: 'Paper & Sizes',
    body: 'Art Paper is a smooth 200 gsm matte stock. Fine Art Paper is a 310 gsm cotton rag with a soft texture. Recycled Paper is 100% post-consumer fibre.',
  },
  {
    id: 'delivery',
    title: 'Delivery Info',
    body: 'Prints are made to order and ship rolled in a tube within 3–5 working days. Framed pieces ship flat within 7–10 working days.',
  },
  {
    id: 'returns',
    title: 'Returns Policy',
    body: 'Unframed prints can be returned within 30 days in their original tube. Signed editions are final sale.',
  },
] as const;

export type CurrencyCode = 'USD' | 'EUR' | 'GBP';

export const CURRENCIES: Record<
  CurrencyCode,
  { symbol: string; rate: number; label: string }
> = {
  USD: { symbol: '$', rate: 1, label: 'USD' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP' },
};

export function formatPrice(
  usdAmount: number,
  currency: CurrencyCode,
  spaced = false
): string {
  const { symbol, rate } = CURRENCIES[currency];
  const converted = Math.round(usdAmount * rate);
  return spaced
    ? `${symbol} ${converted.toFixed(2)}`
    : `${symbol}${converted}`;
}

export function formatSubtotal(usdAmount: number, currency: CurrencyCode): string {
  const { symbol, rate } = CURRENCIES[currency];
  const converted = Math.round(usdAmount * rate);
  return `${symbol} ${converted.toFixed(2)}`;
}

export const SMALL_SCREEN_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

export function isSmallScreen(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(SMALL_SCREEN_QUERY).matches;
}

export function isPortraitSmallScreen(): boolean {
  if (typeof window === 'undefined') return false;
  return isSmallScreen() && window.innerHeight > window.innerWidth;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Generates an emergency procedural gouache sheet (1744 x 2336) ONLY if both
 * the Higgs proxy URL and the direct CloudFront URL fail to load (e.g. offline).
 */
export function createFallbackSheetDataUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);

  const palettes: Array<[string, string, string, string]> = [
    ['#FCEB93', '#4A78B8', '#F2C94C', '#4F7A4D'],
    ['#F8D5D2', '#E86A33', '#F7B267', '#2E5C9A'],
    ['#FBE46D', '#E87EA1', '#2B59A2', '#528258'],
    ['#F4E6C3', '#F2C94C', '#3E6B48', '#C87843'],
    ['#E8F0F8', '#3B6BA5', '#F7D046', '#F8E3C4'],
    ['#27406D', '#D94B38', '#FFF7E8', '#E98A3E'],
    ['#F9EFE0', '#7BA8CE', '#F2CA46', '#467346'],
    ['#F7D9D7', '#F27C82', '#3A3550', '#FCEB93'],
    ['#F7D2D1', '#FFF9EC', '#426FA8', '#528055'],
  ];

  PRINTS.forEach((print, idx) => {
    const { x, y, w, h } = print.crop;
    const [bg, accent, fruit, leaf] = palettes[idx % palettes.length];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 6, y - 6, w + 12, h + 12);
    ctx.clip();

    ctx.fillStyle = bg;
    ctx.fillRect(x - 6, y - 6, w + 12, h + 12);

    // Subtle tabletop band
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x, y + h * 0.64, w, h * 0.38);
    ctx.globalAlpha = 1;

    // Stylized vessel / bowl
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.62, w * 0.24, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Citrus / botanical forms
    ctx.fillStyle = fruit;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(
        x + w * (0.34 + k * 0.16),
        y + h * (0.44 + (k % 2) * 0.08),
        w * 0.12,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.36, y + h * 0.32, w * 0.12, h * 0.04, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.64, y + h * 0.3, w * 0.12, h * 0.04, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  return canvas.toDataURL('image/webp', 0.88);
}

/**
 * Loads the artwork sheet image with crossOrigin="anonymous" via the proxy URL,
 * with graceful fallback to the direct URL and finally a procedural canvas sheet.
 */
export function loadArtworkSheet(): Promise<{
  image: HTMLImageElement;
  resolvedUrl: string;
}> {
  const tryLoad = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${url}`));
      img.src = url;
    });

  return tryLoad(SHEET_PROXY_URL)
    .then((image) => ({ image, resolvedUrl: SHEET_PROXY_URL }))
    .catch(() =>
      tryLoad(SHEET_DIRECT_URL)
        .then((image) => ({ image, resolvedUrl: SHEET_DIRECT_URL }))
        .catch(() => {
          const fallbackUrl = createFallbackSheetDataUrl();
          return tryLoad(fallbackUrl).then((image) => ({
            image,
            resolvedUrl: fallbackUrl,
          }));
        })
    );
}
