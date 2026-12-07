// Types de heic-decode, qui n'en fournit pas (seule la fonction utilisée par scripts/photos.ts).
declare module 'heic-decode' {
  interface ImageDecodee {
    width: number;
    height: number;
    /** Pixels RGBA, ligne par ligne. */
    data: Uint8ClampedArray;
  }
  function decode(options: { buffer: Uint8Array | ArrayBuffer }): Promise<ImageDecodee>;
  export default decode;
}
