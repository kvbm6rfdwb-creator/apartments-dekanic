import type { Config } from 'tailwindcss'
const config: Config = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Marcellus','Georgia','serif'],
        sans:  ['"DM Sans"','system-ui','sans-serif'],
      },
      colors: {
        // Public site. Sampled from the house and the bay: grey stone wall,
        // graphite pillars, apricot facade and the teal sea at Baska.
        karst:   { 50:'#f6f7f5',100:'#ebeeeb',200:'#d9dedb',300:'#bcc5c2' },
        ink:     { DEFAULT:'#1e2a2d', soft:'#4a5759' },
        adria:   { 100:'#dceaeb',200:'#b5d2d5',600:'#176472',700:'#0f4650',800:'#0b363e',900:'#08282f' },
        apricot: { 100:'#fbecd2',300:'#f3c987',400:'#ebb45e',500:'#dfa044',700:'#875410' },
        // Admin panel
        sand:  { 50:'#fdf9f3',100:'#f9f0e3',200:'#f2dfc4',300:'#e8c99a',400:'#dcae6e',500:'#d09650',600:'#b97a3a',700:'#9a5f2e',800:'#7d4c27',900:'#653e21' },
        terra: { 50:'#fdf4f0',100:'#fae5db',200:'#f4c7b4',300:'#eca085',400:'#e27555',500:'#d4502e',600:'#bc3a1f',700:'#9c2e19',800:'#7e2718',900:'#682318' },
        stone: { 50:'#f8f7f5',100:'#f0ede8',200:'#ddd8cf',300:'#c4bbad',400:'#a89885',500:'#8f7d6a',600:'#7a6759',700:'#655549',800:'#52443b',900:'#443932' },
        ocean: { 400:'#5b9ec9',500:'#3d7fa8',600:'#2e6589' },
      },
    },
  },
  plugins: [],
}
export default config
