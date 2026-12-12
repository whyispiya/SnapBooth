import { useEffect, useMemo, useState } from "react";
import type { Photo } from "../types";
import { loadImage, processPhoto } from "./filters";

/** Decoded, cropped and filtered canvases for each photo, keyed by photo id. */
export function useProcessedPhotos(photos: Photo[]) {
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());

  useEffect(() => {
    let active = true;
    for (const photo of photos) {
      if (images.has(photo.src)) continue;
      loadImage(photo.src).then((image) => {
        if (active) setImages((current) => new Map(current).set(photo.src, image));
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [photos, images]);

  return useMemo(() => {
    const processed = new Map<string, HTMLCanvasElement>();
    for (const photo of photos) {
      const image = images.get(photo.src);
      if (image) processed.set(photo.id, processPhoto(image, photo));
    }
    return processed;
  }, [photos, images]);
}
