import { describe, expect, it } from "vitest";
import { nextTick, ref } from "vue";
import type { WhoCanWrite } from "../types/gitkut";
import { useSettingControl } from "./settingControl";

function setting<T>(value: T) {
  const saved = ref(value);
  const saving = ref(false);
  const shown = useSettingControl(
    () => saved.value as T,
    () => saving.value,
  );

  return { saved, saving, shown };
}

describe("useSettingControl", () => {
  it("shows what is saved", () => {
    expect(setting(true).shown.value).toBe(true);
    expect(setting<WhoCanWrite>("friends").shown.value).toBe("friends");
  });

  it("keeps the choice while it is being saved, and after it was", async () => {
    const { saved, saving, shown } = setting<WhoCanWrite>("anyone");

    shown.value = "friends";
    saving.value = true;
    await nextTick();
    expect(shown.value).toBe("friends");

    saved.value = "friends";
    saving.value = false;
    await nextTick();
    expect(shown.value).toBe("friends");
  });

  it("goes back to what is saved when the choice could not be saved", async () => {
    const { saving, shown } = setting<WhoCanWrite>("anyone");

    shown.value = "friends";
    saving.value = true;
    await nextTick();

    saving.value = false;
    await nextTick();
    expect(shown.value).toBe("anyone");
  });

  it("puts a box back as it was, ticked or not", async () => {
    for (const before of [true, false]) {
      const { saving, shown } = setting(before);

      shown.value = !before;
      saving.value = true;
      await nextTick();
      saving.value = false;
      await nextTick();

      expect(shown.value).toBe(before);
    }
  });

  it("follows what is saved when the API answers something else", async () => {
    const { saved, saving, shown } = setting<WhoCanWrite>("anyone");

    shown.value = "friends";
    saving.value = true;
    await nextTick();

    // The API has the last word on what was stored.
    saved.value = "anyone";
    saving.value = false;
    await nextTick();
    expect(shown.value).toBe("anyone");
  });

  it("follows a setting that changes somewhere else", async () => {
    const { saved, shown } = setting(false);

    saved.value = true;
    await nextTick();
    expect(shown.value).toBe(true);
  });
});
