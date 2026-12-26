import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const brandTheme = defineTheme({
  name: 'aircon',
  extends: neutralTheme,
  typography: {
    scale: {base: 16, ratio: 1.22},
    body: {family: 'Paperlogy', fallbacks: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif'},
    heading: {family: 'Paperlogy', fallbacks: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif', weight: 'bold'},
  },
  tokens: {
    '--size-element-lg': '48px',
    '--size-element-md': '44px',
    '--color-accent': ['#0b45c4', '#0b45c4'],
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-text-accent': ['#0b45c4', '#8fb4ff'],
    '--color-icon-accent': ['#0b45c4', '#8fb4ff'],
  },
});
