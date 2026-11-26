import React, { useEffect, useRef, useState } from 'react';
import {
  CurrencyCode,
  FRAME_OPTIONS,
  PRINTS,
  SIZE_OPTIONS,
  formatPrice,
} from '../data/prints';
import { ScreenRect } from '../gallery/GalleryScene';
import { PrintCrop } from './PrintCrop';

export type InfoModalTopic = 'info' | 'auctions' | 'help' | 'account' | null;

interface SearchModalProps {
  open: boolean;
  sheetUrl: string;
  currency: CurrencyCode;
  onClose: () => void;
  onSelectPrint: (printIndex: number, srcRect: ScreenRect) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  sheetUrl,
  currency,
  onClose,
  onSelectPrint,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = PRINTS.filter(
    (p) =>
      !trimmed ||
      p.title.toLowerCase().includes(trimmed) ||
      p.artist.toLowerCase().includes(trimmed) ||
      String(p.year).includes(trimmed) ||
      p.description.toLowerCase().includes(trimmed)
  );

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Search Citrus Season prints"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Search Collection</h2>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close search"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <input
          ref={inputRef}
          type="search"
          className="search-input"
          placeholder="Search by title, artist, or year…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="search-results">
          {matches.length === 0 ? (
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: 'var(--ink-60)',
                margin: '12px 0',
              }}
            >
              No matching prints found.
            </p>
          ) : (
            matches.map((p) => (
              <button
                key={p.id}
                type="button"
                className="search-result-item"
                onClick={(e) => {
                  const thumb = e.currentTarget.querySelector('.search-thumb');
                  const r = (thumb ?? e.currentTarget).getBoundingClientRect();
                  onClose();
                  onSelectPrint(p.id, {
                    left: r.left,
                    top: r.top,
                    width: r.width,
                    height: r.height,
                  });
                }}
              >
                <PrintCrop
                  printIndex={p.id}
                  sheetUrl={sheetUrl}
                  className="search-thumb bag-thumb"
                />
                <div style={{ flex: 1 }}>
                  <div className="bag-item-title">{p.title}</div>
                  <div className="bag-item-artist">
                    {p.artist} · {p.year}
                  </div>
                </div>
                <span className="bag-item-price">
                  {formatPrice(p.price, currency)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface RoomPreviewModalProps {
  preview: {
    printIndex: number;
    size: (typeof SIZE_OPTIONS)[number];
    frame: (typeof FRAME_OPTIONS)[number]['id'];
  } | null;
  sheetUrl: string;
  onClose: () => void;
}

export const RoomPreviewModal: React.FC<RoomPreviewModalProps> = ({
  preview,
  sheetUrl,
  onClose,
}) => {
  if (!preview) return null;
  const print = PRINTS[preview.printIndex] ?? PRINTS[0];

  const sizeClass = preview.size.includes('A0')
    ? 'size-a0'
    : preview.size.includes('A1')
    ? 'size-a1'
    : preview.size.includes('A2')
    ? 'size-a2'
    : '';

  const frameClass =
    preview.frame === 'Classic Frame'
      ? 'frame-wood'
      : preview.frame === 'Framed Canvas'
      ? 'frame-dark'
      : '';

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`View ${print.title} in room`}
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{ width: 'min(720px, 94vw)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>View in Room</h2>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close room preview"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="room-preview-stage">
          <PrintCrop
            printIndex={print.id}
            sheetUrl={sheetUrl}
            className={`room-preview-frame ${sizeClass} ${frameClass}`}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--ink-60)',
          }}
        >
          <span>
            {print.title} — {print.artist}
          </span>
          <span>
            {preview.size} · {preview.frame}
          </span>
        </div>
      </div>
    </div>
  );
};

interface InfoModalProps {
  topic: InfoModalTopic;
  savedCount: number;
  bagCount: number;
  onClose: () => void;
  onOpenList: () => void;
  onOpenSaved: () => void;
  onOpenBag: () => void;
}

const TOPIC_COPY: Record<
  Exclude<InfoModalTopic, null>,
  { heading: string; lead: string; paragraphs: string[] }
> = {
  info: {
    heading: 'About Zestwell',
    lead: 'Citrus Season · Nine Archival Gouache Editions',
    paragraphs: [
      'Zestwell is a print studio and curved digital gallery showcasing luminous still-life works in flat gouache tones.',
      'Each print in Citrus Season is produced to order on archival matte stock, cotton rag, or 100% recycled post-consumer fibre, available unframed or finished in oak and matte black studio frames.',
    ],
  },
  auctions: {
    heading: 'Studio Auctions',
    lead: 'Seasonal Signed Artist Proofs',
    paragraphs: [
      'Signed and numbered artist proofs from the Citrus Season artists open quarterly for collectors.',
      'Explore the full nine-print edition in the gallery or list view, and bookmark works to keep track of editions you love.',
    ],
  },
  help: {
    heading: 'Collector Help',
    lead: 'Shipping, Framing & Returns',
    paragraphs: [
      'Unframed prints ship rolled in protective archival tubes within 3–5 working days. Framed editions ship flat in reinforced gallery cartons within 7–10 working days.',
      'Unframed prints may be returned within 30 days in their original tube. Signed editions are final sale.',
    ],
  },
  account: {
    heading: 'Collector Pass',
    lead: 'Your Local Session Overview',
    paragraphs: [
      'No account sign-in is required to browse Citrus Season, save favorite prints, or assemble your bag.',
      'Use your bookmarks and bag drawer at any time to compare sizes, papers, and frames across the nine works.',
    ],
  },
};

export const InfoModal: React.FC<InfoModalProps> = ({
  topic,
  savedCount,
  bagCount,
  onClose,
  onOpenList,
  onOpenSaved,
  onOpenBag,
}) => {
  if (!topic) return null;
  const content = TOPIC_COPY[topic];

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={content.heading}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{content.heading}</h2>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--ink-60)',
          }}
        >
          {content.lead}
        </div>
        {content.paragraphs.map((text, idx) => (
          <p
            key={idx}
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: '15px',
              lineHeight: 1.6,
              color: 'var(--ink)',
            }}
          >
            {text}
          </p>
        ))}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
          {topic === 'account' ? (
            <>
              <button
                type="button"
                className="chip selected"
                onClick={() => {
                  onClose();
                  onOpenSaved();
                }}
              >
                Saved prints ({savedCount})
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  onClose();
                  onOpenBag();
                }}
              >
                Open bag ({bagCount})
              </button>
            </>
          ) : (
            <button
              type="button"
              className="chip selected"
              onClick={() => {
                onClose();
                onOpenList();
              }}
            >
              Browse Citrus Season →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
