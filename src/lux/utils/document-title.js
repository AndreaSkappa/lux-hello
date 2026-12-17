/** Sets the browser tab title (WCAG 2.4.2). Safe to import during SSR. */
export function setDocumentTitle(title) {
  if (typeof document === 'undefined') return;
  document.title = title;
}
