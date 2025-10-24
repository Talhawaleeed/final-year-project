// module.exports = {
//     content: [
//       "./App.{js,jsx,ts,tsx}",
//       "./**/*.{js,jsx,ts,tsx}"
//     ],
//     theme: { extend: {} },
//     plugins: [],
//   }
  


//   /** @type {import('tailwindcss').Config} */
// module.exports = {
//     content: ["./app/**/*.{js,jsx,ts,tsx}"],
//     presets: [require("nativewind/preset")],
//     theme: {
//       extend: {},
//     },
//     plugins: [],
//   };

  



  /** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        black: {
          50: '#f9fafb',
          500: '#6b7280',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
          950: '#030712',
        },
      },
    },
  },
  plugins: [],
};