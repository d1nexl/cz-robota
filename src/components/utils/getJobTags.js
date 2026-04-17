export const getJobTags = (job) => {
  const priorityTags = [
    job?.housing === "provide" && { label: "Житло", color: "green" },
    job?.medical_insurance === true && {
      label: "Медстраховка",
      color: "green",
    },
    job?.advances === true && { label: "Аванси", color: "amber" },

    job?.gender_audience === "male" && { label: "Для чоловіків" },
    job?.gender_audience === "female" && { label: "Для жінок" },
    job?.gender_audience === "all" && { label: "Для всіх" },
  ].filter(Boolean);

  const customTags = (job?.tags || [])
    .map((tag) =>
      typeof tag === "object"
        ? { label: tag.label, color: tag.color || null }
        : { label: tag }
    )
    // ❗ фільтр щоб не було "TOP"
    .filter((tag) => {
  const label = tag.label
    ?.toLowerCase()
    .replace(/🔥/g, "")
    .trim();

  return label !== "top";
});

  const allTags = [...priorityTags, ...customTags];

  return allTags.filter(
    (tag, index, arr) =>
      arr.findIndex(
        (t) =>
          (t.label || "").toLowerCase().trim() ===
          (tag.label || "").toLowerCase().trim()
      ) === index
  );
};