// query-string 7 calls the decoder directly. The patched version uses an ESM default export.
const decoder = require('upstream-decode-uri-component');
module.exports = decoder.default || decoder;
