import type { SiteColors } from '../colors'

/** Ready-made palettes. Each keeps the site's dark, candlelit look and passes the readability checks (see tests). */
export const COLOR_SETS: { name: string; colors: SiteColors }[] = [
  { name: 'Noir & Rose (original)', colors: {} },
  { name: 'Midnight & Silver', colors: { background: '#0c1220', sections: '#131b2d', darkest: '#070b14', text: '#eef1f6', softText: '#a9b4c6', lines: '#28334a', gold: '#b9c4d6', goldLight: '#dbe3ef', rose: '#8fb0e6', buttonText: '#0c1220' } },
  { name: 'Emerald & Gold', colors: { background: '#0b1712', sections: '#11211a', darkest: '#060e0b', text: '#f1efe4', softText: '#a9b8ad', lines: '#243a2f', gold: '#d0b06a', goldLight: '#e6d09a', rose: '#e2a07c', buttonText: '#0b1712' } },
  { name: 'Burgundy & Blush', colors: { background: '#1b0a10', sections: '#26101a', darkest: '#110509', text: '#f8ece9', softText: '#cbaaad', lines: '#45202c', gold: '#e3a9a0', goldLight: '#f2cbc3', rose: '#ee7d8e', buttonText: '#1b0a10' } },
]
