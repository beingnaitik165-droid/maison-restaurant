import Image from "next/image";
import type { Photo } from "@/lib/photos";

type PhotoFrameProps = {
  photo: Photo;
  /** Displayed width at each breakpoint, so phones never download desktop files. */
  sizes: string;
  /** Sets the shape of the frame, e.g. "aspect-[4/5]". */
  className?: string;
  /** Only for the photo visible on first load. */
  preload?: boolean;
};

/**
 * A cropped photograph with the shared MAISON colour grade (.photo-grade in globals.css),
 * so pictures by different photographers read as one shoot.
 */
export function PhotoFrame({ photo, sizes, className = "", preload = false }: PhotoFrameProps) {
  return (
    <div className={`relative overflow-hidden bg-ink-700 ${className}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        quality={85}
        preload={preload}
        fetchPriority={preload ? "high" : undefined}
        className="photo-grade object-cover"
        style={{ objectPosition: photo.position }}
      />
    </div>
  );
}
