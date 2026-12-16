import { pinnedItem, postItems, restItems } from './playItems'

// Pages are laid out at this size and scaled, so a page reads the same at any book size
export const BASE_W = 460
export const BASE_H = 600

export const ITEMS = [pinnedItem, ...postItems, ...restItems]
export const FIRST_ITEM_PAGE = 3
export const PAGES = [
  { kind: 'cover' },
  { kind: 'title' },
  { kind: 'contents' },
  ...ITEMS.flatMap((item, i) => [
    { kind: 'text', item, number: i + 1 },
    { kind: 'media', item, number: i + 1 },
  ]),
  { kind: 'back' },
]
export const LAST_PAGE = PAGES.length - 1
export const LAST_SPREAD = PAGES.length / 2

export const pad = (n) => String(n).padStart(2, '0')
export const itemPage = (i) => FIRST_ITEM_PAGE + i * 2
export const pageAt = (index) => (index >= 0 && index <= LAST_PAGE ? PAGES[index] : null)
