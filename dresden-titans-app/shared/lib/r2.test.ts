import { test } from "node:test";
import assert from "node:assert/strict";
import { createUploadTarget, isOwnUpload } from "./r2";

Object.assign(process.env, {
  R2_ENDPOINT: "https://konto.r2.cloudflarestorage.com",
  R2_ACCESS_KEY_ID: "test",
  R2_SECRET_ACCESS_KEY: "test",
  R2_BUCKET_NAME: "bucket",
  R2_PUBLIC_DOMAIN: "https://videos.example.com/", // Schrägstrich am Ende darf nicht stören
});

test("Upload-Link bindet Format und Größe und enthält keine Prüfsumme", async () => {
  const { uploadUrl, fileUrl } = await createUploadTarget("videos", "user1", { type: "video/quicktime", size: 5 });
  const { searchParams } = new URL(uploadUrl);
  assert.equal(searchParams.get("X-Amz-SignedHeaders"), "content-length;content-type;host");
  assert.equal(searchParams.get("X-Amz-Expires"), "60");
  assert.ok(![...searchParams.keys()].some((name) => name.includes("checksum")), uploadUrl);
  assert.match(fileUrl, /^https:\/\/videos\.example\.com\/videos\/user1\/[0-9a-f-]{36}\.mov$/);
});

test("nur eigene Uploads aus dem passenden Ordner gelten", async () => {
  const { fileUrl } = await createUploadTarget("videos", "user1", { type: "video/mp4", size: 5 });
  assert.ok(isOwnUpload(fileUrl, "videos", "user1"));
  assert.ok(!isOwnUpload(fileUrl, "videos", "user"));
  assert.ok(!isOwnUpload(fileUrl, "posters", "user1"));
  assert.ok(!isOwnUpload("https://videos.example.com.boese.de/videos/user1/a.mp4", "videos", "user1"));
});

test("fehlende oder unvollständige Domain fällt vor dem Upload auf", async () => {
  const domain = process.env.R2_PUBLIC_DOMAIN;
  for (const value of ["", "videos.example.com"]) {
    process.env.R2_PUBLIC_DOMAIN = value;
    await assert.rejects(createUploadTarget("videos", "user1", { type: "video/mp4", size: 5 }));
  }
  process.env.R2_PUBLIC_DOMAIN = domain;
});
