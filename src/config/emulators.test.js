import { emulatorSettings, paymentsUrl } from "./emulators";

describe("emulator switch", () => {
  it("is off unless REACT_APP_USE_EMULATORS=1", () => {
    expect(emulatorSettings({ NODE_ENV: "development" })).toBeNull();
    expect(emulatorSettings({ NODE_ENV: "development", REACT_APP_USE_EMULATORS: "true" })).toBeNull();
    expect(paymentsUrl({})).toBe("https://us-central1-menudock-platform.cloudfunctions.net/payments");
  });

  it("points at the local emulators on a demo project when on", () => {
    const s = emulatorSettings({ NODE_ENV: "development", REACT_APP_USE_EMULATORS: "1" });
    expect(s.firebaseConfig.projectId).toBe("demo-menudock");
    expect(s.host).toBe("127.0.0.1");
    expect(s.ports.firestore).toBe(8080);
    expect(paymentsUrl({ NODE_ENV: "development", REACT_APP_USE_EMULATORS: "1" }))
      .toBe("http://127.0.0.1:5001/demo-menudock/us-central1/payments");
  });

  it("is ignored by a production build unless the build names a demo project", () => {
    expect(emulatorSettings({ NODE_ENV: "production", REACT_APP_USE_EMULATORS: "1" })).toBeNull();
    expect(
      emulatorSettings({ NODE_ENV: "production", REACT_APP_USE_EMULATORS: "1", REACT_APP_EMULATOR_PROJECT_ID: "demo-menudock" })
        .firebaseConfig.projectId
    ).toBe("demo-menudock");
  });

  it("refuses to run the emulators as a real project", () => {
    expect(() =>
      emulatorSettings({ NODE_ENV: "development", REACT_APP_USE_EMULATORS: "1", REACT_APP_EMULATOR_PROJECT_ID: "menudock-platform" })
    ).toThrow(/demo-\*/);
  });
});
