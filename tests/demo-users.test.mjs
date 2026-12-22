import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_USERS } from "../lib/demo-users.ts";

test("demo accounts seed all reviewers in the same workspace", () => {
  assert.deepEqual(
    DEMO_USERS.map(({ name, email }) => [name, email]),
    [
      ["Anya", "anya@ajaia.demo"],
      ["Gautham", "gautham@ajaia.demo"],
      ["Srikanth", "srikanth@ajaia.demo"],
    ],
  );
  assert.deepEqual(new Set(DEMO_USERS.map((user) => user.domain)), new Set(["ajaia.demo"]));
});
