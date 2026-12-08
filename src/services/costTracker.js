// src/services/costTracker.js
const usageStore = [];

export function recordApiUsage({
  userId,
  projectId = null,
  modality,
  modelName,
  promptVersion,
  unitsUsed,
  unitCostUsd,
  status = "succeeded"
}) {
  const entry = {
    id: `use_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    projectId,
    modality,
    modelName,
    promptVersion,
    unitsUsed,
    estimatedCostUsd: Number((unitsUsed * unitCostUsd).toFixed(6)),
    status,
    createdAt: new Date().toISOString()
  };
  usageStore.push(entry);
  return entry;
}

export function getWeeklyCostByUser(userId) {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const rows = usageStore.filter(
    (r) => r.userId === userId && new Date(r.createdAt).getTime() >= sevenDaysAgo
  );
  const totalCostUsd = rows.reduce((acc, r) => acc + r.estimatedCostUsd, 0);
  return { userId, windowDays: 7, totalCostUsd: Number(totalCostUsd.toFixed(6)), entries: rows };
}
