import type { Config } from 'tailwindcss'
const config: Config = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"DM Sans"','system-ui','sans-serif'],
        sans:  ['"DM Sans"','system-ui','sans-serif'],
      },
      colors: {
        // Sampled from the bay of Baska at sunset: white stone, night water,
        // bright Adriatic blue and the orange cloud.
        karst:   { 50:'#ffffff',100:'#f2f5f7',200:'#dfe6ea',300:'#b7c3ca' },
        ink:     { DEFAULT:'#0b1318', soft:'#52606a' },
        adria:   { 100:'#dcf0f8',200:'#aedcee',600:'#0077a6',700:'#005f86',800:'#0077a6',900:'#04141f' },
        apricot: { 100:'#fff0e0',300:'#ffc48c',400:'#ff9d47',500:'#f28927',700:'#96500f' },
        // Admin panel
        sand:  { 50:'#fdf9f3',100:'#f9f0e3',200:'#f2dfc4',300:'#e8c99a',400:'#dcae6e',500:'#d09650',600:'#b97a3a',700:'#9a5f2e',800:'#7d4c27',900:'#653e21' },
        terra: { 50:'#fdf4f0',100:'#fae5db',200:'#f4c7b4',300:'#eca085',400:'#e27555',500:'#d4502e',600:'#bc3a1f',700:'#9c2e19',800:'#7e2718',900:'#682318' },
        stone: { 50:'#f8f7f5',100:'#f0ede8',200:'#ddd8cf',300:'#c4bbad',400:'#a89885',500:'#8f7d6a',600:'#7a6759',700:'#655549',800:'#52443b',900:'#443932' },
        ocean: { 400:'#5b9ec9',500:'#3d7fa8',600:'#2e6589' },
      },
      borderRadius: { tile: 'clamp(1.25rem,2.4vw,2rem)' },
    },
  },
  plugins: [],
}
export default config
