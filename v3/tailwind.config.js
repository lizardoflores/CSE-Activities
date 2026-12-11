/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: { forest: { 950:'#102d29', 900:'#173d36', 800:'#205247', 700:'#286957', 100:'#e8f2ed' },
      sand: { 50:'#fbfaf7', 100:'#f4f1e9', 200:'#e9e3d6' }, accent: '#d4b85c' },
    fontFamily: { sans:['DM Sans','sans-serif'], display:['Manrope','sans-serif'] },
    boxShadow: { soft:'0 12px 36px rgba(20,45,39,.07)', lift:'0 18px 50px rgba(20,45,39,.12)' }
  } },
  plugins: []
}
