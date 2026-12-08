// src/services/jobQueue.js & src/workers/videoRenderWorker.js
import { recordApiUsage } from "./costTracker.js";

const jobs = new Map();
const queue = [];
let activeWorkers = 0;
const MAX_CONCURRENT_WORKERS = 2;

export function enqueueRenderJob({ userId, projectId, jobType = "video_render", ratio = "9:16" }) {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const job = {
    id,
    userId,
    projectId,
    jobType,
    ratio,
    status: "queued",
    progressPct: 0,
    outputUrl: null,
    errorMessage: null,
    retryCount: 0,
    createdAt: new Date().toISOString()
  };
  jobs.set(id, job);
  queue.push(id);
  drainQueue();
  return job;
}

export function getJob(jobId) {
  return jobs.get(jobId) || null;
}

function drainQueue() {
  while (activeWorkers < MAX_CONCURRENT_WORKERS && queue.length > 0) {
    const jobId = queue.shift();
    activeWorkers += 1;
    runVideoWorker(jobId).finally(() => {
      activeWorkers -= 1;
      drainQueue();
    });
  }
}

async function runVideoWorker(jobId) {
  const job = jobs.get(jobId);
  if (!job) return;
  job.status = "processing";
  job.progressPct = 30;

  try {
    await new Promise((r) => setTimeout(r, 800));
    job.progressPct = 75;
    await new Promise((r) => setTimeout(r, 800));

    job.status = "completed";
    job.progressPct = 100;
    job.outputUrl = `/exports/${job.projectId}-${job.ratio.replace(":", "x")}.mp4`;

    recordApiUsage({
      userId: job.userId,
      projectId: job.projectId,
      modality: "video",
      modelName: process.env.VIDEO_MODEL || "video-renderer-v1",
      promptVersion: "reusable_scene_v1.0",
      unitsUsed: 15, // detik durasi
      unitCostUsd: 0.01,
      status: "succeeded"
    });
  } catch (err) {
    if (job.retryCount < 1) {
      job.retryCount += 1;
      job.status = "queued";
      queue.unshift(job.id);
    } else {
      job.status = "failed";
      job.errorMessage = err.message || "Gagal memproses render video.";
    }
  }
}
