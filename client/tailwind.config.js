/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        smat: {
          blue:      '#1557d0',
          'blue-lt': '#eef3ff',
          'blue-md': '#dde8ff',
          green:     '#0d9455',
          'green-lt':'#edfaf3',
          red:       '#d93848',
          'red-lt':  '#fff0f1',
          orange:    '#d97706',
          'orange-lt':'#fffbeb',
          purple:    '#6d28d9',
          'purple-lt':'#f5f3ff',
          teal:      '#0891b2',
          'teal-lt': '#ecfeff',
          border:    '#e8eaf0',
          border2:   '#d4d8e8',
          text:      '#1a1f36',
          text2:     '#5a6080',
          text3:     '#9aa0be',
          bg:        '#f5f6fa',
        },
      },
      fontFamily: {
        sans:  ['Sarabun', 'sans-serif'],
        mono:  ['"IBM Plex Mono"', 'monospace'],
        display: ['Prompt', 'sans-serif'],
      },
      borderRadius: {
        smat: '12px',
        'smat-sm': '8px',
      },
      boxShadow: {
        smat:    '0 1px 4px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)',
        'smat-md':'0 2px 8px rgba(0,0,0,0.08), 0 8px 32px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
};
