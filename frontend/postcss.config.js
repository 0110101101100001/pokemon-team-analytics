import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import firstChildSpacing from './postcss-first-child.js';

export default {
  plugins: [tailwindcss, firstChildSpacing, autoprefixer],
};
