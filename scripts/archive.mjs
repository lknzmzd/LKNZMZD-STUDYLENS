import fs from 'node:fs';
import { deflateRawSync } from 'node:zlib';

// Deterministic ZIP for a small tree of ordinary files. Times use the DOS epoch.
export function zip(root) {
  const blocks = [],
    central = [];
  let offset = 0;
  const crcTable = Array.from({ length: 256 }, (_, c) => {
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    return c >>> 0;
  });
  const files = fs
    .readdirSync(root, { recursive: true })
    .map((s) => s.replaceAll('\\', '/'))
    .sort();
  for (const file of files) {
    const path = root + '/' + file;
    if (!fs.lstatSync(path).isFile()) continue;
    const name = Buffer.from(file),
      bytes = fs.readFileSync(path),
      payload = deflateRawSync(bytes, { level: 9 });
    let crc = 0xffffffff;
    for (const n of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ n) & 255];
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(2048, 6);
    head.writeUInt16LE(8, 8);
    head.writeUInt16LE(33, 12);
    head.writeUInt32LE((crc ^ 0xffffffff) >>> 0, 14);
    head.writeUInt32LE(payload.length, 18);
    head.writeUInt32LE(bytes.length, 22);
    head.writeUInt16LE(name.length, 26);
    const index = Buffer.alloc(46);
    index.writeUInt32LE(0x02014b50, 0);
    index.writeUInt16LE(20, 4);
    head.copy(index, 6, 4);
    index.writeUInt32LE(offset, 42);
    central.push(index, name);
    blocks.push(head, name, payload);
    offset += head.length + name.length + payload.length;
  }
  const end = Buffer.alloc(22),
    records = Buffer.concat(central);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(records.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...blocks, records, end]);
}
