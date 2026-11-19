import assert from "node:assert/strict";
import { test } from "node:test";
import { groupCgpaValues } from "../src/utils/cgpaBands.js";

test("groups CGPA values at band boundaries and aggregates placement counts", () => {
  const result = groupCgpaValues([
    { value: 10, total_students: 2, placed_count: 1, not_placed_count: 1 },
    { value: 9, total_students: 3, placed_count: 2, not_placed_count: 0 },
    { value: 8.99, total_students: 2, placed_count: 1, not_placed_count: 1 },
    { value: 8, total_students: 1, placed_count: 0, not_placed_count: 1 },
    { value: 7, total_students: 1, placed_count: 1, not_placed_count: 0 },
    { value: 6, total_students: 1, placed_count: 0, not_placed_count: 0 },
    { value: 5.99, total_students: 2, placed_count: 0, not_placed_count: 1 },
    { value: 10.01, total_students: 1, placed_count: 1, not_placed_count: 0 },
  ]);

  assert.deepEqual(
    result.groups.map((group) => group.value),
    [
      "9.0 – 10.0 (Outstanding)",
      "8.0 – 8.9 (Excellent)",
      "7.0 – 7.9 (Good / Distinction)",
      "6.0 – 6.9 (Average / First Class)",
      "Below 6.0 (Below Average / Pass to Re-appear)",
    ],
  );
  assert.deepEqual(
    result.groups[0],
    {
      group: "cgpa_band",
      value: "9.0 – 10.0 (Outstanding)",
      total_students: 5,
      placed_count: 3,
      not_placed_count: 1,
      known_status_count: 4,
      unknown_status_count: 1,
      placement_rate: 75,
    },
  );
  assert.equal(result.groups[3].unknown_status_count, 1);
  assert.equal(result.groups[4].total_students, 2);
  assert.equal(result.outsideBandStudentCount, 1);
});
