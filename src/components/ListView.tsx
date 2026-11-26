import React from 'react';
import { CurrencyCode, PRINTS, formatPrice } from '../data/prints';
import { ScreenRect } from '../gallery/GalleryScene';
import { PrintCrop } from './PrintCrop';

interface ListViewProps {
  open: boolean;
  sheetUrl: string;
  currency: CurrencyCode;
  onlySaved: boolean;
  savedIds: number[];
  onClearSavedFilter: () => void;
  onSelectPrint: (printIndex: number, srcRect: ScreenRect) => void;
  onBackToGallery: () => void;
}

export const ListView: React.FC<ListViewProps> = ({
  open,
  sheetUrl,
  currency,
  onlySaved,
  savedIds,
  onClearSavedFilter,
  onSelectPrint,
  onBackToGallery,
}) => {
  const visiblePrints = onlySaved
    ? PRINTS.filter((p) => savedIds.includes(p.id))
    : PRINTS;

  const handleCardClick = (
    idx: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const artEl = e.currentTarget.querySelector('.print-card-art');
    const r = (artEl ?? e.currentTarget).getBoundingClientRect();
    onSelectPrint(idx, {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    });
  };

  return (
    <section
      id="list"
      className={open ? 'open' : ''}
      aria-hidden={!open}
      aria-label="Citrus Season — All Prints"
    >
      <div className="list-header">
        <h2 className="list-title">
          {onlySaved ? 'CITRUS SEASON — SAVED PRINTS' : 'CITRUS SEASON — ALL PRINTS'}
        </h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {onlySaved && (
            <button
              type="button"
              className="chip"
              onClick={onClearSavedFilter}
            >
              Show all prints
            </button>
          )}
          <div className="toggle" style={{ position: 'static' }}>
            <button type="button" onClick={onBackToGallery}>
              GALLERY
            </button>
            <button type="button" className="active">
              LIST
            </button>
          </div>
        </div>
      </div>

      {visiblePrints.length === 0 ? (
        <div style={{ padding: '48px 0' }}>
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--ink-60)',
              marginBottom: '16px',
            }}
          >
            No saved prints yet. Bookmark any print to collect it here.
          </p>
          <button
            type="button"
            className="chip selected"
            onClick={onClearSavedFilter}
          >
            View all 9 prints
          </button>
        </div>
      ) : (
        <div className="list-grid">
          {visiblePrints.map((p) => (
            <button
              key={p.id}
              type="button"
              className="print-card"
              onClick={(e) => handleCardClick(p.id, e)}
            >
              <PrintCrop
                printIndex={p.id}
                sheetUrl={sheetUrl}
                className="print-card-art"
              />
              <span className="print-card-title">{p.title}</span>
              <span className="print-card-artist">{p.artist}</span>
              <span className="print-card-price">
                {formatPrice(p.price, currency)}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
