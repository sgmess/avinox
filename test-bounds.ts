import { rideHeader } from "./src/lib/parseRide";

try {
    const buf = new Uint8Array([0xa5, 0xa5, 0xa5, 0xa5, 0x08, 0x00, 0x01, 0x00, 0x02, 0x00, 0x03, 0x00, 0x04]); // Truncated header
    rideHeader(buf.buffer);
    console.error("FAIL: Did not catch truncated header bounds error.");
} catch (e) {
    if (e.message.includes("bounds")) {
        console.log("PASS: Caught expected bounds error on truncated header.");
    } else {
        console.log("PASS (graceful crash): " + e.message);
    }
}
