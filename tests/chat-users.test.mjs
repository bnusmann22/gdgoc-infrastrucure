import assert from "node:assert/strict";
import test from "node:test";

const values = new Map();
globalThis.localStorage = {
  getItem(key) {
    return values.get(key) ?? null;
  },
  setItem(key, value) {
    values.set(key, value);
  },
  removeItem(key) {
    values.delete(key);
  },
};
globalThis.window = { InfraConfig: { FIREBASE: null } };

await import("../site/js/store.js");

test("chat identities use only the first name and last initial", async () => {
  const store = window.InfraStore;

  assert.deepEqual(await store.chatUsers(), []);

  store.saveProfile({ fullName: "  Aisha   Musa Bello " });
  assert.deepEqual(await store.chatUsers(), [
    { uid: "local", displayName: "Aisha", lastInitial: "B" },
  ]);

  store.saveProfile({ fullName: "Prince" });
  assert.deepEqual(await store.chatUsers(), [
    { uid: "local", displayName: "Prince", lastInitial: "" },
  ]);
});

test("local mode cannot backfill shared chat identities", async () => {
  await assert.rejects(
    window.InfraStore.backfillChatUsers([]),
    /Chat identity backfill requires Firebase mode\./,
  );
});
