export function fontFaceCss(base64) {
  return `@font-face {
      font-family: 'Archivo Variable';
      font-style: normal;
      font-display: swap;
      font-weight: 100 900;
      src: url(data:font/woff2;charset=utf-8;base64,${base64}) format('woff2-variations');
    }`
}
