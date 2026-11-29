const config = {
  '*.{js,jsx,mjs,ts,tsx}': ['prettier --check', 'eslint --max-warnings=0'],
  '*.{json,md,css,yml,yaml}': ['prettier --check'],
};

export default config;
