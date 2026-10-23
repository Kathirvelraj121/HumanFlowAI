import { useEffect, useRef } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Heading2, Italic, List, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text (paragraphs separated by blank lines) → editor HTML. */
export const textToHtml = (text = "") =>
  text
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

const getText = (editor) => editor.getText({ blockSeparator: "\n\n" }).replace(/\n{3,}/g, "\n\n");

function ToolbarButton({ label, active, onClick, disabled, children }) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active}
        className={cn(
          "grid size-7 place-items-center rounded-[8px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 [&_svg]:size-3.5",
          active && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

function EditorToolbar({ editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), h2: e.isActive("heading", { level: 2 }),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"),
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  return (
    <div className="flex items-center gap-0.5">
      <ToolbarButton label="Bold" active={s.bold} onClick={() => chain().toggleBold().run()}><Bold /></ToolbarButton>
      <ToolbarButton label="Italic" active={s.italic} onClick={() => chain().toggleItalic().run()}><Italic /></ToolbarButton>
      <ToolbarButton label="Heading" active={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}><Heading2 /></ToolbarButton>
      <ToolbarButton label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()}><List /></ToolbarButton>
      <ToolbarButton label="Numbered list" active={s.ordered} onClick={() => chain().toggleOrderedList().run()}><ListOrdered /></ToolbarButton>
      <span className="mx-1 h-4 w-px bg-border" />
      <ToolbarButton label="Undo" disabled={!s.canUndo} onClick={() => chain().undo().run()}><Undo2 /></ToolbarButton>
      <ToolbarButton label="Redo" disabled={!s.canRedo} onClick={() => chain().redo().run()}><Redo2 /></ToolbarButton>
    </div>
  );
}

/**
 * TipTap rich-text editor that speaks plain text: `value` / `onChange` carry
 * text with blank lines between paragraphs, which is what the AI endpoints take.
 */
export function TextEditor({ value = "", onChange, placeholder = "Start typing or paste your text…", editable = true, toolbar = false, ariaLabel = "Text editor", className, toolbarSlot }) {
  const last = useRef(value);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, horizontalRule: false, link: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: textToHtml(value),
    editable,
    editorProps: { attributes: { class: "hw-prose", "aria-label": ariaLabel, spellcheck: "true" } },
    onUpdate: ({ editor: e }) => {
      const text = getText(e);
      last.current = text;
      onChange?.(text);
    },
  });

  useEffect(() => {
    if (!editor || value === last.current) return;
    last.current = value;
    editor.commands.setContent(textToHtml(value), { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      {(toolbar || toolbarSlot) && editor && (
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-1.5">
          {toolbar ? <EditorToolbar editor={editor} /> : <span />}
          {toolbarSlot}
        </div>
      )}
      <EditorContent
        editor={editor}
        className="scrollbar-thin min-h-0 flex-1 cursor-text overflow-y-auto px-6 py-5 [&>.tiptap]:min-h-full"
        onClick={() => editor?.commands.focus()}
      />
    </div>
  );
}
