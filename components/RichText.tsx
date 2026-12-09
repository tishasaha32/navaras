import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import Carousel from "./Carousel";
import Metronome, { MUSIC_SYSTEMS, type MusicSystem } from "./Metronome";
import Tabs from "./Tabs";
import { AudioPlayer, VideoPlayer } from "./MediaPlayer";

const options: HTMLReactParserOptions = {
  replace(node) {
    if (!(node instanceof Element)) return;
    const { src = "", title = "", style = "" } = node.attribs;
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
      return <Metronome system={system} />;
    }
    if (node.attribs["data-layout"] === "tabs") {
      const tabs = node.children.filter((c) => c instanceof Element);
      return <Tabs tabs={tabs.map((t) => ({ title: t.attribs["data-title"] ?? "", content: domToReact(t.children as DOMNode[], options) }))} />;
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
