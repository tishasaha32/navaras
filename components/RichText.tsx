import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import Carousel from "./Carousel";
import Metronome from "./Metronome";
import { MUSIC_SYSTEMS, type MusicSystem } from "@/lib/content/music-systems";
import Tabs from "./Tabs";
import { AudioPlayer, VideoPlayer } from "./MediaPlayer";
import { WIDE, img } from "@/lib/img";

/** A short, stable hash of a node's text, so ids match between the server and the browser. */
function textHash(nodes: DOMNode[]): string {
  let h = 5381;
  const walk = (list: DOMNode[]) => {
    for (const n of list) {
      if ("data" in n && typeof n.data === "string") for (let i = 0; i < n.data.length; i++) h = ((h << 5) + h + n.data.charCodeAt(i)) | 0;
      if (n instanceof Element) walk(n.children as DOMNode[]);
    }
  };
  walk(nodes);
  return (h >>> 0).toString(36);
}

const options: HTMLReactParserOptions = {
  replace(node) {
    if (!(node instanceof Element)) return;
    const { src = "", title = "", style = "" } = node.attribs;
    // Lesson pictures: a right-sized WebP or AVIF instead of the full upload.
    if (node.name === "img") {
      const props = attributesToProps(node.attribs);
      return <img {...props} {...img(src, "(max-width: 900px) 100vw, 860px", WIDE)} alt={node.attribs.alt ?? ""} loading="lazy" decoding="async" />;
    }
    if (node.name === "audio") return <AudioPlayer src={src} title={title} />;
    if (node.name === "video") return <VideoPlayer src={src} title={title} size={/width:\s*(\d+%)/.exec(style)?.[1]} align={node.attribs["data-align"]} ratio={node.attribs["data-ratio"]} />;
    if (node.name === "table") {
      return (
        <div className="table-scroll">
          <table {...attributesToProps(node.attribs)}>{domToReact(node.children as DOMNode[], options)}</table>
        </div>
      );
    }
    if (node.attribs["data-layout"] === "metronome") {
      const system = MUSIC_SYSTEMS.find((m) => m.value === node.attribs["data-system"])?.value as MusicSystem | undefined;
      const beats = Number(node.attribs["data-beats"]);
      return <Metronome system={system} beats={system === "simple" && beats ? beats : undefined} />;
    }
    if (node.attribs["data-layout"] === "tabs") {
      const tabs = node.children.filter((c) => c instanceof Element);
      return <Tabs id={`tabs-${textHash(node.children as DOMNode[])}`} tabs={tabs.map((t) => ({ title: t.attribs["data-title"] ?? "", content: domToReact(t.children as DOMNode[], options) }))} />;
    }
    if (node.attribs["data-layout"] === "carousel") {
      const slides = node.children.filter((c) => c instanceof Element);
      return <Carousel ratio={node.attribs["data-ratio"]} slides={slides.map((s) => domToReact(s.children as DOMNode[], options))} />;
    }
  },
};

/** Renders admin-authored HTML. It is sanitised when saved (lib/content/sanitize.ts). */
export default function RichText({ html, className = "" }: { html: string; className?: string }) {
  if (!html) return null;
  return <div className={`rich ${className}`.trim()}>{parse(html, options)}</div>;
}
