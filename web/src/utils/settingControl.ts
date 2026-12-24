import { ref, watch, type Ref } from "vue";

/**
 * What the control of a setting shows, when the setting is saved as soon as it
 * is changed: the choice just made while it is being saved, and what is saved
 * once that is over. So a choice that was not saved goes back by itself.
 *
 * Binding the control to the saved value alone does not do that: Vue touches a
 * box only when its value changes, and after a failure it has not.
 */
export function useSettingControl<T>(saved: () => T, saving: () => boolean): Ref<T> {
  const shown = ref(saved()) as Ref<T>;

  watch(saved, (value) => {
    shown.value = value;
  });
  watch(saving, (now) => {
    if (!now) {
      shown.value = saved();
    }
  });

  return shown;
}
