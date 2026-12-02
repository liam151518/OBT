"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export function ProductGallery({
  images,
  alt,
  index,
  onIndex,
}: {
  images: string[];
  alt: string;
  index: number;
  onIndex: (index: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const programmatic = useRef(false);
  const drag = useRef<{ pointerId: number; x: number; left: number; moved: boolean } | null>(null);
  const safeIndex = images.length === 0 ? 0 : Math.min(index, images.length - 1);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const frame = window.requestAnimationFrame(() => {
      const next = images.length === 0 ? 0 : Math.max(0, Math.min(index, images.length - 1));
      programmatic.current = true;
      el.scrollTo({ left: next * el.clientWidth, behavior: "auto" });
      window.setTimeout(() => {
        programmatic.current = false;
      }, 40);
    });
    return () => window.cancelAnimationFrame(frame);
    // Reset only when the photo set changes (a new color). Index updates from swipes stay put.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  function scrollTo(next: number, behavior: ScrollBehavior) {
    const el = scroller.current;
    if (!el || images.length === 0) return;
    const wrapped = (next + images.length) % images.length;
    programmatic.current = true;
    onIndex(wrapped);
    el.scrollTo({ left: wrapped * el.clientWidth, behavior });
    window.setTimeout(() => {
      programmatic.current = false;
    }, behavior === "smooth" ? 480 : 40);
  }

  function onScroll() {
    const el = scroller.current;
    if (!el || programmatic.current || el.clientWidth === 0 || drag.current) return;
    const next = Math.max(0, Math.min(images.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
    if (next !== safeIndex) onIndex(next);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (images.length < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollTo(safeIndex - 1, "smooth");
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollTo(safeIndex + 1, "smooth");
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (images.length < 2 || event.pointerType === "touch" || event.button !== 0) return;
    const el = scroller.current;
    if (!el) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, left: el.scrollLeft, moved: false };
    el.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = scroller.current;
    const current = drag.current;
    if (!el || !current || current.pointerId !== event.pointerId) return;
    const delta = event.clientX - current.x;
    if (Math.abs(delta) > 4) current.moved = true;
    el.scrollLeft = current.left - delta;
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const el = scroller.current;
    const current = drag.current;
    if (!el || !current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    if (!current.moved || el.clientWidth === 0) return;
    const next = Math.max(0, Math.min(images.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
    scrollTo(next, "smooth");
  }

  if (images.length === 0) return null;

  return (
    <div>
      <div
        className="relative bg-white outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
        tabIndex={images.length > 1 ? 0 : undefined}
        onKeyDown={onKeyDown}
        aria-roledescription="carousel"
        aria-label="Product photos"
      >
        <div
          ref={scroller}
          onScroll={onScroll}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="flex cursor-grab snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-none active:cursor-grabbing"
        >
          {images.map((src, imageIndex) => (
            <div key={`${src}-${imageIndex}`} className="w-full shrink-0 snap-center">
              <Image
                src={src}
                alt={imageIndex === 0 ? alt : ""}
                width={1400}
                height={1750}
                priority={imageIndex === 0}
                draggable={false}
                className="pointer-events-none aspect-[4/5] w-full object-contain"
              />
            </div>
          ))}
        </div>
        {images.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => scrollTo(safeIndex - 1, "smooth")}
              className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur-sm transition hover:scale-105 hover:border-ink"
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => scrollTo(safeIndex + 1, "smooth")}
              className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur-sm transition hover:scale-105 hover:border-ink"
            >
              <Chevron direction="right" />
            </button>
            <div className="pointer-events-none absolute bottom-4 left-0 right-0 flex justify-center">
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1.5 backdrop-blur-sm">
                {images.map((src, imageIndex) => (
                  <button
                    key={`${src}-dot-${imageIndex}`}
                    type="button"
                    aria-label={`Go to image ${imageIndex + 1}`}
                    aria-current={imageIndex === safeIndex ? "true" : undefined}
                    onClick={() => scrollTo(imageIndex, "smooth")}
                    className={`h-1.5 rounded-full transition-all ${imageIndex === safeIndex ? "w-5 bg-ink" : "w-1.5 bg-ink/30"}`}
                  />
                ))}
              </div>
            </div>
            <p className="pointer-events-none absolute bottom-4 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs tabular-nums text-ink shadow-sm">
              {safeIndex + 1} / {images.length}
            </p>
          </>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {images.map((src, imageIndex) => {
            const active = imageIndex === safeIndex;
            return (
              <button
                key={`${src}-thumb-${imageIndex}`}
                type="button"
                aria-label={`Show image ${imageIndex + 1}`}
                aria-current={active ? "true" : undefined}
                onClick={() => scrollTo(imageIndex, "smooth")}
                className={`h-[72px] w-[58px] shrink-0 overflow-hidden bg-white transition ${
                  active ? "opacity-100 ring-2 ring-ink" : "opacity-55 hover:opacity-100"
                }`}
              >
                <Image src={src} alt="" width={96} height={120} className="h-full w-full object-contain" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path
        d={direction === "left" ? "M14.5 6.5 9 12l5.5 5.5" : "M9.5 6.5 15 12l-5.5 5.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
