import React, { useEffect, useRef, useState } from 'react';
import {
  ACCORDION_ITEMS,
  CurrencyCode,
  FRAME_OPTIONS,
  PAPER_OPTIONS,
  PRINTS,
  SIGNATURE_OPTIONS,
  SIZE_OPTIONS,
  formatPrice,
} from '../data/prints';
import { ScreenRect } from '../gallery/GalleryScene';
import { BookmarkIcon, CubeIcon } from './Icons';
import { PrintCrop } from './PrintCrop';

export interface SelectedPrintConfig {
  paper: (typeof PAPER_OPTIONS)[number];
  size: (typeof SIZE_OPTIONS)[number];
  signature: (typeof SIGNATURE_OPTIONS)[number];
  frame: (typeof FRAME_OPTIONS)[number]['id'];
  qty: number;
}

interface PrintPageProps {
  open: boolean;
  printIndex: number;
  sheetUrl: string;
  currency: CurrencyCode;
  imageVisible: boolean;
  detailsVisible: boolean;
  isBookmarked: boolean;
  pageRef: React.RefObject<HTMLElement | null>;
  pageImgRef: React.RefObject<HTMLDivElement | null>;
  onAddToBag: (printIndex: number, config: SelectedPrintConfig) => void;
  onSelectCollectionPrint: (printIndex: number, srcRect: ScreenRect) => void;
  onToggleBookmark: (printIndex: number) => void;
  onOpenRoomPreview: (
    printIndex: number,
    size: (typeof SIZE_OPTIONS)[number],
    frame: (typeof FRAME_OPTIONS)[number]['id']
  ) => void;
}

interface AccordionRowProps {
  title: string;
  body: string;
  isOpen: boolean;
  onToggle: () => void;
}

const AccordionRow: React.FC<AccordionRowProps> = ({
  title,
  body,
  isOpen,
  onToggle,
}) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number>(0);

  useEffect(() => {
    if (isOpen && innerRef.current) {
      setHeight(innerRef.current.scrollHeight);
    } else {
      setHeight(0);
    }
  }, [isOpen, body]);

  return (
    <div className={`acc-item ${isOpen ? 'open' : ''}`}>
      <button
        type="button"
        className="acc-trigger"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span>{title}</span>
        <span className="acc-plus" aria-hidden="true">
          +
        </span>
      </button>
      <div className="acc-panel" style={{ height: `${height}px` }}>
        <div ref={innerRef} className="acc-body">
          {body}
        </div>
      </div>
    </div>
  );
};

export const PrintPage: React.FC<PrintPageProps> = ({
  open,
  printIndex,
  sheetUrl,
  currency,
  imageVisible,
  detailsVisible,
  isBookmarked,
  pageRef,
  pageImgRef,
  onAddToBag,
  onSelectCollectionPrint,
  onToggleBookmark,
  onOpenRoomPreview,
}) => {
  const print = PRINTS[printIndex] ?? PRINTS[0];

  const [paper, setPaper] = useState<(typeof PAPER_OPTIONS)[number]>(
    PAPER_OPTIONS[0]
  );
  const [size, setSize] = useState<(typeof SIZE_OPTIONS)[number]>(
    SIZE_OPTIONS[0]
  );
  const [signature, setSignature] = useState<
    (typeof SIGNATURE_OPTIONS)[number]
  >(SIGNATURE_OPTIONS[0]);
  const [frame, setFrame] = useState<(typeof FRAME_OPTIONS)[number]['id']>(
    FRAME_OPTIONS[0].id
  );
  const [qty, setQty] = useState<number>(1);
  const [openAcc, setOpenAcc] = useState<Record<string, boolean>>({});

  // Reset quantity to 1 when switching prints
  useEffect(() => {
    setQty(1);
  }, [printIndex]);

  const collectionIndices = [0, 1, 2, 3].map(
    (offset) => (printIndex + offset) % PRINTS.length
  );

  const handleCardClick = (
    idx: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const artEl = e.currentTarget.querySelector('.print-card-art');
    const r = (artEl ?? e.currentTarget).getBoundingClientRect();
    onSelectCollectionPrint(idx, {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    });
  };

  return (
    <section
      id="page"
      ref={pageRef}
      className={open ? 'open' : ''}
      aria-hidden={!open}
      aria-label={`${print.title} print details`}
    >
      <div className="page-wrap">
        {/* Left Column */}
        <div className="page-left">
          <PrintCrop
            innerRef={pageImgRef}
            printIndex={print.id}
            sheetUrl={sheetUrl}
            className={`page-img-frame ${imageVisible ? '' : 'img-hidden'}`}
          />

          <div className={`page-meta-row ${detailsVisible ? 'revealed' : ''}`}>
            <span>1/1</span>

            <button
              type="button"
              className="page-meta-btn"
              onClick={() => onOpenRoomPreview(print.id, size, frame)}
            >
              <CubeIcon />
              <span>View in room</span>
            </button>

            <button
              type="button"
              className="page-meta-btn"
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark print'}
              aria-pressed={isBookmarked}
              onClick={() => onToggleBookmark(print.id)}
            >
              <BookmarkIcon filled={isBookmarked} />
            </button>
          </div>
        </div>

        {/* Right Column */}
        <div className={`page-right ${detailsVisible ? 'revealed' : ''}`}>
          <h2 className="page-title">{print.title}</h2>
          <p className="page-artist">{print.artist}</p>
          <p className="page-desc">{print.description}</p>
          <p className="page-price">{formatPrice(print.price, currency, true)}</p>
          <p className="page-tax">
            Prices include VAT. Shipping calculated at checkout.
          </p>

          <div className="option-groups">
            {/* Paper */}
            <div>
              <div className="option-label">
                <span>PAPER</span>
                <span className="option-label-val">{paper}</span>
              </div>
              <div className="chip-row" role="radiogroup" aria-label="Paper">
                {PAPER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={paper === opt}
                    className={`chip ${paper === opt ? 'selected' : ''}`}
                    onClick={() => setPaper(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div>
              <div className="option-label">
                <span>SIZE</span>
                <span className="option-label-val">{size}</span>
              </div>
              <div className="chip-row" role="radiogroup" aria-label="Size">
                {SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={size === opt}
                    className={`chip ${size === opt ? 'selected' : ''}`}
                    onClick={() => setSize(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Signature */}
            <div>
              <div className="option-label">
                <span>SIGNATURE</span>
                <span className="option-label-val">{signature}</span>
              </div>
              <div
                className="chip-row"
                role="radiogroup"
                aria-label="Signature"
              >
                {SIGNATURE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={signature === opt}
                    className={`chip ${signature === opt ? 'selected' : ''}`}
                    onClick={() => setSignature(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Frame */}
            <div>
              <div className="option-label">
                <span>FRAME</span>
                <span className="option-label-val">{frame}</span>
              </div>
              <div
                className="frame-chip-row"
                role="radiogroup"
                aria-label="Frame"
              >
                {FRAME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={frame === opt.id}
                    className={`frame-chip ${frame === opt.id ? 'selected' : ''}`}
                    onClick={() => setFrame(opt.id)}
                  >
                    <PrintCrop
                      printIndex={print.id}
                      sheetUrl={sheetUrl}
                      className={`frame-thumb-wrap ${
                        opt.style === 'wood'
                          ? 'frame-wood'
                          : opt.style === 'dark'
                          ? 'frame-dark'
                          : ''
                      }`}
                    />
                    <span className="frame-chip-label">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Buy row */}
          <div className="buy-row">
            <div className="qty-box" aria-label="Quantity">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= 9}
                onClick={() => setQty((q) => Math.min(9, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="add-btn"
              onClick={() =>
                onAddToBag(print.id, { paper, size, signature, frame, qty })
              }
            >
              ADD TO BAG
            </button>
          </div>

          {/* Accordions */}
          <div className="accordion">
            {ACCORDION_ITEMS.map((item) => (
              <AccordionRow
                key={item.id}
                title={item.title}
                body={item.body}
                isOpen={Boolean(openAcc[item.id])}
                onToggle={() =>
                  setOpenAcc((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                }
              />
            ))}
          </div>
        </div>
      </div>

      {/* Collection band */}
      <div className={`collection-band ${detailsVisible ? 'revealed' : ''}`}>
        <h3 className="collection-heading">GET THE COLLECTION</h3>
        <div className="collection-row">
          {collectionIndices.map((idx) => {
            const p = PRINTS[idx];
            return (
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
            );
          })}
        </div>
      </div>
    </section>
  );
};
