import { defineComponent, h, type PropType, type VNodeChild } from "vue";
import type { ReadmeNode } from "../../types/gitkut";

// How each element looks. An element that is not here is not shown: the API
// already keeps to this list, and this is the second lock on the same door.
const CLASSES: Record<string, string> = {
  p: "my-3",
  br: "",
  hr: "my-4 border-gitkut-line",
  h3: "mb-2 mt-5 text-lg font-bold leading-6",
  h4: "mb-2 mt-4 text-base font-bold leading-6",
  h5: "mb-1 mt-4 font-bold",
  h6: "mb-1 mt-3 text-sm font-bold text-gitkut-muted",
  strong: "font-bold",
  em: "italic",
  del: "line-through",
  sub: "",
  sup: "",
  kbd: "rounded border border-gitkut-line bg-gitkut-cardSoft px-1 font-mono text-xs",
  code: "break-words rounded bg-gitkut-cardSoft px-1 font-mono text-[13px]",
  pre: "my-3 overflow-x-auto rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 font-mono text-[13px] [&_code]:break-normal [&_code]:p-0",
  blockquote: "my-3 border-l-4 border-gitkut-line pl-3 text-gitkut-muted",
  ul: "my-3 list-disc space-y-1 pl-6",
  ol: "my-3 list-decimal space-y-1 pl-6",
  li: "",
  div: "",
  table: "my-3 block max-w-full overflow-x-auto text-sm",
  thead: "",
  tbody: "",
  tr: "",
  th: "border border-gitkut-line bg-gitkut-cardSoft px-2 py-1 font-bold",
  td: "border border-gitkut-line px-2 py-1",
  details: "my-3",
  summary: "gitkut-focus cursor-pointer rounded font-bold",
};
const ALIGN: Record<string, string> = { center: "text-center", right: "text-right" };

function render(node: ReadmeNode): VNodeChild {
  if (typeof node === "string") {
    return node;
  }

  const { tag, attrs = {} } = node;
  const children = () => (node.children ?? []).map(render);

  if (tag === "a") {
    return /^(https?:\/\/|mailto:)/i.test(attrs.href ?? "")
      ? h(
          "a",
          {
            href: attrs.href,
            target: "_blank",
            rel: "nofollow ugc noopener noreferrer",
            class: "gitkut-focus rounded text-gitkut-primary underline",
          },
          children(),
        )
      : children();
  }

  if (tag === "img") {
    return /^https:\/\/[a-z0-9-]+\.githubusercontent\.com\//.test(attrs.src ?? "")
      ? h("img", {
          src: attrs.src,
          alt: attrs.alt ?? "",
          width: attrs.width,
          height: attrs.height,
          loading: "lazy",
          class: "inline-block h-auto max-w-full",
        })
      : (attrs.alt ?? "");
  }

  if (!Object.hasOwn(CLASSES, tag)) {
    return children();
  }

  return h(
    tag,
    {
      class: [CLASSES[tag], attrs.align ? ALIGN[attrs.align] : undefined],
      start: tag === "ol" ? attrs.start : undefined,
    },
    tag === "br" || tag === "hr" ? undefined : children(),
  );
}

/** What someone wrote in their README, drawn from data and never from HTML. */
export default defineComponent({
  name: "ReadmeContent",
  props: {
    nodes: { type: Array as PropType<ReadmeNode[]>, required: true },
  },
  setup(props) {
    return () =>
      h(
        "div",
        { class: "break-words text-[15px] leading-6 text-gitkut-ink" },
        props.nodes.map(render),
      );
  },
});
