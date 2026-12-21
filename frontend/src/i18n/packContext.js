// Static webpack discovery of src/locales/<lang>/locale.js; nested draft folders intentionally never match.
export default require.context('../locales', true, /^\.\/[^/]+\/locale\.js$/);
