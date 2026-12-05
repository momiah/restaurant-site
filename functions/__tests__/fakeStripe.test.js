const {useFakeStripe} = require("../fakeStripe");

describe("fake Stripe is only ever used in the emulator on a demo project", () => {
  const emulator = {FUNCTIONS_EMULATOR: "true", GCLOUD_PROJECT: "demo-menudock", MENUDOCK_FAKE_STRIPE: "1"};

  it("is on in the demo emulator", () => expect(useFakeStripe(emulator)).toBe(true));
  it("is off for the production project, even in the emulator", () =>
    expect(useFakeStripe({...emulator, GCLOUD_PROJECT: "menudock-platform"})).toBe(false));
  it("is off in a deployed function", () =>
    expect(useFakeStripe({...emulator, FUNCTIONS_EMULATOR: undefined})).toBe(false));
  it("is off without the switch", () =>
    expect(useFakeStripe({...emulator, MENUDOCK_FAKE_STRIPE: undefined})).toBe(false));
});
