"use client";
import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';

// Cloudinary resizes and converts its own files, so they skip the Vercel optimiser
const cloudinary = ({ src, width, quality }: ImageLoaderProps) =>
  src.replace('/image/upload/', `/image/upload/f_auto,q_${quality || 'auto'},c_limit,w_${width}/`);

const canOptimise = (src: string) =>
  src.startsWith('/') || /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//.test(src);

/** next/image that also accepts any address typed in the admin panel. */
export default function Photo({ src, alt, ...props }: Omit<ImageProps, 'src'> & { src: string }) {
  if (/^https:\/\/res\.cloudinary\.com\/.+\/image\/upload\//.test(src)) {
    return <Image src={src} alt={alt} loader={cloudinary} {...props} />;
  }
  return <Image src={src} alt={alt} unoptimized={!canOptimise(src)} {...props} />;
}
