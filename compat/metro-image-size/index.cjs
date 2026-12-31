// Metro 0.86 expects a synchronous default function accepting either a path or bytes.
const { readFileSync } = require('node:fs');
const { imageSize } = require('upstream-image-size');
module.exports = input => imageSize(typeof input === 'string' ? readFileSync(input) : input);
