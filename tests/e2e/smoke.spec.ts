import { test, expect } from "@playwright/test";

// Smoke tests: the public funnel renders and routes are wired. These don't write
// to the database, so they're safe to run anywhere the app is served.

test("landing shows the Get started CTA", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Get started" }).first()).toBeVisible();
});

test("Get started funnel offers account creation and sign in", async ({ page }) => {
  await page.goto("/get-started");
  await expect(page.getByRole("heading", { name: /Get started with Quorin/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("login page exposes the create-account path", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /Sign in/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();
});

test("legal pages render", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of Service" })).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
});

test("health endpoint responds", async ({ request }) => {
  const res = await request.get("/api/health");
  // 200 when the DB is reachable, 503 when it isn't — both prove the route is live.
  expect([200, 503]).toContain(res.status());
  const body = await res.json();
  expect(body).toHaveProperty("status");
});
