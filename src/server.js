// src/server.js
import http from "node:http";
import { HOOK_SCRIPT_REUSABLE_V1_0 } from "./prompts/hook_script_reusable_v1.0.js";
import { enqueueRenderJob, getJob } from "./services/jobQueue.js";
import { getWeeklyCostByUser, recordApiUsage } from "./services/costTracker.js";

const PORT = process.env.PORT || 3000;

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  const url = new URL(req.url, `http://localhost:${PORT}`);

  try {
    if (req.method === "POST" && url.pathname === "/api/generate-hooks") {
      const { userId = "usr-1", projectId = "prj-1", brandVoice, ratio = "4:5", topic, facts } = await readJsonBody(req);
      const prompt = HOOK_SCRIPT_REUSABLE_V1_0.buildPrompt({ brandVoice, ratio, topic, facts });
      recordApiUsage({
        userId,
        projectId,
        modality: "text",
        modelName: process.env.TEXT_MODEL || "text-model-default",
        promptVersion: HOOK_SCRIPT_REUSABLE_V1_0.version,
        unitsUsed: 250,
        unitCostUsd: 0.000002
      });
      res.writeHead(200);
      res.end(JSON.stringify({ promptVersion: HOOK_SCRIPT_REUSABLE_V1_0.version, prompt }));
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/jobs/render") {
      const { userId = "usr-1", projectId = "prj-1", jobType = "video_render", ratio = "9:16" } = await readJsonBody(req);
      const job = enqueueRenderJob({ userId, projectId, jobType, ratio });
      res.writeHead(202);
      res.end(JSON.stringify({ job }));
      return;
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/jobs/")) {
      const jobId = url.pathname.split("/").pop();
      const job = getJob(jobId);
      if (!job) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: "Job tidak ditemukan" }));
        return;
      }
      res.writeHead(200);
      res.end(JSON.stringify({ job }));
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/costs/weekly") {
      const userId = url.searchParams.get("userId") || "usr-1";
      res.writeHead(200);
      res.end(JSON.stringify(getWeeklyCostByUser(userId)));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: "Endpoint tidak ditemukan" }));
  } catch (err) {
    res.writeHead(400);
    res.end(JSON.stringify({ error: err.message || "Permintaan tidak valid" }));
  }
});

server.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
