import { describe, expect, it } from "vitest";
import { LOCALES, translate } from "../i18n";
import {
  canSendTestimonial,
  composeDraft,
  findCliche,
  firstName,
  isTextStep,
  openersFor,
  PLACES,
  QUIZ_STEPS,
  testimonialErrorKey,
  testimonialsPath,
  toSentence,
  traitAfterPlace,
  traitsFor,
} from "./testimonials";

describe("the draft", () => {
  it("joins the answers in the order of the questions, after what was there", () => {
    const answers = {
      story: toSentence("I will never forget the day Ana", "stayed until 11pm"),
      met: toSentence("We met when", "the deploy broke."),
    };

    expect(composeDraft("", answers)).toBe(
      "We met when the deploy broke. I will never forget the day Ana stayed until 11pm.",
    );
    expect(composeDraft(" My own words. ", { last: "Thanks!" })).toBe(
      "My own words. Thanks!",
    );
    expect(composeDraft("Kept", {})).toBe("Kept");
  });

  it.each([
    ["We met when", "  ", ""],
    ["", "Just this", "Just this."],
    ["Thank you, Ana, for", "everything!", "Thank you, Ana, for everything!"],
    ["", "Melhor pessoa 🌈", "Melhor pessoa 🌈"],
    ["", "Às 23h", "Às 23h."],
  ])("ends %j + %j as %j", (opener, answer, sentence) => {
    expect(toSentence(opener, answer)).toBe(sentence);
  });

  it("has a limit, counted as people count", () => {
    expect(canSendTestimonial("  ")).toBe(false);
    expect(canSendTestimonial("🌈".repeat(1000))).toBe(true);
    expect(canSendTestimonial("a".repeat(1001))).toBe(false);
  });
});

describe("the questions", () => {
  it("fit where the two know each other from, and always leave a way out", () => {
    for (const place of [null, ...PLACES]) {
      expect(traitsFor(place).at(-1)).toBe("other");
    }

    expect(traitsFor("life")).not.toContain("bug");
    expect(openersFor("last", "work")[0]).not.toBe(openersFor("last", "life")[0]);
  });

  it("drop the trait when the place changes or is skipped", () => {
    expect(traitAfterPlace("bug", "work", "work")).toBe("bug");
    expect(traitAfterPlace("bug", "work", "life")).toBeNull();
    expect(traitAfterPlace("bug", "work", null)).toBeNull();
    expect(traitAfterPlace("other", "study", null)).toBeNull();
    expect(traitAfterPlace("laugh", null, null)).toBe("laugh");
    expect(traitAfterPlace(null, null, "code")).toBeNull();
  });

  it("start sentences with the name of the friend", () => {
    for (const locale of LOCALES) {
      const openers = QUIZ_STEPS.filter(isTextStep).flatMap((step) => [
        ...openersFor(step, "work"),
      ]);

      expect(
        openers.every((key) => translate(locale, key, { name: "Ana" }).includes("Ana")),
      ).toBe(true);
    }

    expect(firstName("Ana Clara")).toBe("Ana");
  });
});

describe("findCliche", () => {
  it.each([
    ["Ana is a very Dedicated person", "Dedicated"],
    ["Pessoa esforçada e legal", "esforçada"],
    ["É um excelente profissional.", "excelente profissional"],
    ["She stayed until 11pm", null],
    // Part of a longer word is another word.
    ["undedicated", null],
  ])("in %j finds %j", (text, found) => {
    expect(findCliche(text)).toBe(found);
  });

  it("moves on once it is ignored", () => {
    expect(findCliche("Dedicated and proactive", ["dedicated"])).toBe("proactive");
    expect(findCliche("Dedicated", ["dedicated"])).toBeNull();
  });
});

it("explains what went wrong", () => {
  expect(testimonialErrorKey({ status: 401 })).toBe("testimonial.error.signedOut");
  expect(testimonialErrorKey({ code: "friends_only" })).toBe(
    "testimonial.error.friendsOnly",
  );
  expect(testimonialErrorKey({ code: "changed" })).toBe("testimonial.error.changed");
  expect(testimonialErrorKey(null)).toBe("testimonial.error.generic");
});

it("has an address for each page of the list", () => {
  expect(testimonialsPath("ana")).toBe("/ana/testimonials");
  expect(testimonialsPath("ana", 2)).toBe("/ana/testimonials?page=2");
});
