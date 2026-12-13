// Website journeys. Run them all with: npm --prefix e2e run journeys
// (builds the site for the emulators, starts the seeded emulators, runs the tests).
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  // One shared set of emulators, reseeded before every test: run one at a time.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // The demo restaurants are in London (E1); delivery checks the customer's location.
    geolocation: { latitude: 51.5202, longitude: -0.0779 },
    permissions: ["geolocation"],
  },
  webServer: {
    command: "node serve.js",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
});
