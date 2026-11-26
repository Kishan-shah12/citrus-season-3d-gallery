import React from 'react';
import {
  CurrencyCode,
  PRINTS,
  formatPrice,
  formatSubtotal,
} from '../data/prints';
import { TrashIcon } from './Icons';
import { PrintCrop } from './PrintCrop';

export interface BagLineItem {
  key: string;
  printIndex: number;
  size: string;
  paper: string;
  signature: string;
  frame: string;
  qty: number;
  entering?: boolean;
}

interface BagDrawerProps {
  open: boolean;
  items: BagLineItem[];
  sheetUrl: string;
  currency: CurrencyCode;
  checkoutOrderId: string | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
  onResetCheckout: () => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  open,
  items,
  sheetUrl,
  currency,
  checkoutOrderId,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onResetCheckout,
}) => {
  const subtotalUsd = items.reduce((sum, item) => {
    const p = PRINTS[item.printIndex];
    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  return (
    <>
      <div
        className={`drawer-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`drawer ${open ? 'open' : ''}`}
        aria-hidden={!open}
        aria-label="Your bag"
      >
        <div className="drawer-head">
          <h2 className="drawer-title">YOUR BAG</h2>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close bag"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="drawer-body">
          {checkoutOrderId ? (
            <div className="drawer-empty" style={{ marginTop: '48px', textAlign: 'left' }}>
              <p
                style={{
                  fontFamily: 'var(--font-cond)',
                  fontSize: '20px',
                  color: 'var(--ink)',
                  margin: '0 0 8px',
                  letterSpacing: '0.04em',
                }}
              >
                ORDER RESERVED · {checkoutOrderId}
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-serif)',
                  textTransform: 'none',
                  letterSpacing: 0,
                  fontSize: '14px',
                  lineHeight: 1.55,
                  color: 'var(--ink-60)',
                  margin: '0 0 20px',
                }}
              >
                Thank you for collecting from Zestwell — Citrus Season. Your prints
                will be produced on archival paper and dispatched within 3–5
                working days.
              </p>
              <button
                type="button"
                className="chip selected"
                onClick={onResetCheckout}
              >
                Continue browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="drawer-empty">YOUR BAG IS EMPTY</p>
          ) : (
            items.map((item) => {
              const p = PRINTS[item.printIndex];
              if (!p) return null;
              return (
                <div
                  key={item.key}
                  className={`bag-item ${item.entering ? 'entering' : ''}`}
                >
                  <PrintCrop
                    printIndex={p.id}
                    sheetUrl={sheetUrl}
                    className="bag-thumb"
                  />
                  <div className="bag-info">
                    <div className="bag-item-title">{p.title}</div>
                    <div className="bag-item-artist">{p.artist}</div>
                    <div className="bag-item-size">{item.size}</div>
                    <div className="bag-item-controls">
                      <div className="bag-qty">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${p.title}`}
                          onClick={() => onUpdateQty(item.key, -1)}
                        >
                          −
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${p.title}`}
                          onClick={() => onUpdateQty(item.key, 1)}
                        >
                          +
                        </button>
                      </div>
                      <span className="bag-item-price">
                        {formatPrice(p.price * item.qty, currency)}
                      </span>
                      <button
                        type="button"
                        className="bag-trash"
                        aria-label={`Remove ${p.title} from bag`}
                        onClick={() => onRemoveItem(item.key)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="drawer-foot">
          <div className="subtotal-row">
            <span>Subtotal</span>
            <span className="subtotal-val">
              {formatSubtotal(subtotalUsd, currency)}
            </span>
          </div>
          <button
            type="button"
            className="checkout-btn"
            disabled={items.length === 0 || Boolean(checkoutOrderId)}
            onClick={onCheckout}
          >
            CHECKOUT →
          </button>
        </div>
      </aside>
    </>
  );
};
