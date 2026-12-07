import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleFilter } from "../src/routes/recipes.js";

test("guests only see published recipes", () => {
  assert.deepEqual(visibleFilter(null), { status: "published" });
  assert.deepEqual(visibleFilter(undefined), { status: "published" });
});

test("logged-in users see published recipes plus their own drafts only", () => {
  const id = "507f1f77bcf86cd799439011";
  const f = visibleFilter({ _id: id, role: "user" });
  assert.equal(f.$or.length, 2);
  assert.deepEqual(f.$or[0], { status: "published" });
  assert.equal(String(f.$or[1].owner), id);
});

test("admins see every recipe", () => {
  assert.deepEqual(visibleFilter({ _id: "x", role: "admin" }), {});
});
