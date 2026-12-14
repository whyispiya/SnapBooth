"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCw, X } from "lucide-react";
import type { Decoration, Design, Photo } from "../types";
import { createPainter, FPS } from "./live";
import { computeLayout } from "./layout";
import { measureDecoration, renderStrip } from "./render";

type Props = {
  live: boolean;
  photos: Photo[];
  processed: Map<string, HTMLCanvasElement>;
  design: Design;
  decorations: Decoration[];
  selectedDecorationId: string | null;
  selectedPhotoId: string | null;
  onSelectDecoration: (id: string | null) => void;
  onSelectPhoto: (id: string) => void;
  onChangeDecoration: (id: string, patch: Partial<Decoration>) => void;
  onDeleteDecoration: (id: string) => void;
  onSwapPhotos: (first: string, second: string) => void;
};

type Drag = {
  mode: "move" | "resize" | "rotate";
  id: string;
  startX: number;
  startY: number;
  origin: Decoration;
  centerX: number;
  centerY: number;
};

type PhotoDrag = { id: string; startX: number; startY: number; dx: number; dy: number; over: string | null; moved: boolean };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const STAGE_PADDING = 28;

export default function StripPreview(props: Props) {
  const { live, photos, processed, design, decorations } = props;
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [large, setLarge] = useState(false);
  const [photoDrag, setPhotoDrag] = useState<PhotoDrag | null>(null);

  const layout = useMemo(() => computeLayout(design, photos.length), [design, photos.length]);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setStage({ width: element.clientWidth, height: element.clientHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const availableWidth = Math.max(stage.width - STAGE_PADDING * 2, 0);
  const availableHeight = Math.max(stage.height - STAGE_PADDING * 2, 0);
  const widthFit = availableWidth / layout.width;
  // Screen pixels per design unit. "Large" fills the width and lets the mat scroll.
  const k = large
    ? Math.min(widthFit, 1)
    : Math.min(widthFit, availableHeight / layout.height, 1);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || k <= 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(layout.width * k * ratio);
    canvas.height = Math.round(layout.height * k * ratio);
    const images = photos.map((photo) => processed.get(photo.id) as HTMLCanvasElement);
    const paint = live ? createPainter(photos) : null;
    const draw = () => renderStrip(context, design, layout, paint ? paint(Math.floor((performance.now() * FPS) / 1000)) : images, decorations, canvas.width / layout.width);
    draw();
    if (!live) return;
    const timer = setInterval(draw, 1000 / FPS);
    return () => clearInterval(timer);
  }, [live, photos, processed, design, decorations, layout, k]);

  // Text metrics need a canvas context to size the drag boxes.
  const measureContext = useMemo(
    () => (typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d")),
    []
  );

  function startDrag(event: React.PointerEvent<HTMLElement>, item: Decoration, mode: Drag["mode"]) {
    event.preventDefault();
    event.stopPropagation();
    const rect = stripRef.current!.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    props.onSelectDecoration(item.id);
    dragRef.current = {
      mode,
      id: item.id,
      startX: event.clientX,
      startY: event.clientY,
      origin: item,
      centerX: rect.left + item.x * rect.width,
      centerY: rect.top + item.y * rect.height,
    };
  }

  function moveDrag(event: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    event.stopPropagation();
    const { origin, centerX, centerY } = drag;

    if (drag.mode === "move") {
      props.onChangeDecoration(drag.id, {
        x: clamp(origin.x + (event.clientX - drag.startX) / (layout.width * k), 0, 1),
        y: clamp(origin.y + (event.clientY - drag.startY) / (layout.height * k), 0, 1),
      });
    } else if (drag.mode === "resize") {
      const before = Math.hypot(drag.startX - centerX, drag.startY - centerY) || 1;
      const after = Math.hypot(event.clientX - centerX, event.clientY - centerY);
      props.onChangeDecoration(drag.id, { size: clamp((origin.size * after) / before, 0.03, 0.8) });
    } else {
      const before = Math.atan2(drag.startY - centerY, drag.startX - centerX);
      const after = Math.atan2(event.clientY - centerY, event.clientX - centerX);
      let degrees = origin.rotation + ((after - before) * 180) / Math.PI;
      degrees = ((((degrees + 180) % 360) + 360) % 360) - 180;
      if (Math.abs(degrees) < 4) degrees = 0; // snap upright
      props.onChangeDecoration(drag.id, { rotation: Math.round(degrees) });
    }
  }

  const endDrag = () => { dragRef.current = null; };
  const dragHandlers = { onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag };

  function handleKey(event: React.KeyboardEvent, item: Decoration) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const patches: Record<string, Partial<Decoration>> = {
      ArrowLeft: { x: clamp(item.x - step, 0, 1) },
      ArrowRight: { x: clamp(item.x + step, 0, 1) },
      ArrowUp: { y: clamp(item.y - step, 0, 1) },
      ArrowDown: { y: clamp(item.y + step, 0, 1) },
      "+": { size: clamp(item.size * 1.08, 0.03, 0.8) },
      "=": { size: clamp(item.size * 1.08, 0.03, 0.8) },
      "-": { size: clamp(item.size / 1.08, 0.03, 0.8) },
      "[": { rotation: item.rotation - 5 },
      "]": { rotation: item.rotation + 5 },
    };
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      props.onDeleteDecoration(item.id);
    } else if (patches[event.key]) {
      event.preventDefault();
      props.onChangeDecoration(item.id, patches[event.key]);
    }
  }

  function photoUnder(clientX: number, clientY: number) {
    const rect = stripRef.current!.getBoundingClientRect();
    const x = (clientX - rect.left) / k;
    const y = (clientY - rect.top) / k;
    const index = layout.cells.findIndex(({ card }) =>
      x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height
    );
    return index >= 0 ? photos[index].id : null;
  }

  function movePhoto(event: React.PointerEvent) {
    if (!photoDrag) return;
    const dx = event.clientX - photoDrag.startX;
    const dy = event.clientY - photoDrag.startY;
    const moved = photoDrag.moved || Math.hypot(dx, dy) > 6;
    setPhotoDrag({ ...photoDrag, dx, dy, moved, over: moved ? photoUnder(event.clientX, event.clientY) : null });
  }

  function dropPhoto(event: React.PointerEvent) {
    if (!photoDrag) return;
    if (photoDrag.moved) {
      const target = photoUnder(event.clientX, event.clientY);
      if (target && target !== photoDrag.id) props.onSwapPhotos(photoDrag.id, target);
    } else {
      props.onSelectPhoto(photoDrag.id);
    }
    setPhotoDrag(null);
  }

  const percent = (value: number, total: number) => `${(value / total) * 100}%`;

  return (
    <div className="preview-mat">
      <div
        ref={stageRef}
        className={`preview-stage${large ? " is-large" : ""}`}
        onPointerDown={(event) => {
          if (!(event.target as HTMLElement).closest("[data-hit]")) props.onSelectDecoration(null);
        }}
      >
        {photos.length === 0 ? (
          <p className="preview-empty">All photos are hidden. Switch one on in the Photos tab.</p>
        ) : (
          <div
            ref={stripRef}
            className="preview-strip"
            style={{ width: layout.width * k, height: layout.height * k }}
          >
            <canvas
              ref={canvasRef}
              className="preview-canvas"
              style={{ borderRadius: design.radius * k }}
              role="img"
              aria-label="Live preview of your photo strip"
            />

            {layout.cells.map(({ photo: rect }, index) => {
              const photo = photos[index];
              const dragging = photoDrag?.id === photo.id && photoDrag.moved;
              const isTarget = photoDrag?.over === photo.id && photoDrag.id !== photo.id;
              return (
                <button
                  key={photo.id}
                  type="button"
                  data-hit
                  className={`photo-hit${props.selectedPhotoId === photo.id ? " is-selected" : ""}${dragging ? " is-dragging" : ""}${isTarget ? " is-target" : ""}`}
                  style={{
                    left: percent(rect.x, layout.width),
                    top: percent(rect.y, layout.height),
                    width: percent(rect.width, layout.width),
                    height: percent(rect.height, layout.height),
                    transform: dragging ? `translate(${photoDrag.dx}px, ${photoDrag.dy}px)` : undefined,
                  }}
                  aria-label={`Edit photo ${index + 1}. Drag onto another photo to swap them.`}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    props.onSelectDecoration(null);
                    setPhotoDrag({ id: photo.id, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, over: null, moved: false });
                  }}
                  onPointerMove={movePhoto}
                  onPointerUp={dropPhoto}
                  onPointerCancel={() => setPhotoDrag(null)}
                  onClick={(event) => { if (event.detail === 0) props.onSelectPhoto(photo.id); }}
                />
              );
            })}

            {measureContext && decorations.map((item) => {
              const size = measureDecoration(measureContext, item, layout);
              const selected = props.selectedDecorationId === item.id;
              return (
                <div
                  key={item.id}
                  data-hit
                  className={`decor-hit${selected ? " is-selected" : ""}`}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: Math.max(size.width * k, 28),
                    height: Math.max(size.height * k, 28),
                    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${item.kind === "text" ? "Text" : "Decoration"} ${item.value}. Arrow keys move, plus and minus resize, brackets rotate, delete removes.`}
                  onFocus={() => props.onSelectDecoration(item.id)}
                  onKeyDown={(event) => handleKey(event, item)}
                  onPointerDown={(event) => startDrag(event, item, "move")}
                  {...dragHandlers}
                >
                  {selected && (
                    <>
                      <button
                        type="button"
                        className="handle handle-delete"
                        aria-label="Delete decoration"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => props.onDeleteDecoration(item.id)}
                      >
                        <X size={13} />
                      </button>
                      <span
                        className="handle handle-rotate"
                        title="Rotate"
                        onPointerDown={(event) => startDrag(event, item, "rotate")}
                        {...dragHandlers}
                      >
                        <RotateCw size={12} />
                      </span>
                      <span
                        className="handle handle-resize"
                        title="Resize"
                        onPointerDown={(event) => startDrag(event, item, "resize")}
                        {...dragHandlers}
                      >
                        <Maximize2 size={12} />
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <button type="button" className="zoom-button" onClick={() => setLarge((value) => !value)}>
        {large ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        {large ? "Fit strip" : "Zoom in"}
      </button>
    </div>
  );
}
