import { test } from "node:test";
import assert from "node:assert/strict";
import { RIDE_HEADER_BYTES, crc16, parseRide } from "./src/lib/parseRide.ts";

// Use the ride layout and CRC defined by src/lib/parseRide.ts.
function frame(payload: number[]) {
  const bytes = Uint8Array.from(payload);
  const buffer = new Uint8Array(bytes.length + 6);
  const view = new DataView(buffer.buffer);
  view.setUint16(0, 0x02eb, true);
  view.setUint16(2, bytes.length, true);
  buffer.set(bytes, 4);
  view.setUint16(4 + bytes.length, crc16(bytes), true);
  return buffer;
}

// Field 72 (timestamp) uses wire type 0. Timestamps 1–3 are synthetic.
const timestamp = (value: number) => [0xc0, 0x04, value];

for (const [wire, truncatedField] of [
  [1, [0x09, ...new Array<number>(7).fill(0)]],
  [2, [0x0a, 2, 0]],
  [5, [0x0d, 0, 0, 0]],
] as const) {
  test(`drops a truncated wire type ${wire} field and keeps adjacent samples`, () => {
    const frames = [
      frame(timestamp(1)),
      frame([...timestamp(2), ...truncatedField]),
      frame(timestamp(3)),
    ];
    const file = new Uint8Array(RIDE_HEADER_BYTES + frames.reduce((sum, item) => sum + item.length, 0));
    const header = new DataView(file.buffer);
    header.setUint32(0, 0xa5a5a5a5, true);
    header.setUint32(10, 1, true);
    header.setUint32(14, 3, true);

    let offset = RIDE_HEADER_BYTES;
    for (const item of frames) {
      file.set(item, offset);
      offset += item.length;
    }

    const ride = parseRide(file.buffer);
    assert.equal(ride.checksumsVerified, true);
    assert.equal(ride.badFrames, 1);
    assert.deepEqual(ride.samples.map(({ t }) => t), [1, 3]);
  });
}
