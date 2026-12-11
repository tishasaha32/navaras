"use client";

import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { CharacterCount } from "@tiptap/extensions";
import { EditorContent, findParentNode, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "@/app/admin/actions";
import { MAX_AUDIO_MB, MAX_VIDEO_MB } from "@/lib/content/hub";
import CropDialog from "./CropDialog";
import { MUSIC_SYSTEMS } from "@/lib/content/music-systems";
import { Audio, CAROUSEL_RATIOS, Carousel, CarouselSlide, Column, Columns, LayoutBox, MEDIA_RATIOS, Metronome, Tab, Tabs, ResizableImage, ResizableYoutube, Video } from "./RichTextBlocks";

type Props = {
  id: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Opens the image library; resolves with the chosen image path. */
  onPickImage?: () => Promise<string | null>;
  /** Stores a cropped picture; the toolbar shows the crop button only when this is set. */
  onUploadImage?: (form: FormData) => Promise<ActionResult>;
  /** Stores an audio file; the toolbar shows the audio button only when this is set. */
  onUploadAudio?: (form: FormData) => Promise<ActionResult>;
  /** Stores a video file; the toolbar shows the upload button only when this is set. */
  onUploadVideo?: (form: FormData) => Promise<ActionResult>;
};

const TEXT_ALIGNMENTS = [
  { value: "left", label: "Align left", icon: "M4 6h16M4 12h10M4 18h14" },
  { value: "center", label: "Align centre", icon: "M4 6h16M7 12h10M5 18h14" },
  { value: "right", label: "Align right", icon: "M4 6h16M10 12h10M6 18h14" },
  { value: "justify", label: "Justify", icon: "M4 6h16M4 12h16M4 18h16" },
];

const MENU_WIDTH = 230;

const MEDIA_ALIGNMENTS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
];

/** Brand colours offered for text (kept in step with the sanitiser's allow-list). */
export const TEXT_COLOURS = [
  { label: "Default", value: "" },
  { label: "Rose", value: "#B8325A" },
  { label: "Maroon", value: "#5E1A26" },
  { label: "Saffron", value: "#C9771A" },
  { label: "Green", value: "#3F6B2A" },
  { label: "Brown", value: "#74503A" },
];

/**
 * Rich editor for course content (Natyashastra Hub lessons): headings, formatting,
 * colour and highlight, alignment, lists, quotes, links, images from the library,
 * audio, uploaded and YouTube videos, tables, two-column and bordered blocks, and carousels
 * that can hold any of those. Output is sanitised on save (lib/content/sanitize.ts).
 */
export default function RichTextEditor({ id, value, onChange, placeholder, invalid, describedBy, onPickImage, onUploadImage, onUploadAudio, onUploadVideo }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ["http", "https", "mailto", "tel"],
          HTMLAttributes: { rel: "noopener noreferrer", target: null },
        },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "Start writing…" }),
      TextStyle,
      Color,
      Highlight,
      Subscript,
      Superscript,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      ResizableImage.configure({ HTMLAttributes: { loading: "lazy" } }),
      ResizableYoutube.configure({ nocookie: true, modestBranding: true, width: 640, height: 360 }),
      TableKit.configure({ table: { resizable: true, cellMinWidth: 60 } }),
      Audio,
      Video,
      Column,
      Columns,
      LayoutBox,
      Carousel,
      CarouselSlide,
      Metronome,
      Tabs,
      Tab,
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        class: "rich rte__content",
        role: "textbox",
        "aria-multiline": "true",
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  return (
    <div className={`rte${invalid ? " rte--invalid" : ""}`}>
      {editor ? <Toolbar editor={editor} onPickImage={onPickImage} onUploadImage={onUploadImage} onUploadAudio={onUploadAudio} onUploadVideo={onUploadVideo} /> : <div className="rte__toolbar" aria-hidden="true" />}
      <EditorContent editor={editor} />
      {editor && <Footer editor={editor} />}
    </div>
  );
}

function Toolbar({ editor, onPickImage, onUploadImage, onUploadAudio, onUploadVideo }: { editor: Editor } & Pick<Props, "onPickImage" | "onUploadImage" | "onUploadAudio" | "onUploadVideo">) {
  const [uploading, setUploading] = useState<"audio" | "video" | null>(null);
  const [cropping, setCropping] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [tip, setTip] = useState<{ text: string; top: number; left: number } | null>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const carousel = findParentNode((n) => n.type.name === "carousel")(e.state.selection)?.node;
      const tabs = findParentNode((n) => n.type.name === "tabs")(e.state.selection)?.node;
      const tab = findParentNode((n) => n.type.name === "tab")(e.state.selection)?.node;
      const media = ["image", "video", "youtube"].find((type) => e.isActive(type)) ?? "";
      return {
        block: e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3" : e.isActive("heading", { level: 4 }) ? "h4" : "p",
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        strike: e.isActive("strike"),
        highlight: e.isActive("highlight"),
        sub: e.isActive("subscript"),
        sup: e.isActive("superscript"),
        color: (e.getAttributes("textStyle").color as string | undefined) ?? "",
        align: TEXT_ALIGNMENTS.find((a) => e.isActive({ textAlign: a.value })) ?? TEXT_ALIGNMENTS[0],
        bullet: e.isActive("bulletList"),
        ordered: e.isActive("orderedList"),
        quote: e.isActive("blockquote"),
        link: e.isActive("link"),
        table: e.isActive("table"),
        layout: e.isActive("layoutColumns") ? "2 columns" : e.isActive("layoutBox") ? "Bordered box" : "",
        slides: carousel?.childCount ?? 0,
        tabs: tabs?.childCount ?? 0,
        tabTitle: (tab?.attrs.title as string | undefined) ?? "",
        metronome: e.isActive("metronome"),
        metronomeSystem: e.isActive("metronome") ? ((e.getAttributes("metronome").system as string | null) ?? "") : "",
        metronomeBeats: e.isActive("metronome") ? ((e.getAttributes("metronome").beats as number | null) ?? 4) : 4,
        ratio: carousel?.attrs.ratio as string | undefined,
        media,
        mediaAlign: media ? (e.getAttributes(media).align as string) : "",
        mediaSize: media ? (e.getAttributes(media).size as string | null) : null,
        mediaRatio: media ? (e.getAttributes(media).ratio as string | null) : null,
        imageSrc: media === "image" ? (e.getAttributes("image").src as string) : "",
        imageOriginal: media === "image" ? (e.getAttributes("image").original as string | null) : null,
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  });

  const chain = () => editor.chain().focus();

  const setBlock = (v: string) => {
    if (v === "p") chain().setParagraph().run();
    else chain().setHeading({ level: Number(v[1]) as 2 | 3 | 4 }).run();
  };

  const setLink = () => {
    const prev = (editor.getAttributes("link").href as string | undefined) ?? "https://";
    const url = window.prompt("Link URL (leave empty to remove)", prev);
    if (url === null) return;
    if (url.trim() === "") return void chain().extendMarkRange("link").unsetLink().run();
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(url.trim())) return window.alert("Links must start with https://, http://, mailto: or tel:");
    chain().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const addImage = async () => {
    const src = await onPickImage?.();
    if (!src) return;
    const alt = window.prompt("Describe the image for people who can’t see it (alt text)", "") ?? "";
    chain().setImage({ src, alt }).run();
  };

  const addMedia = async (kind: "audio" | "video", file: File) => {
    const [maxMb, upload] = kind === "audio" ? [MAX_AUDIO_MB, onUploadAudio!] : [MAX_VIDEO_MB, onUploadVideo!];
    setUploadError(null);
    if (file.size > maxMb * 1024 * 1024) return setUploadError(`The ${kind} must be ${maxMb} MB or smaller.`);
    const title = window.prompt(`Name this ${kind} for people using screen readers`, file.name.replace(/\.[^.]+$/, ""));
    if (title === null) return;
    const form = new FormData();
    form.append("file", file);
    setUploading(kind);
    try {
      const res = await upload(form);
      if (!res.ok) setUploadError(res.error);
      else if (res.url && !editor.isDestroyed) chain().setMedia(kind, { src: res.url, title: title.trim() }).run();
    } catch {
      setUploadError("The upload didn’t finish. Check your connection and try again.");
    } finally {
      setUploading(null);
    }
  };

  const askTabName = (current: string) => {
    const name = window.prompt("Tab name", current);
    return name === null ? null : name.trim() || current;
  };
  const renameTab = () => {
    const title = askTabName(s.tabTitle);
    if (title !== null) chain().updateAttributes("tab", { title }).run();
  };
  const addTab = () => {
    const title = askTabName(`Tab ${s.tabs + 1}`);
    if (title !== null) chain().addTab(title).run();
  };
  const deleteTab = () => {
    if (window.confirm(`Delete the “${s.tabTitle || "this"}” tab and everything in it?`)) chain().deleteNode("tab").run();
  };

  const addVideo = () => {
    const url = window.prompt("YouTube link");
    if (!url) return;
    if (!chain().setYoutubeVideo({ src: url.trim() }).run()) window.alert("That doesn’t look like a YouTube link.");
  };

  /** One tooltip for the whole bar, fixed to the screen so the bar's edges can't cut it off. */
  const showTip = (target: EventTarget) => {
    const el = (target as HTMLElement).closest<HTMLElement>("[data-tip]");
    if (!el) return setTip(null);
    const r = el.getBoundingClientRect();
    setTip({ text: el.dataset.tip!, top: r.bottom + 6, left: Math.max(60, Math.min(r.left + r.width / 2, window.innerWidth - 60)) });
  };

  return (
    <div className="rte__toolbar" role="toolbar" aria-label="Formatting">
      <div
        className="rte__bar"
        onPointerOver={(e) => e.pointerType === "mouse" && showTip(e.target)}
        onPointerLeave={() => setTip(null)}
        onPointerDown={() => setTip(null)}
        onFocus={(e) => e.target.matches(":focus-visible") && showTip(e.target)}
        onBlur={() => setTip(null)}
        onScroll={() => setTip(null)}
      >
        <Btn label="Undo" disabled={!s.canUndo} onClick={() => chain().undo().run()}>
          <Icon d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
        </Btn>
        <Btn label="Redo" disabled={!s.canRedo} onClick={() => chain().redo().run()}>
          <Icon d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
        </Btn>
        <Sep />
        <select className="rte__select" aria-label="Text style" data-tip="Text style" value={s.block} onChange={(e) => setBlock(e.target.value)}>
          <option value="p">Paragraph</option>
          <option value="h2">Heading</option>
          <option value="h3">Subheading</option>
          <option value="h4">Small heading</option>
        </select>
        <Sep />
        <Btn label="Bold" active={s.bold} onClick={() => chain().toggleBold().run()}>
          <b>B</b>
        </Btn>
        <Btn label="Italic" active={s.italic} onClick={() => chain().toggleItalic().run()}>
          <i>I</i>
        </Btn>
        <Btn label="Underline" active={s.underline} onClick={() => chain().toggleUnderline().run()}>
          <u>U</u>
        </Btn>
        <Menu label="More text styles" active={s.strike || s.highlight || s.sub || s.sup || Boolean(s.color)} button={<span className="rte__aa">Aa</span>}>
          <Item label="Strikethrough" active={s.strike} onClick={() => chain().toggleStrike().run()} icon={<s>S</s>} />
          <Item label="Highlight" active={s.highlight} onClick={() => chain().toggleHighlight().run()} icon={<Icon d="m9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />} />
          <Item
            label="Subscript"
            active={s.sub}
            onClick={() => chain().toggleSubscript().run()}
            icon={
              <span>
                x<sub>2</sub>
              </span>
            }
          />
          <Item
            label="Superscript"
            active={s.sup}
            onClick={() => chain().toggleSuperscript().run()}
            icon={
              <span>
                x<sup>2</sup>
              </span>
            }
          />
          <div className="rte__menu-label">Text colour</div>
          {TEXT_COLOURS.map((c) => (
            <Item
              key={c.label}
              label={c.label}
              active={s.color.toLowerCase() === c.value.toLowerCase()}
              onClick={() => (c.value ? chain().setColor(c.value).run() : chain().unsetColor().run())}
              icon={<span className="rte__swatch" style={{ background: c.value || "var(--a-text)" }} />}
            />
          ))}
          <div className="rte__menu-line" />
          <Item label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()} icon={<Icon d="M6 6h12M12 6l-3 12M4 20 20 4" />} />
        </Menu>
        <Sep />
        <Menu label="Text alignment" active={s.align.value !== "left"} button={<Icon d={s.align.icon} />}>
          {TEXT_ALIGNMENTS.map((a) => (
            <Item key={a.value} label={a.label} active={s.align.value === a.value} onClick={() => chain().setTextAlign(a.value).run()} icon={<Icon d={a.icon} />} />
          ))}
        </Menu>
        <Menu label="Lists" active={s.bullet || s.ordered} button={<Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />}>
          <Item label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()} icon={<Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />} />
          <Item label="Numbered list" active={s.ordered} onClick={() => chain().toggleOrderedList().run()} icon={<Icon d="M10 6h10M10 12h10M10 18h10M4 5h1v4M4 9h2M4 15h2l-2 3h2" />} />
        </Menu>
        <Sep />
        <Btn label="Link" active={s.link} onClick={setLink}>
          <Icon d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
        </Btn>
        {onPickImage && (
          <Btn label="Image" onClick={() => void addImage()}>
            <Icon d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01" />
          </Btn>
        )}
        <Menu label="Insert audio, video, tables and layouts" button={<span className="rte__insert">Insert</span>}>
          {onUploadAudio && <Item label="Audio" disabled={Boolean(uploading)} onClick={() => audioInput.current?.click()} icon={<Icon d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />} />}
          {onUploadVideo && <Item label="Upload video" disabled={Boolean(uploading)} onClick={() => videoInput.current?.click()} icon={<Icon d="M4 5h16v14H4zM4 9h16M4 15h16M9 5v4M15 5v4M9 15v4M15 15v4" />} />}
          <Item label="YouTube video" onClick={addVideo} icon={<Icon d="M3 7.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z" />} />
          <div className="rte__menu-line" />
          <Item label="Table" onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} icon={<Icon d="M4 5h16v14H4zM4 10h16M4 15h16M10 5v14" />} />
          <Item label="Two columns" disabled={Boolean(s.layout)} onClick={() => chain().insertColumns().run()} icon={<Icon d="M4 5h7v14H4zM13 5h7v14h-7z" />} />
          <Item label="One column with border" disabled={Boolean(s.layout)} onClick={() => chain().wrapIn("layoutBox").run()} icon={<Icon d="M4 5h16v14H4zM8 10h8M8 14h8" />} />
          <Item label="Carousel" disabled={s.slides > 0 || Boolean(s.layout) || s.table} onClick={() => chain().insertCarousel().run()} icon={<Icon d="M7 5h10v14H7zM3 8v8M21 8v8" />} />
          <div className="rte__menu-line" />
          <SubMenu label="Tala metronome" disabled={s.slides > 0 || Boolean(s.layout) || s.table} icon={<Icon d="M9 3h6l4 18H5zM12 17l5-11M8 14h8" />}>
            <Item label="All systems" onClick={() => chain().insertMetronome().run()} icon={<Icon d="M4 6h16M4 12h16M4 18h16" />} />
            <div className="rte__menu-line" />
            {MUSIC_SYSTEMS.filter((m) => m.value !== "simple").map((m) => (
              <Item key={m.value} label={m.label} onClick={() => chain().insertMetronome(m.value).run()} icon={<span className="rte__dot" />} />
            ))}
          </SubMenu>
          <Item
            label="Simple metronome"
            disabled={s.slides > 0 || Boolean(s.layout) || s.table}
            onClick={() => chain().insertMetronome("simple").run()}
            icon={<Icon d="M12 4v4M5 20h14M8 20l4-12 4 12M12 12l4-5" />}
          />
          <Item label="Tabs" disabled={s.tabs > 0 || s.slides > 0 || Boolean(s.layout) || s.table} onClick={() => chain().insertTabs().run()} icon={<Icon d="M3 9h18v11H3zM3 9V5h6v4M9 5h6v4" />} />
          <Item label="Quote or shloka" active={s.quote} onClick={() => chain().toggleBlockquote().run()} icon={<Icon d="M7 7h4v4H8v3M14 7h4v4h-3v3" />} />
          <Item label="Divider" onClick={() => chain().setHorizontalRule().run()} icon={<Icon d="M4 12h16" />} />
        </Menu>
      </div>

      {onUploadAudio && <FileInput ref={audioInput} label="Audio file" accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" onFile={(f) => void addMedia("audio", f)} />}
      {onUploadVideo && <FileInput ref={videoInput} label="Video file" accept=".mp4,.webm,video/mp4,video/webm" onFile={(f) => void addMedia("video", f)} />}

      {tip && (
        <div className="rte__tip" role="tooltip" style={{ top: tip.top, left: tip.left }}>
          {tip.text}
        </div>
      )}

      {s.table && (
        <div className="rte__table-tools" role="group" aria-label="Table">
          <span>Table:</span>
          <TextBtn onClick={() => chain().addRowAfter().run()}>+ Row</TextBtn>
          <TextBtn onClick={() => chain().addColumnAfter().run()}>+ Column</TextBtn>
          <TextBtn onClick={() => chain().deleteRow().run()}>− Row</TextBtn>
          <TextBtn onClick={() => chain().deleteColumn().run()}>− Column</TextBtn>
          <TextBtn onClick={() => chain().toggleHeaderRow().run()}>Header row</TextBtn>
          <TextBtn onClick={() => chain().mergeOrSplit().run()}>Merge / split</TextBtn>
          <TextBtn danger onClick={() => chain().deleteTable().run()}>
            Delete table
          </TextBtn>
          <span className="rte__table-hint">Drag a column’s edge to resize it</span>
        </div>
      )}

      {s.layout && (
        <div className="rte__table-tools" role="group" aria-label="Layout">
          <span>{s.layout}:</span>
          <TextBtn onClick={() => chain().unsetLayout().run()}>Remove layout, keep content</TextBtn>
          {s.layout === "2 columns" && <span className="rte__table-hint">Drag the bar between the columns to resize them</span>}
        </div>
      )}

      {s.media && (
        <div className="rte__table-tools" role="group" aria-label={s.media === "image" ? "Image" : "Video"}>
          <span>{s.media === "image" ? "Image:" : "Video:"}</span>
          {MEDIA_ALIGNMENTS.map(({ value, label }) => (
            <TextBtn key={value} active={s.mediaAlign === value} onClick={() => chain().updateAttributes(s.media, { align: value }).run()}>
              {label}
            </TextBtn>
          ))}
          {s.mediaSize && <TextBtn onClick={() => chain().updateAttributes(s.media, { size: null }).run()}>Reset size</TextBtn>}
          {s.imageSrc && onUploadImage && <TextBtn onClick={() => setCropping(s.imageOriginal ?? s.imageSrc)}>Crop</TextBtn>}
          {s.imageOriginal && <TextBtn onClick={() => chain().updateAttributes("image", { src: s.imageOriginal, original: null }).run()}>Undo crop</TextBtn>}
          <span>Shape:</span>
          <TextBtn active={!s.mediaRatio} onClick={() => chain().updateAttributes(s.media, { ratio: null }).run()}>
            Original
          </TextBtn>
          {MEDIA_RATIOS.map((ratio) => (
            <TextBtn key={ratio} active={s.mediaRatio === ratio} onClick={() => chain().updateAttributes(s.media, { ratio }).run()}>
              {ratio}
            </TextBtn>
          ))}
        </div>
      )}

      {cropping && onUploadImage && (
        <CropDialog
          src={cropping}
          onUpload={onUploadImage}
          onCropped={(src) => {
            // The crop already sets the picture's shape, so a shape picked earlier would cut it again.
            chain().updateAttributes("image", { src, original: cropping, ratio: null }).run();
            setCropping(null);
          }}
          onClose={() => setCropping(null)}
        />
      )}

      {s.slides > 0 && (
        <div className="rte__table-tools" role="group" aria-label="Carousel">
          <span>Carousel:</span>
          {CAROUSEL_RATIOS.map((ratio) => (
            <TextBtn key={ratio} active={s.ratio === ratio} onClick={() => chain().updateAttributes("carousel", { ratio }).run()}>
              {ratio}
            </TextBtn>
          ))}
          <TextBtn onClick={() => chain().addSlide().run()}>+ Slide</TextBtn>
          {s.slides > 1 && <TextBtn onClick={() => chain().deleteNode("carouselSlide").run()}>− Slide</TextBtn>}
          <TextBtn onClick={() => chain().unsetCarousel().run()}>Remove carousel, keep content</TextBtn>
          <TextBtn danger onClick={() => chain().deleteNode("carousel").run()}>
            Delete carousel
          </TextBtn>
        </div>
      )}

      {s.tabs > 0 && (
        <div className="rte__table-tools" role="group" aria-label="Tabs">
          <span>Tabs{s.tabTitle ? ` · ${s.tabTitle}` : ""}:</span>
          <TextBtn onClick={renameTab}>Rename tab</TextBtn>
          <TextBtn onClick={addTab}>+ Tab</TextBtn>
          {s.tabs > 1 && <TextBtn onClick={deleteTab}>− Tab</TextBtn>}
          <TextBtn onClick={() => chain().unsetTabs().run()}>Remove tabs, keep content</TextBtn>
          <TextBtn danger onClick={() => window.confirm("Delete all the tabs and everything in them?") && chain().deleteNode("tabs").run()}>
            Delete tabs
          </TextBtn>
        </div>
      )}

      {s.metronome && (
        <div className="rte__table-tools" role="group" aria-label="Metronome">
          <label className="rte__inline-field">
            <span>Metronome tala system:</span>
            <select value={s.metronomeSystem} onChange={(e) => chain().updateAttributes("metronome", { system: e.target.value || null }).run()}>
              <option value="">All systems</option>
              {MUSIC_SYSTEMS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          {s.metronomeSystem === "simple" && (
            <label className="rte__inline-field">
              <span>Default beats:</span>
              <select value={s.metronomeBeats} onChange={(e) => chain().updateAttributes("metronome", { beats: Number(e.target.value) }).run()}>
                {Array.from({ length: 32 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {uploading && (
        <div className="rte__table-tools" role="status">
          Uploading {uploading}…
        </div>
      )}
      {uploadError && (
        <div className="rte__table-tools" role="alert" style={{ color: "var(--a-danger)" }}>
          {uploadError}
          <TextBtn onClick={() => setUploadError(null)}>Dismiss</TextBtn>
        </div>
      )}
    </div>
  );
}

function Footer({ editor }: { editor: Editor }) {
  const words = useEditorState({ editor, selector: ({ editor: e }) => e.storage.characterCount.words() as number });
  const minutes = Math.max(1, Math.round(words / 200));
  return (
    <div className="rte__footer" aria-live="polite">
      {words} {words === 1 ? "word" : "words"} · about {minutes} min read
    </div>
  );
}

function Sep() {
  return <span className="rte__sep" aria-hidden="true" />;
}

function Btn({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="rte__btn"
      aria-label={label}
      data-tip={label}
      aria-pressed={active ?? undefined}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Kept outside the Insert menu, which closes before the browser's file picker returns. */
function FileInput({ ref, label, accept, onFile }: { ref: React.Ref<HTMLInputElement>; label: string; accept: string; onFile: (file: File) => void }) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      aria-label={label}
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
        e.target.value = "";
      }}
    />
  );
}

/** A dropdown fixed to the screen, so the scrolling toolbar can't cut it off. */
function Menu({ label, active, button, children }: { label: string; active?: boolean; button: ReactNode; children: ReactNode }) {
  const [at, setAt] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menu.current?.contains(target) && !trigger.current?.contains(target)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    };
    const onScroll = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [at]);

  const toggle = () => {
    const r = trigger.current!.getBoundingClientRect();
    setAt(at ? null : { top: r.bottom + 4, left: Math.max(8, Math.min(r.left, window.innerWidth - MENU_WIDTH - 8)), maxHeight: window.innerHeight - r.bottom - 12 });
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="rte__btn rte__btn--menu"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={Boolean(at)}
        data-tip={label}
        data-active={active || undefined}
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
      >
        {button}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {at && (
        <div
          ref={menu}
          className="rte__menu"
          role="menu"
          aria-label={label}
          style={{ ...at, width: MENU_WIDTH }}
          onClick={(e) => {
            const button = (e.target as HTMLElement).closest("button");
            if (button && !button.hasAttribute("aria-haspopup")) setAt(null);
          }}
        >
          {children}
        </div>
      )}
    </>
  );
}

/** An item in a Menu that opens a second list beside it, on hover or click (and the arrow keys). */
function SubMenu({ label, icon, disabled, children }: { label: string; icon: ReactNode; disabled?: boolean; children: ReactNode }) {
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef<number>(0);

  const open = () => {
    window.clearTimeout(closing.current);
    if (disabled || at) return;
    const r = trigger.current!.getBoundingClientRect();
    const right = r.right + 4 + MENU_WIDTH <= window.innerWidth;
    setAt({ top: Math.min(r.top - 6, window.innerHeight - 340), left: right ? r.right + 4 : r.left - MENU_WIDTH - 4 });
  };
  // A short delay lets the pointer cross the gap between the item and the list.
  const close = () => {
    closing.current = window.setTimeout(() => setAt(null), 200);
  };
  useEffect(() => () => window.clearTimeout(closing.current), []);

  return (
    <div onMouseEnter={open} onMouseLeave={close}>
      <button
        ref={trigger}
        type="button"
        className="rte__item"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={Boolean(at)}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (at ? setAt(null) : open())}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            open();
            requestAnimationFrame(() => panel.current?.querySelector("button")?.focus());
          }
        }}
      >
        <span className="rte__item-icon">{icon}</span>
        {label}
        <span className="rte__item-more" aria-hidden="true">
          ›
        </span>
      </button>
      {at && (
        <div
          ref={panel}
          className="rte__menu"
          role="menu"
          aria-label={label}
          style={{ ...at, width: MENU_WIDTH }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              setAt(null);
              trigger.current?.focus();
            }
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function Item({ label, icon, active, disabled, onClick }: { label: string; icon: ReactNode; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="rte__item"
      role={active === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <span className="rte__item-icon">{icon}</span>
      {label}
    </button>
  );
}

function TextBtn({ onClick, active, danger, children }: { onClick: () => void; active?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      className="rte__text-btn"
      aria-pressed={active}
      style={danger ? { color: "var(--a-danger)" } : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
