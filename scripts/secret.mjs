// Prints a new random SESSION_SECRET. Run: npm run secret
// It is only shown on your screen: nothing is saved or sent anywhere.
import { randomBytes } from "node:crypto";

console.log(`\nSESSION_SECRET=${randomBytes(32).toString("hex")}\n`);
