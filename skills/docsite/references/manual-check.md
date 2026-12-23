# Manual check

For when `scripts/verify.mjs` cannot run, or runs without a browser. In the hand-off, list what was checked by reading and what nobody has looked at.

## By reading the HTML

1. Every `id` is unique, not empty and has no spaces.
2. Every `href="#..."`, `aria-labelledby`, `aria-describedby`, `aria-controls`, `for` and `url(#...)` points to an `id` that exists.
3. Every `data-fontes` path exists, is relative to the project root, and ends in `/` when it is a folder.
4. Nothing loads from outside the file: no `src`, stylesheet, `@import` or `url()` other than `data:` or `#`. Ordinary links to other pages are fine.
5. `<html lang>` matches the language of the text.
6. No text of the template's example is left.

## In a browser

1. Light and dark are legible, both by the system setting and by the theme button.
2. At 375 px wide the page does not scroll sideways, except inside `.scroll`.
3. The print preview is light even from the dark theme, hides the toolbar, navigation and controls, and shows every `details` open. No table or figure is cut at the right edge.
4. With JavaScript off, all content and figures are there.
