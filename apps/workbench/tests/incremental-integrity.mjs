// SPDX-License-Identifier: MIT
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {BoundedSha256} from '../incremental-integrity.ts';

for (const size of [0,1,31,55,56,63,64,65,1000,1024*1024+23,9*1024*1024+7]) {
  const native = createHash('sha256');
  const incremental = new BoundedSha256();
  let off = 0, sequence = 0;
  while (off < size) {
    const bytes = Buffer.alloc(Math.min([1,63,4095,65283,158349][sequence % 5], size-off), sequence & 255);
    native.update(bytes); incremental.update(bytes);
    sequence++; off += bytes.length;
  }
  assert.equal(incremental.hex(), native.digest('hex'), String(size));
  assert.throws(()=>incremental.update(new Uint8Array([0])));
}
console.log('SHA-256 integrity interoperability: 11 sizes, irregular chunk boundaries');
