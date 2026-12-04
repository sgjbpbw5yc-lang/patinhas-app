import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activateToken, createCapability, isTrackingToken, pendingDonation,
  readActiveToken, readDonations, saveDonation, trackingLink,
} from "../src/lib/donationTracking.js";

const memory = () => {
  const values = new Map();
  return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
};
const shelterId = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";

test("a capability is 256 random bits and the idempotency key is a distinct UUID", () => {
  const fake = { getRandomValues: bytes => { bytes.fill(0x42); return bytes; } };
  const { token, clientKey } = createCapability(fake);
  assert.equal(token, "42".repeat(32));
  assert.match(clientKey, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(isTrackingToken(clientKey), false);
});

test("pending order persists before network call and reuses both credentials on retry", () => {
  const storage = memory();
  const record = { token: "a".repeat(64), clientKey: "33333333-3333-4333-8333-333333333333", shelterId, itemId, code: null };
  saveDonation(record, storage);
  assert.deepEqual(pendingDonation(shelterId, itemId, storage), record);
  saveDonation({ ...record, code: "PAT-K7M2X" }, storage);
  assert.equal(pendingDonation(shelterId, itemId, storage), null);
  assert.equal(readDonations(storage).length, 1);
});

test("storage failure stops creation and the secret stays out of the URL path", () => {
  const record = { token: "f".repeat(64), clientKey: "33333333-3333-4333-8333-333333333333", shelterId, itemId, code: null };
  assert.throws(() => saveDonation(record, { getItem: () => null, setItem: () => { throw Error("quota"); } }), /quota/);
  const link = trackingLink(record.token, "https://patinhas.test");
  assert.equal(link, `https://patinhas.test/doacao#${record.token}`);
  assert.equal(new URL(link).pathname, "/doacao");
  assert.equal(new URL(link).search, "");
});

test("refresh token survives only in tab session and invalid tokens cannot activate", () => {
  const session = memory();
  assert.equal(activateToken("x", session), false);
  assert.equal(readActiveToken(session), null);
  assert.equal(activateToken("b".repeat(64), session), true);
  assert.equal(readActiveToken(session), "b".repeat(64));
});
