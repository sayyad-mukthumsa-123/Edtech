const bands = [
  { label: "9.0 – 10.0 (Outstanding)", min: 9, max: 10 },
  { label: "8.0 – 8.9 (Excellent)", min: 8, max: 9 },
  { label: "7.0 – 7.9 (Good / Distinction)", min: 7, max: 8 },
  { label: "6.0 – 6.9 (Average / First Class)", min: 6, max: 7 },
  {
    label: "Below 6.0 (Below Average / Pass to Re-appear)",
    min: Number.NEGATIVE_INFINITY,
    max: 6,
  },
];

function findBand(value) {
  return bands.find(
    (band) =>
      value >= band.min &&
      (band.max === 10 ? value <= band.max : value < band.max),
  );
}

export function groupCgpaValues(groups) {
  const groupedBands = bands.map((band) => ({
    group: "cgpa_band",
    value: band.label,
    total_students: 0,
    placed_count: 0,
    not_placed_count: 0,
  }));
  let hasBandedValues = false;
  let outsideBandStudentCount = 0;

  for (const group of groups) {
    if (group.value === null || group.value === undefined || group.value === "") {
      continue;
    }

    const cgpa = Number(group.value);
    const band = Number.isFinite(cgpa) ? findBand(cgpa) : null;
    const studentCount = Number(group.total_students) || 0;

    if (!band) {
      outsideBandStudentCount += studentCount;
      continue;
    }

    const totals = groupedBands.find((item) => item.value === band.label);
    totals.total_students += studentCount;
    totals.placed_count += Number(group.placed_count) || 0;
    totals.not_placed_count += Number(group.not_placed_count) || 0;
    hasBandedValues = hasBandedValues || studentCount > 0;
  }

  const bandGroups = hasBandedValues
    ? groupedBands.map((group) => {
        const knownStatusCount = group.placed_count + group.not_placed_count;
        const unknownStatusCount = group.total_students - knownStatusCount;

        return {
          ...group,
          known_status_count: knownStatusCount,
          unknown_status_count: unknownStatusCount,
          placement_rate:
            knownStatusCount === 0
              ? null
              : Math.round((group.placed_count / knownStatusCount) * 10000) /
                100,
        };
      })
    : [];

  return { groups: bandGroups, outsideBandStudentCount };
}
