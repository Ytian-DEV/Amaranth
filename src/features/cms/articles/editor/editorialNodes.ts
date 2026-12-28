import { Node, mergeAttributes } from '@tiptap/core';

export type FigureAttrs = {
  src: string;
  alt: string;
  caption: string;
  credit: string;
};

export type PullQuoteAttrs = {
  quote: string;
  attribution: string;
};

/** Captioned editorial figure with alt text, caption, and photo credit. */
export const EditorialFigure = Node.create({
  name: 'editorialFigure',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      credit: { default: '' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure:not([data-pullquote])',
        getAttrs(el) {
          const dom = el as HTMLElement;
          const img = dom.querySelector('img');
          if (!img) return false;
          const creditEl = dom.querySelector('cite[data-credit]');
          const captionEl = dom.querySelector('figcaption span');
          const figcaption = dom.querySelector('figcaption');
          const credit = creditEl?.textContent?.trim() ?? '';
          const caption = captionEl?.textContent?.trim() ?? (creditEl ? '' : figcaption?.textContent?.trim() ?? '');
          return {
            src: img.getAttribute('src') ?? '',
            alt: img.getAttribute('alt') ?? '',
            caption,
            credit,
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const src = String(HTMLAttributes.src ?? '');
    const alt = String(HTMLAttributes.alt ?? '');
    const caption = String(HTMLAttributes.caption ?? '').trim();
    const credit = String(HTMLAttributes.credit ?? '').trim();
    const img = ['img', { src, alt, loading: 'lazy' }];
    if (!caption && !credit) return ['figure', {}, img];
    const parts: unknown[] = [];
    if (caption) parts.push(['span', {}, caption]);
    if (credit) parts.push(['cite', { 'data-credit': '' }, credit]);
    return ['figure', {}, img, ['figcaption', {}, ...parts]];
  },
});

/** Styled editorial pull quote with optional attribution. */
export const EditorialPullQuote = Node.create({
  name: 'editorialPullQuote',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      quote: { default: '' },
      attribution: { default: '' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-pullquote]',
        getAttrs(el) {
          const dom = el as HTMLElement;
          const quote = dom.querySelector('blockquote')?.textContent?.trim() ?? '';
          const rawAttr = dom.querySelector('figcaption')?.textContent?.trim() ?? '';
          return {
            quote,
            attribution: rawAttr.replace(/^[—-]\s*/, ''),
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const quote = String(HTMLAttributes.quote ?? '').trim();
    const attribution = String(HTMLAttributes.attribution ?? '').trim();
    const children: unknown[] = [['blockquote', {}, ['p', {}, quote]]];
    if (attribution) children.push(['figcaption', {}, `— ${attribution}`]);
    return ['figure', { 'data-pullquote': '' }, ...children];
  },
});

/** Highlighted editorial callout / factbox supporting standard block content inside. */
export const EditorialCallout = Node.create({
  name: 'editorialCallout',
  group: 'block',
  content: 'block+',
  defining: true,

  parseHTML() {
    return [{ tag: 'aside[data-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['aside', mergeAttributes({ 'data-callout': 'factbox' }, HTMLAttributes), 0];
  },
});
