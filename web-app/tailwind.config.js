/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', 'class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
  	extend: {
  		colors: {
  			background: '#FAFBFC',
  			foreground: '#0F172A',
  			ease: {
  				primary: '#035F9E',
  				accent: '#A3CF58',
  				success: '#16A34A',
  				navy: '#1B3A5C',
  				'blue-mid': '#2E75B6',
  				'blue-light': '#EFF6FF',
  				warning: '#F59E0B',
  				critical: '#EF4444',
  				pending: '#6366F1',
  				bg: '#FAFBFC',
  				surface: '#FFFFFF',
  				border: '#E5E7EB',
  				text: '#0F172A',
  				muted: '#6B7280',
  				subtle: '#9CA3AF',
  			},
  			card: {
  				DEFAULT: '#FFFFFF',
  				foreground: '#0F172A',
  			},
  			popover: {
  				DEFAULT: '#FFFFFF',
  				foreground: '#0F172A',
  			},
  			primary: {
  				DEFAULT: '#035F9E',
  				foreground: '#FFFFFF',
  			},
  			secondary: {
  				DEFAULT: '#F3F4F6',
  				foreground: '#111827',
  			},
  			muted: {
  				DEFAULT: '#F9FAFB',
  				foreground: '#6B7280',
  			},
  			accent: {
  				DEFAULT: '#A3CF58',
  				foreground: '#111827',
  			},
  			destructive: {
  				DEFAULT: '#EF4444',
  				foreground: '#FFFFFF',
  			},
  			border: '#E5E7EB',
  			input: '#E5E7EB',
  			ring: '#035F9E',
  		},
  		fontFamily: {
  			sans: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)',
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}
