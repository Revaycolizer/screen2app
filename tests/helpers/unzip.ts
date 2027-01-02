import { crc32 } from "../../packages/editor/src/client/zip.ts";

/** read a zip the way any unzip does (central directory, then each entry), checking every checksum: path -> text */
export function unzip(z: Uint8Array): Map<string, string> {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength);
  const end = z.length - 22;
  if (v.getUint32(end, true) !== 0x06054b50) throw new Error("not a zip: no end record");
  const n = v.getUint16(end + 10, true);
  let p = v.getUint32(end + 16, true);
  const got = new Map<string, string>();
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("bad central directory entry");
    const [crc, size, nameLen, at] = [v.getUint32(p + 16, true), v.getUint32(p + 24, true), v.getUint16(p + 28, true), v.getUint32(p + 42, true)];
    const name = new TextDecoder().decode(z.subarray(p + 46, p + 46 + nameLen));
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
    const data = z.subarray(start, start + size);
    if (crc32(data) !== crc) throw new Error(`checksum differs: ${name}`);
    got.set(name, new TextDecoder().decode(data));
    p += 46 + nameLen;
  }
  return got;
}
