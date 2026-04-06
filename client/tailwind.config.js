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
        sans:    ['"Noto Sans Thai"', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
        display: ['Kanit', 'sans-serif'],
      },
      borderRadius: {
        smat: '12px',
        'smat-sm': '8px',
      },
      boxShadow: {
        smat:     '0 1px 4px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04)',
        'smat-md':'0 2px 8px rgba(0,0,0,0.08), 0 8px 32px rgba(0,0,0,0.06)',
        'smat-lg':'0 4px 16px rgba(0,0,0,0.12), 0 16px 48px rgba(0,0,0,0.08)',
      },
      keyframes: {
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in':  'fade-in 0.2s ease-out',
        'slide-up': 'slide-up 0.25s ease-out',
      },
    },
  },
  plugins: [],
};
