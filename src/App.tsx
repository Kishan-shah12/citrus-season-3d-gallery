import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BagDrawer, BagLineItem } from './components/BagDrawer';
import {
  AccountIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BagIcon,
  ChevronDownIcon,
  HeartIcon,
  MagnifierIcon,
} from './components/Icons';
import { ListView } from './components/ListView';
import { applyCropToElement } from './components/PrintCrop';
import { PrintPage, SelectedPrintConfig } from './components/PrintPage';
import {
  InfoModal,
  InfoModalTopic,
  RoomPreviewModal,
  SearchModal,
} from './components/UtilityModals';
import {
  CurrencyCode,
  FRAME_OPTIONS,
  SHEET_PROXY_URL,
  SIZE_OPTIONS,
  isSmallScreen,
  loadArtworkSheet,
  prefersReducedMotion,
} from './data/prints';
import { GalleryScene, ScreenRect } from './gallery/GalleryScene';

type ViewMode = 'gallery' | 'page' | 'list';

const CURRENCY_ORDER: CurrencyCode[] = ['USD', 'EUR', 'GBP'];

export default function App() {
  const galleryMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GalleryScene | null>(null);
  const pageRef = useRef<HTMLElement | null>(null);
  const pageImgRef = useRef<HTMLDivElement | null>(null);
  const activeFlyerRef = useRef<HTMLDivElement | null>(null);
  const detailsTimerRef = useRef<number | null>(null);

  const [sheetUrl, setSheetUrl] = useState<string>(SHEET_PROXY_URL);
  const [introStarted, setIntroStarted] = useState<boolean>(() =>
    prefersReducedMotion()
  );

  const [view, setView] = useState<ViewMode>('gallery');
  const [activePrintIndex, setActivePrintIndex] = useState<number>(0);
  const [lastPrintIndex, setLastPrintIndex] = useState<number | null>(null);

  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isHoveringPrint, setIsHoveringPrint] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [smallNow, setSmallNow] = useState<boolean>(() => isSmallScreen());

  useEffect(() => {
    const mq = window.matchMedia(
      '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)'
    );
    const update = () => setSmallNow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const [pillState, setPillState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    printIndex: number | null;
  }>({ visible: false, x: 0, y: 0, printIndex: null });

  const [pageImageVisible, setPageImageVisible] = useState<boolean>(true);
  const [detailsVisible, setDetailsVisible] = useState<boolean>(false);

  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [bagItems, setBagItems] = useState<BagLineItem[]>([]);
  const [checkoutOrderId, setCheckoutOrderId] = useState<string | null>(null);

  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [onlySavedInList, setOnlySavedInList] = useState<boolean>(false);

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [infoTopic, setInfoTopic] = useState<InfoModalTopic>(null);
  const [roomPreview, setRoomPreview] = useState<{
    printIndex: number;
    size: (typeof SIZE_OPTIONS)[number];
    frame: (typeof FRAME_OPTIONS)[number]['id'];
  } | null>(null);

  // Refs synced with latest state for stable callbacks inside Three.js
  const sheetUrlRef = useRef(sheetUrl);
  sheetUrlRef.current = sheetUrl;
  const viewRef = useRef(view);
  viewRef.current = view;

  const clearFlyerAndTimers = useCallback(() => {
    if (detailsTimerRef.current !== null) {
      window.clearTimeout(detailsTimerRef.current);
      detailsTimerRef.current = null;
    }
    if (activeFlyerRef.current) {
      activeFlyerRef.current.remove();
      activeFlyerRef.current = null;
    }
  }, []);

  const openPrintWithFlyer = useCallback(
    (
      printIndex: number,
      srcRect: ScreenRect,
      options?: { smoothScroll?: boolean }
    ) => {
      clearFlyerAndTimers();

      const reduced = prefersReducedMotion();
      setActivePrintIndex(printIndex);
      setLastPrintIndex(printIndex);
      setView('page');
      setOnlySavedInList(false);

      if (pageRef.current) {
        if (options?.smoothScroll && !reduced) {
          pageRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          pageRef.current.scrollTop = 0;
        }
      }

      if (reduced) {
        setPageImageVisible(true);
        setDetailsVisible(true);
        return;
      }

      setPageImageVisible(false);
      setDetailsVisible(false);

      // Wait a frame so #page layout & scroll position settle before measuring target
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const targetEl = pageImgRef.current;
          if (!targetEl) {
            setPageImageVisible(true);
            setDetailsVisible(true);
            return;
          }

          const targetRect = targetEl.getBoundingClientRect();
          if (
            targetRect.width <= 0 ||
            targetRect.height <= 0 ||
            srcRect.width <= 0 ||
            srcRect.height <= 0
          ) {
            setPageImageVisible(true);
            setDetailsVisible(true);
            return;
          }

          const flyer = document.createElement('div');
          flyer.className = 'print-flyer';
          flyer.style.left = `${targetRect.left}px`;
          flyer.style.top = `${targetRect.top}px`;
          flyer.style.width = `${targetRect.width}px`;
          flyer.style.height = `${targetRect.height}px`;
          applyCropToElement(
            flyer,
            sheetUrlRef.current,
            printIndex,
            targetRect.width,
            targetRect.height
          );
          document.body.appendChild(flyer);
          activeFlyerRef.current = flyer;

          const dx = srcRect.left - targetRect.left;
          const dy = srcRect.top - targetRect.top;
          const sx = srcRect.width / targetRect.width;
          const sy = srcRect.height / targetRect.height;

          const anim = flyer.animate(
            [
              {
                transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
              },
              {
                transform: 'translate(0px, 0px) scale(1, 1)',
              },
            ],
            {
              duration: 300,
              easing: 'cubic-bezier(.25, .75, .25, 1)',
              fill: 'forwards',
            }
          );

          const finishFlyer = () => {
            if (activeFlyerRef.current === flyer) {
              flyer.remove();
              activeFlyerRef.current = null;
            }
            setPageImageVisible(true);
          };

          anim.onfinish = finishFlyer;
          anim.oncancel = finishFlyer;
        });
      });

      detailsTimerRef.current = window.setTimeout(() => {
        setDetailsVisible(true);
        detailsTimerRef.current = null;
      }, 1000);
    },
    [clearFlyerAndTimers]
  );

  // Mount Three.js scene once and run synchronized opening sequence
  useEffect(() => {
    const mount = galleryMountRef.current;
    if (!mount) return;

    let cancelled = false;
    let introTriggered = false;

    const scene = new GalleryScene(mount, {
      onFocusChange: (slot) => {
        setIsFocused(slot !== null);
        if (slot) {
          setLastPrintIndex(slot.printIndex);
        }
      },
      onOpenPrint: (printIndex, rect) => {
        openPrintWithFlyer(printIndex, rect);
      },
      onPillUpdate: (visible, x, y, printIndex) => {
        setPillState({ visible, x, y, printIndex });
      },
      onHoverChange: (hovering) => {
        setIsHoveringPrint(hovering);
      },
      onDragChange: (dragging) => {
        setIsDragging(dragging);
      },
    });

    sceneRef.current = scene;

    const triggerIntro = () => {
      if (cancelled || introTriggered) return;
      introTriggered = true;
      setIntroStarted(true);
      scene.startIntro();
    };

    // 4s failsafe
    const failsafeTimer = window.setTimeout(triggerIntro, 4000);

    const sheetPromise = loadArtworkSheet().then(({ image, resolvedUrl }) => {
      if (cancelled) return;
      setSheetUrl(resolvedUrl);
      scene.setArtworkImage(image);
    });

    const fontsPromise =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.then(() => {
            if (!cancelled) {
              scene.refreshLabels();
            }
          })
        : Promise.resolve();

    Promise.all([sheetPromise, fontsPromise]).finally(() => {
      window.clearTimeout(failsafeTimer);
      triggerIntro();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
      clearFlyerAndTimers();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [clearFlyerAndTimers, openPrintWithFlyer]);

  // Pause 3D interaction & render when covered by page/list/modals
  useEffect(() => {
    const paused =
      view !== 'gallery' ||
      bagOpen ||
      searchOpen ||
      infoTopic !== null ||
      roomPreview !== null;
    sceneRef.current?.setPaused(paused);
  }, [view, bagOpen, searchOpen, infoTopic, roomPreview]);

  const returnToGallery = useCallback(() => {
    clearFlyerAndTimers();
    const wasOverlay = viewRef.current !== 'gallery';
    setView('gallery');
    setOnlySavedInList(false);

    if (wasOverlay && lastPrintIndex !== null) {
      sceneRef.current?.focusNearestOuterPrint(lastPrintIndex);
    } else if (!wasOverlay && sceneRef.current?.isFocused()) {
      sceneRef.current.stepBack();
    }
  }, [clearFlyerAndTimers, lastPrintIndex]);

  const openList = useCallback(
    (savedOnly = false) => {
      clearFlyerAndTimers();
      setOnlySavedInList(savedOnly);
      setView('list');
    },
    [clearFlyerAndTimers]
  );

  // Global keyboard shortcuts (arrows, Esc, Cmd/Ctrl+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (roomPreview) {
          setRoomPreview(null);
        } else if (searchOpen) {
          setSearchOpen(false);
        } else if (infoTopic) {
          setInfoTopic(null);
        } else if (bagOpen) {
          setBagOpen(false);
        } else if (view !== 'gallery') {
          returnToGallery();
        } else if (sceneRef.current?.isFocused()) {
          sceneRef.current.stepBack();
        }
        return;
      }

      // Ignore navigation keys when typing in search or overlay is open
      if (
        view !== 'gallery' ||
        bagOpen ||
        searchOpen ||
        infoTopic !== null ||
        roomPreview !== null
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        sceneRef.current?.stepArrow(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        sceneRef.current?.stepArrow(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bagOpen, infoTopic, returnToGallery, roomPreview, searchOpen, view]);

  const handleAddToBag = useCallback(
    (printIndex: number, config: SelectedPrintConfig) => {
      setCheckoutOrderId(null);
      const lineKey = `${printIndex}__${config.size}`;
      const reduced = prefersReducedMotion();

      setBagItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.key === lineKey);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            paper: config.paper,
            signature: config.signature,
            frame: config.frame,
            qty: Math.min(99, updated[existingIndex].qty + config.qty),
            entering: !reduced,
          };
          return updated;
        }
        return [
          ...prev,
          {
            key: lineKey,
            printIndex,
            size: config.size,
            paper: config.paper,
            signature: config.signature,
            frame: config.frame,
            qty: config.qty,
            entering: !reduced,
          },
        ];
      });

      setBagOpen(true);

      if (!reduced) {
        window.setTimeout(() => {
          setBagItems((prev) =>
            prev.map((item) =>
              item.key === lineKey ? { ...item, entering: false } : item
            )
          );
        }, 750);
      }
    },
    []
  );

  const handleUpdateBagQty = useCallback((key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, qty: Math.min(99, item.qty + delta) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const handleRemoveBagItem = useCallback((key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleCheckout = useCallback(() => {
    const orderNum = `ZW-${Math.floor(100000 + Math.random() * 900000)}`;
    setCheckoutOrderId(orderNum);
    setBagItems([]);
  }, []);

  const handleToggleBookmark = useCallback((printIndex: number) => {
    setSavedIds((prev) =>
      prev.includes(printIndex)
        ? prev.filter((id) => id !== printIndex)
        : [...prev, printIndex]
    );
  }, []);

  const cycleCurrency = useCallback(() => {
    setCurrency((prev) => {
      const idx = CURRENCY_ORDER.indexOf(prev);
      return CURRENCY_ORDER[(idx + 1) % CURRENCY_ORDER.length];
    });
  }, []);

  const totalBagCount = bagItems.reduce((sum, item) => sum + item.qty, 0);
  const navSolid = view !== 'gallery';
  const guiHidden = view !== 'gallery';

  return (
    <div className={introStarted ? 'intro-ready' : ''}>
      {/* 1. NAV */}
      <header className={`nav ${navSolid ? 'solid' : ''}`}>
        <button
          type="button"
          className="nav-logo nav-intro-item"
          style={{ '--i': 5 } as React.CSSProperties}
          onClick={returnToGallery}
        >
          Zestwell
        </button>

        <nav
          className="nav-links nav-intro-item"
          style={{ '--i': 6 } as React.CSSProperties}
          aria-label="Primary navigation"
        >
          <button
            type="button"
            className={view === 'gallery' ? 'active' : ''}
            onClick={returnToGallery}
          >
            Index
          </button>
          <button
            type="button"
            className={view === 'list' && !onlySavedInList ? 'active' : ''}
            onClick={() => openList(false)}
          >
            Shop
          </button>
          <button type="button" onClick={() => setInfoTopic('info')}>
            Info
          </button>
          <button type="button" onClick={() => setInfoTopic('auctions')}>
            Auctions
          </button>
          <button type="button" onClick={() => setInfoTopic('help')}>
            Help
          </button>
        </nav>

        <div
          className="nav-right nav-intro-item"
          style={{ '--i': 7 } as React.CSSProperties}
        >
          <button
            type="button"
            className="search-pill"
            aria-label="Search collection"
            onClick={() => setSearchOpen(true)}
          >
            <MagnifierIcon />
            <span className="search-placeholder">Search…</span>
            <kbd>⌘K</kbd>
          </button>

          <button
            type="button"
            className="currency-pill"
            aria-label={`Change currency, currently ${currency}`}
            onClick={cycleCurrency}
          >
            <span>{currency}</span>
            <ChevronDownIcon />
          </button>

          <button
            type="button"
            className="nav-icon-btn nav-account-btn"
            aria-label="Collector info"
            onClick={() => setInfoTopic('account')}
          >
            <AccountIcon />
          </button>

          <button
            type="button"
            className="nav-icon-btn nav-heart-btn"
            aria-label={`Saved prints (${savedIds.length})`}
            onClick={() => openList(true)}
          >
            <HeartIcon filled={savedIds.length > 0} />
            {savedIds.length > 0 && (
              <span className="heart-dot-count">{savedIds.length}</span>
            )}
          </button>

          <button
            type="button"
            className="nav-icon-btn nav-bag-btn"
            aria-label={`Your bag (${totalBagCount} items)`}
            onClick={() => setBagOpen(true)}
          >
            <BagIcon />
            {totalBagCount > 0 && (
              <span className="bag-badge">{totalBagCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* 2. GALLERY */}
      <main
        id="gallery"
        className={`${isDragging ? 'dragging' : ''} ${
          isHoveringPrint && !isDragging ? 'hovering' : ''
        }`}
        aria-label="Zestwell Citrus Season 3D Gallery"
      >
        <div ref={galleryMountRef} className="gallery-mount" />
        <div id="veil" className={introStarted ? 'hidden-veil' : ''} />
      </main>

      {/* 3. GALLERY UI (.gui) */}
      <div className={`gui ${guiHidden ? 'is-hidden' : ''}`}>
        <div className="arrows">
          <button
            type="button"
            className="arrow-btn"
            aria-label="Previous print"
            onClick={() => sceneRef.current?.stepArrow(-1)}
          >
            <ArrowLeftIcon />
          </button>
          <button
            type="button"
            className="arrow-btn"
            aria-label="Next print"
            onClick={() => sceneRef.current?.stepArrow(1)}
          >
            <ArrowRightIcon />
          </button>
        </div>

        <div className="hint" aria-live="polite">
          <span className="mask">
            <span
              className="mask-line"
              style={{ '--i': 0 } as React.CSSProperties}
            >
              {isFocused
                ? 'Click the painting to open it'
                : 'Scroll or drag to walk round'}
            </span>
          </span>
          <span className="mask">
            <span
              className="mask-line"
              style={{ '--i': 1 } as React.CSSProperties}
            >
              {isFocused
                ? 'Esc or click away to step back'
                : 'Click a painting to look closer'}
            </span>
          </span>
        </div>

        <div className="toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'gallery'}
            className={view === 'gallery' ? 'active' : ''}
            onClick={returnToGallery}
          >
            GALLERY
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'list'}
            className={view === 'list' ? 'active' : ''}
            onClick={() => openList(false)}
          >
            LIST
          </button>
        </div>

        <div className="caption">
          <p className="caption-kicker">
            <span className="mask">
              <span
                className="mask-line"
                style={{ '--i': 2 } as React.CSSProperties}
              >
                YOU ARE WALKING PAST
              </span>
            </span>
          </p>
          <div className="caption-row">
            <h1>
              <span className="mask">
                <span
                  className="mask-line"
                  style={{ '--i': 3 } as React.CSSProperties}
                >
                  CITRUS SEASON
                </span>
              </span>
            </h1>
            <div className="caption-link-wrap">
              <span className="mask">
                <button
                  type="button"
                  className="caption-link mask-line"
                  style={{ '--i': 4 } as React.CSSProperties}
                  onClick={() => openList(false)}
                >
                  ENTER THE COLLECTION →
                </button>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. FLOATING OPEN PILL */}
      <button
        type="button"
        className={`open-pill ${
          pillState.visible && view === 'gallery' ? 'visible' : ''
        } ${smallNow && pillState.visible ? 'clickable' : ''}`}
        style={{
          left: `${pillState.x}px`,
          top: `${pillState.y}px`,
        }}
        tabIndex={smallNow && pillState.visible ? 0 : -1}
        onClick={() => sceneRef.current?.openFocusedPrint()}
      >
        OPEN THE PRINT
      </button>

      {/* 5. PRINT PAGE */}
      <PrintPage
        open={view === 'page'}
        printIndex={activePrintIndex}
        sheetUrl={sheetUrl}
        currency={currency}
        imageVisible={pageImageVisible}
        detailsVisible={detailsVisible}
        isBookmarked={savedIds.includes(activePrintIndex)}
        pageRef={pageRef}
        pageImgRef={pageImgRef}
        onAddToBag={handleAddToBag}
        onSelectCollectionPrint={(idx, rect) =>
          openPrintWithFlyer(idx, rect, { smoothScroll: true })
        }
        onToggleBookmark={handleToggleBookmark}
        onOpenRoomPreview={(idx, size, frame) =>
          setRoomPreview({ printIndex: idx, size, frame })
        }
      />

      {/* 6. LIST VIEW */}
      <ListView
        open={view === 'list'}
        sheetUrl={sheetUrl}
        currency={currency}
        onlySaved={onlySavedInList}
        savedIds={savedIds}
        onClearSavedFilter={() => setOnlySavedInList(false)}
        onSelectPrint={(idx, rect) => openPrintWithFlyer(idx, rect)}
        onBackToGallery={returnToGallery}
      />

      {/* 7. BAG DRAWER */}
      <BagDrawer
        open={bagOpen}
        items={bagItems}
        sheetUrl={sheetUrl}
        currency={currency}
        checkoutOrderId={checkoutOrderId}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={handleRemoveBagItem}
        onCheckout={handleCheckout}
        onResetCheckout={() => {
          setCheckoutOrderId(null);
          setBagOpen(false);
        }}
      />

      {/* AUXILIARY MODALS */}
      <SearchModal
        open={searchOpen}
        sheetUrl={sheetUrl}
        currency={currency}
        onClose={() => setSearchOpen(false)}
        onSelectPrint={(idx, rect) => openPrintWithFlyer(idx, rect)}
      />

      <RoomPreviewModal
        preview={roomPreview}
        sheetUrl={sheetUrl}
        onClose={() => setRoomPreview(null)}
      />

      <InfoModal
        topic={infoTopic}
        savedCount={savedIds.length}
        bagCount={totalBagCount}
        onClose={() => setInfoTopic(null)}
        onOpenList={() => openList(false)}
        onOpenSaved={() => openList(true)}
        onOpenBag={() => setBagOpen(true)}
      />
    </div>
  );
}
