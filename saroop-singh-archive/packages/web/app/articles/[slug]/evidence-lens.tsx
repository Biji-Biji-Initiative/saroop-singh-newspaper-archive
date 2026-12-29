import { PictureViewer, type NameBox } from "@/components/picture-viewer";

/** The whole scan. It opens full screen, and "Find his name" opens it at the line that names him. */
export function ScanViewer({ image, width, height, name, alt }: { image: string; width: number; height: number; name?: NameBox; alt: string }) {
  return (
    <PictureViewer src={image} width={width} height={height} name={name} alt={alt} openLabel="Read it full screen">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} width={width} height={height} alt="" loading="lazy" decoding="async" className="block h-auto w-full border-2 border-ink bg-sheet" />
    </PictureViewer>
  );
}
