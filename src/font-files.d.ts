/** Metro resolves a font import to an asset id (what `useFonts` expects). */
declare module '*.ttf' {
  const asset: number;
  export default asset;
}
