import type { GitkutReadme } from "../../types/gitkut";

const item = (text: string) => ({ tag: "li", children: [text] });

export const gitkutReadmeFixture: GitkutReadme = {
  nodes: [
    { tag: "h3", children: ["Hi, I'm Teles 👋"] },
    {
      tag: "p",
      children: [
        "I build things for the ",
        { tag: "strong", children: ["web"] },
        " and write at ",
        { tag: "a", attrs: { href: "https://github.com/teles" }, children: ["GitHub"] },
        ".",
      ],
    },
    { tag: "h4", children: ["Right now"] },
    { tag: "ul", children: ["☑ Gitkut", "☐ Sleep"].map(item) },
    { tag: "pre", children: [{ tag: "code", children: ["npx hello --teles"] }] },
    {
      tag: "table",
      children: [
        {
          tag: "tr",
          children: [
            { tag: "th", children: ["Year"] },
            { tag: "th", children: ["Site"] },
          ],
        },
        {
          tag: "tr",
          children: [
            { tag: "td", children: ["2004"] },
            { tag: "td", children: ["Orkut"] },
          ],
        },
      ],
    },
    { tag: "blockquote", children: ["Made for fun, not for addiction."] },
  ],
  truncated: false,
};
