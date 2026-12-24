import { describe, expect, it, vi } from "vitest";
import { createSignOut, sessionFailed } from "./session";

const me = { username: "teles" };

describe("sessionFailed", () => {
  it("is not having an answer about who is signed in", () => {
    expect(sessionFailed(null, new Error("offline"))).toBe(true);
    expect(sessionFailed(undefined, { statusCode: 500 })).toBe(true);
  });

  it("is not the same as nobody being signed in", () => {
    expect(sessionFailed(null, null)).toBe(false);
    expect(sessionFailed(undefined, undefined)).toBe(false);
  });

  it("keeps who was there when reading the session again fails", () => {
    expect(sessionFailed(me, new Error("offline"))).toBe(false);
    expect(sessionFailed(me, null)).toBe(false);
  });
});

describe("createSignOut", () => {
  it("leaves once the session is over", async () => {
    const leave = vi.fn();
    const { signingOut, failed, signOut } = createSignOut({
      logout: () => Promise.resolve(),
      leave,
    });

    await signOut();

    expect(leave).toHaveBeenCalledOnce();
    expect(failed.value).toBe(false);
    // The button stays off while the next page loads.
    expect(signingOut.value).toBe(true);
  });

  it("says so, and stays, when the session could not be ended", async () => {
    const leave = vi.fn();
    const { signingOut, failed, signOut } = createSignOut({
      logout: () => Promise.reject(new Error("offline")),
      leave,
    });

    await signOut();

    expect(leave).not.toHaveBeenCalled();
    expect(failed.value).toBe(true);
    expect(signingOut.value).toBe(false);
  });

  it("is busy, and silent about the last time, while it tries again", async () => {
    const leave = vi.fn();
    let works = false;
    let finish = () => {};
    const { signingOut, failed, signOut } = createSignOut({
      logout: () =>
        works
          ? new Promise<void>((resolve) => {
              finish = resolve;
            })
          : Promise.reject(new Error("offline")),
      leave,
    });

    await signOut();
    expect(failed.value).toBe(true);

    works = true;
    const again = signOut();

    expect(signingOut.value).toBe(true);
    expect(failed.value).toBe(false);

    finish();
    await again;

    expect(leave).toHaveBeenCalledOnce();
    expect(failed.value).toBe(false);
  });
});
