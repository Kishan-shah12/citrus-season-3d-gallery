import React, { useLayoutEffect, useRef } from 'react';
import { PRINTS, SHEET_H, SHEET_W } from '../data/prints';

export function applyCropToElement(
  el: HTMLElement,
  sheetUrl: string,
  printIndex: number,
  width?: number,
  height?: number
): void {
  const print = PRINTS[((printIndex % PRINTS.length) + PRINTS.length) % PRINTS.length];
  const { x, y, w, h } = print.crop;
  const W = width ?? el.clientWidth;
  const H = height ?? el.clientHeight;
  if (W <= 0 || H <= 0) return;

  const sx = W / w;
  const sy = H / h;

  el.style.backgroundImage = `url("${sheetUrl}")`;
  el.style.backgroundRepeat = 'no-repeat';
  el.style.backgroundSize = `${SHEET_W * sx}px ${SHEET_H * sy}px`;
  el.style.backgroundPosition = `${-x * sx}px ${-y * sy}px`;
}

interface PrintCropProps {
  printIndex: number;
  sheetUrl: string;
  className?: string;
  role?: string;
  ariaLabel?: string;
  innerRef?: React.RefObject<HTMLDivElement | null>;
}

export const PrintCrop: React.FC<PrintCropProps> = ({
  printIndex,
  sheetUrl,
  className = '',
  role = 'img',
  ariaLabel,
  innerRef,
}) => {
  const localRef = useRef<HTMLDivElement | null>(null);
  const elRef = innerRef ?? localRef;

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el || !sheetUrl) return;

    const recompute = () => {
      applyCropToElement(el, sheetUrl, printIndex);
    };

    recompute();

    const ro = new ResizeObserver(recompute);
    ro.observe(el);
    window.addEventListener('resize', recompute);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recompute);
    };
  }, [elRef, printIndex, sheetUrl]);

  const print = PRINTS[((printIndex % PRINTS.length) + PRINTS.length) % PRINTS.length];

  return (
    <div
      ref={elRef}
      className={className}
      role={role}
      aria-label={ariaLabel ?? `${print.title} by ${print.artist}`}
    />
  );
};
