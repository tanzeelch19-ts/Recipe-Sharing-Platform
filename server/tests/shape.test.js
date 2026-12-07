import { test } from "node:test";
import assert from "node:assert/strict";
import { shapeRecipe } from "../src/utils/shape.js";

test("shapeRecipe maps a database recipe to the frontend shape", () => {
  const doc = {
    _id: "abc123",
    title: "Test",
    owner: "u1",
    status: "draft",
    ingredients: [{ name: "egg", quantity: 2, unit: "piece" }],
    steps: ["Cook"],
    savedBy: [],
    reviews: [{ _id: "r1", user: "u2", userName: "B", rating: 4, text: "" }],
  };
  const r = shapeRecipe(doc);
  assert.equal(r.id, "abc123");
  assert.equal(r.status, "draft");
  assert.equal(r.rating.avg, 4);
  assert.equal(r.rating.count, 1);
  assert.equal(r.ingredients[0].name, "egg");
});

test("shapeRecipe handles a recipe with no reviews", () => {
  const r = shapeRecipe({ _id: "x", title: "T", ingredients: [], steps: [], reviews: [], savedBy: [] });
  assert.equal(r.rating.avg, 0);
  assert.equal(r.rating.count, 0);
});
