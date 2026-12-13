'use client';

/* eslint-disable @next/next/no-img-element -- the viewer sizes and swaps its own renditions */

import { ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { exposureText, formatMonth, gearText } from '@/lib/exif';
import { photoUrl } from '@/lib/image-loader';
import { pad2 } from '@/lib/site-helpers';
import type { GalleryPhoto } from './Gallery';

interface Props {
  photos: GalleryPhoto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

/** Zoom level and pan offset of the photo's centre from the stage's centre, in CSS px. */
interface View {
  s: number;
  x: number;
  y: number;
}
interface Box {
  w: number;
  h: number;
  pad: number;
}
interface Point {
  x: number;
  y: number;
}
type Gesture =
  | { kind: 'one'; start: Point; view: View; t: number; moved: boolean; multi: boolean }
  | { kind: 'pinch'; dist: number; mid: Point; view: View };

const FIT: View = { s: 1, x: 0, y: 0 };
/** Unknown proportions until the image loads: assume the A7 IV's 3:2. */
const DEFAULT_RATIO = 1.5;

const ratioOf = (p: GalleryPhoto, natural: Record<string, number>) =>
  p.width && p.height ? p.width / p.height : (natural[p.src] ?? DEFAULT_RATIO);

function fitSize(box: Box, ratio: number) {
  const fw = Math.min(Math.max(1, box.w - box.pad * 2), Math.max(1, box.h) * ratio);
  return { fw, fh: fw / ratio };
}

/** Width of the rendition to fetch for the fitted photo: sharp on this screen, never more than the original. */
function fittedWidth(p: GalleryPhoto, box: Box, dpr: number, natural: Record<string, number>) {
  const need = Math.max(640, Math.ceil((fitSize(box, ratioOf(p, natural)).fw * dpr) / 320) * 320);
  return p.width ? Math.min(need, p.width) : need;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export default function Lightbox({ photos, index, onIndex, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const lastView = useRef<View>(FIT);
  const lastTap = useRef<{ t: number; p: Point } | null>(null);

  const [box, setBox] = useState<Box | null>(null);
  const [dpr, setDpr] = useState(1);
  const [view, setView] = useState<View>(FIT);
  const [animate, setAnimate] = useState(false);
  const [natural, setNatural] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState<string | null>(null);
  const [hiWanted, setHiWanted] = useState<string | null>(null);
  const [hiLoaded, setHiLoaded] = useState<string | null>(null);
  const [shown, setShown] = useState<string | undefined>(photos[index]?.src);

  const photo = photos[index];
  const count = photos.length;

  // A new photo always opens fitted to the screen.
  if (photo && photo.src !== shown) {
    setShown(photo.src);
    setView(FIT);
    setAnimate(false);
  }

  const ratio = photo ? ratioOf(photo, natural) : DEFAULT_RATIO;
  const { fw, fh } = box ? fitSize(box, ratio) : { fw: 0, fh: 0 };
  // Scale at which one pixel of the original fills one CSS pixel: the "see every detail" level.
  const nativeScale = photo?.width && fw ? photo.width / fw : 2;
  const detailScale = clamp(nativeScale, 2, 8);
  const maxScale = clamp(nativeScale * 1.5, 3, 10);
  const zoomed = view.s > 1.001;

  const go = useCallback((delta: number) => onIndex((index + delta + count) % count), [index, count, onIndex]);

  const clampView = (v: View): View => {
    if (!box) return v;
    const mx = Math.max(0, (fw * v.s - box.w) / 2);
    const my = Math.max(0, (fh * v.s - box.h) / 2);
    return { s: v.s, x: clamp(v.x, -mx, mx), y: clamp(v.y, -my, my) };
  };

  // Zoom to `s`, keeping the photo point under `p` (relative to the stage centre) in place.
  const zoomAround = (from: View, s: number, p: Point): View => {
    const next = clamp(s, 1, maxScale);
    const k = next / from.s;
    return clampView({ s: next, x: p.x - (p.x - from.x) * k, y: p.y - (p.y - from.y) * k });
  };

  const commit = (v: View) => {
    lastView.current = v;
    setView(v);
    // First zoom on a photo: start fetching the full-resolution original.
    if (v.s > 1.001 && photo) setHiWanted(photo.src);
  };

  const toggleZoom = (p: Point = { x: 0, y: 0 }) => {
    setAnimate(true);
    commit(zoomed ? FIT : zoomAround(FIT, detailScale, p));
  };

  const zoomStep = (factor: number) => {
    setAnimate(true);
    const v = zoomAround(lastView.current, lastView.current.s * factor, { x: 0, y: 0 });
    commit(v.s < 1.02 ? FIT : v);
  };

  const local = (clientX: number, clientY: number): Point => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
  };

  const onImage = (p: Point) => Math.abs(p.x) <= fw / 2 && Math.abs(p.y) <= fh / 2;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  // Measure the stage (the observer also fires once on start). A resize refits the photo.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setBox({ w: el.clientWidth, h: el.clientHeight, pad: parseFloat(getComputedStyle(el).paddingLeft) || 0 });
      setDpr(Math.min(3, window.devicePixelRatio || 1));
      lastView.current = FIT;
      setView(FIT);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lastView.current.s > 1.001) {
          setAnimate(true);
          lastView.current = FIT;
          setView(FIT);
        } else onClose();
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '+' || e.key === '=') zoomStep(1.6);
      else if (e.key === '-') zoomStep(1 / 1.6);
      else if (e.key === '0') {
        setAnimate(true);
        commit(FIT);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Trackpad pinch (and Ctrl + wheel) zooms; plain scrolling pans a zoomed photo.
  // Registered by hand because React's wheel listener can't preventDefault.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const v = lastView.current;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setAnimate(false);
        const factor = clamp(Math.exp(-e.deltaY * 0.01), 0.5, 2);
        const next = zoomAround(v, v.s * factor, local(e.clientX, e.clientY));
        commit(next.s < 1.01 ? FIT : next);
      } else if (v.s > 1.001) {
        e.preventDefault();
        setAnimate(false);
        commit(clampView({ s: v.s, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // Warm the cache for the neighbours so arrowing through feels instant.
  useEffect(() => {
    if (count < 2 || !box) return;
    for (const p of [photos[(index + 1) % count], photos[(index - 1 + count) % count]]) {
      const img = new window.Image();
      img.src = photoUrl(p.src, fittedWidth(p, box, dpr, natural));
    }
  }, [index, photos, count, box, dpr, natural]);

  const startGesture = (multi: boolean) => {
    const pts = [...pointers.current.values()];
    if (pts.length >= 2) {
      const [a, b] = pts;
      gesture.current = {
        kind: 'pinch',
        dist: Math.max(1, dist(a, b)),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view: lastView.current,
      };
    } else if (pts.length === 1) {
      gesture.current = { kind: 'one', start: pts[0], view: lastView.current, t: performance.now(), moved: multi, multi };
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    lastView.current = view;
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY));
    setAnimate(false);
    startGesture(pointers.current.size > 1);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY));
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s = clamp((g.view.s * dist(a, b)) / g.dist, 1, maxScale);
      // Keep the photo point that started under the fingers' midpoint under it as they move.
      const k = s / g.view.s;
      commit(clampView({ s, x: mid.x - (g.mid.x - g.view.x) * k, y: mid.y - (g.mid.y - g.view.y) * k }));
    } else {
      const p = pointers.current.get(e.pointerId)!;
      const dx = p.x - g.start.x;
      const dy = p.y - g.start.y;
      if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
      if (g.view.s > 1.001 && g.moved) commit(clampView({ s: g.view.s, x: g.view.x + dx, y: g.view.y + dy }));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const end = pointers.current.get(e.pointerId);
    if (!end) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;

    // One finger lifted from a pinch: carry on panning with the other.
    if (pointers.current.size > 0) {
      startGesture(true);
      return;
    }
    gesture.current = null;

    if (lastView.current.s < 1.02 && lastView.current !== FIT) {
      setAnimate(true);
      commit(FIT);
    }
    if (!g || g.kind !== 'one' || g.multi || e.type === 'pointercancel') return;

    const dx = end.x - g.start.x;
    const dy = end.y - g.start.y;
    const tap = !g.moved && performance.now() - g.t < 350;

    if (tap && e.pointerType === 'mouse') {
      if (zoomed || onImage(end)) toggleZoom(end);
    } else if (tap) {
      const prev = lastTap.current;
      if (prev && performance.now() - prev.t < 320 && dist(prev.p, end) < 32) {
        lastTap.current = null;
        toggleZoom(end);
      } else lastTap.current = { t: performance.now(), p: end };
    } else if (!zoomed && e.pointerType !== 'mouse') {
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && dy > Math.abs(dx)) onClose();
    }
  };

  if (!photo) return null;

  const baseSrc = box ? photoUrl(photo.src, fittedWidth(photo, box, dpr, natural)) : null;
  const wantsHi = hiWanted === photo.src;
  const hiSrc = photoUrl(photo.src, photo.width ?? 5000);
  const hiReady = hiLoaded === photo.src;
  const alt = photo.caption || photo.place || 'Photograph';
  const gear = gearText(photo.exif);
  const exposure = exposureText(photo.exif);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-night text-paper animate-fade [animation-duration:400ms]"
    >
      <div className="relative z-10 flex h-16 shrink-0 items-center justify-between px-[var(--gutter)]">
        <p className="numeral text-xs text-mist" aria-live="polite">
          {pad2(index + 1)} <span className="text-paper/30">/</span> {pad2(count)}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} className="eyebrow -mr-2 p-2 text-paper/80 hover:text-paper">
          Close ✕
        </button>
      </div>

      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative min-h-0 flex-1 touch-none select-none overflow-hidden px-[var(--gutter)] ${
          zoomed ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {box && baseSrc && (
          <div
            className={`absolute ${zoomed ? '' : 'cursor-zoom-in'} ${
              animate ? 'transition-[left,top,width,height] duration-[450ms] ease-[var(--ease-out-quart)]' : ''
            }`}
            style={{
              width: fw * view.s,
              height: fh * view.s,
              left: box.w / 2 + view.x - (fw * view.s) / 2,
              top: box.h / 2 + view.y - (fh * view.s) / 2,
            }}
          >
            <img
              key={photo.src}
              src={baseSrc}
              alt={alt}
              draggable={false}
              decoding="async"
              onLoad={(e) => {
                setLoaded(photo.src);
                const img = e.currentTarget;
                if (!photo.width && img.naturalHeight)
                  setNatural((n) => ({ ...n, [photo.src]: img.naturalWidth / img.naturalHeight }));
              }}
              className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${
                loaded === photo.src ? 'opacity-100' : 'opacity-0'
              }`}
            />
            {wantsHi && (
              <img
                key={`hi-${photo.src}`}
                src={hiSrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                onLoad={() => setHiLoaded(photo.src)}
                className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${hiReady ? 'opacity-100' : 'opacity-0'}`}
              />
            )}
          </div>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className="absolute left-0 top-1/2 hidden h-28 w-[max(var(--gutter),3.5rem)] -translate-y-1/2 items-center justify-center text-2xl font-light text-paper/35 transition-colors hover:text-paper md:flex"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className="absolute right-0 top-1/2 hidden h-28 w-[max(var(--gutter),3.5rem)] -translate-y-1/2 items-center justify-center text-2xl font-light text-paper/35 transition-colors hover:text-paper md:flex"
            >
              →
            </button>
          </>
        )}
      </div>

      <div className="relative z-10 flex min-h-20 shrink-0 items-center justify-between gap-6 px-[var(--gutter)] py-4">
        <div className="min-w-0">
          {photo.caption && <p className="truncate font-serif text-lg italic text-paper/90">{photo.caption}</p>}
          {(photo.place || photo.exif?.takenAt) && (
            <p className="eyebrow mt-1 text-mist">
              {[photo.place, photo.exif?.takenAt && formatMonth(photo.exif.takenAt)].filter(Boolean).join(' · ')}
            </p>
          )}
          {exposure && (
            <p className="numeral mt-1.5 truncate text-[0.7rem] text-paper/45" title={[gear, exposure].filter(Boolean).join(' · ')}>
              {gear && <span className="hidden sm:inline">{gear} · </span>}
              {exposure}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {wantsHi && !hiReady && zoomed && (
            <span className="eyebrow mr-3 hidden text-mist sm:inline" role="status">
              Loading full resolution…
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleZoom()}
            aria-label={zoomed ? 'Fit photo to screen' : 'Zoom in'}
            aria-pressed={zoomed}
            className="eyebrow flex items-center gap-2 p-3 text-paper/80 hover:text-paper"
          >
            {zoomed ? <ZoomOut size={16} strokeWidth={1.5} /> : <ZoomIn size={16} strokeWidth={1.5} />}
            <span className="hidden sm:inline">{zoomed ? 'Fit' : 'Zoom'}</span>
          </button>
          {count > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="p-3 text-xl md:hidden">
                ←
              </button>
              <button type="button" aria-label="Next photo" onClick={() => go(1)} className="p-3 text-xl md:hidden">
                →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
