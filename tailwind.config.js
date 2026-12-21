/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        galmuri9: ['Galmuri9', 'sans-serif'],
      },
      colors: {
        main1: '#FCEF8D',
        main2: '#5B5BEC',
        main3: '#EA6262',
        gray1: '#5E5565',
        gray2: '#AEA7B3',
        gray3: '#D6CFDA',
      },
      screens: {
        xs: '380px',
      },
    },
  },
  plugins: [],
}
