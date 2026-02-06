"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useLiveblocksExtension, FloatingToolbar } from "@liveblocks/react-tiptap";
import {
  Bold,
  Italic,
  Strikethrough,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Undo,
  Redo,
  Code,
} from "lucide-react";

interface TiptapDocumentEditorProps {
  mode: "compact" | "full";
  initialContent?: string;
  placeholder?: string;
}

function ToolbarButton({
  onClick,
  isActive,
  disabled,
  children,
  title,
}: {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded-md transition-colors ${
        isActive
          ? "bg-gray-200 text-gray-900"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );
}

function EditorToolbar({ editor, compact = false }: { editor: ReturnType<typeof useEditor> | null; compact?: boolean }) {
  if (!editor) return null;

  const iconSize = compact ? 16 : 18;

  return (
    <div className={`flex items-center gap-0.5 flex-wrap ${compact ? "px-2 py-1.5" : "px-3 py-2"}`}>
      {/* Text formatting */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive("bold")}
        title="Bold"
      >
        <Bold size={iconSize} />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive("italic")}
        title="Italic"
      >
        <Italic size={iconSize} />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive("strike")}
        title="Strikethrough"
      >
        <Strikethrough size={iconSize} />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleCode().run()}
        isActive={editor.isActive("code")}
        title="Inline Code"
      >
        <Code size={iconSize} />
      </ToolbarButton>

      <div className="w-px h-5 bg-gray-200 mx-1" />

      {/* Headings - only show in full mode */}
      {!compact && (
        <>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            isActive={editor.isActive("heading", { level: 1 })}
            title="Heading 1"
          >
            <Heading1 size={iconSize} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            isActive={editor.isActive("heading", { level: 2 })}
            title="Heading 2"
          >
            <Heading2 size={iconSize} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            isActive={editor.isActive("heading", { level: 3 })}
            title="Heading 3"
          >
            <Heading3 size={iconSize} />
          </ToolbarButton>

          <div className="w-px h-5 bg-gray-200 mx-1" />
        </>
      )}

      {/* Lists */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive("bulletList")}
        title="Bullet List"
      >
        <List size={iconSize} />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive("orderedList")}
        title="Numbered List"
      >
        <ListOrdered size={iconSize} />
      </ToolbarButton>

      {!compact && (
        <>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            isActive={editor.isActive("blockquote")}
            title="Quote"
          >
            <Quote size={iconSize} />
          </ToolbarButton>
        </>
      )}

      <div className="w-px h-5 bg-gray-200 mx-1" />

      {/* Undo/Redo */}
      <ToolbarButton
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo"
      >
        <Undo size={iconSize} />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo"
      >
        <Redo size={iconSize} />
      </ToolbarButton>
    </div>
  );
}

export function TiptapDocumentEditor({
  mode,
  initialContent = "",
  placeholder = "Start writing...",
}: TiptapDocumentEditorProps) {
  const liveblocks = useLiveblocksExtension();

  const editor = useEditor({
    extensions: [
      liveblocks,
      StarterKit.configure({
        // Liveblocks extension handles history
        undoRedo: false,
      }),
    ],
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `prose prose-sm max-w-none focus:outline-none ${
          mode === "compact" ? "min-h-[120px]" : "min-h-[300px]"
        }`,
      },
    },
  });

  const isCompact = mode === "compact";

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className={`border-b border-gray-100 bg-gray-50/50 ${isCompact ? "rounded-t-[20px]" : "rounded-t-[24px]"}`}>
        <EditorToolbar editor={editor} compact={isCompact} />
      </div>

      {/* Editor content */}
      <div className={`flex-1 overflow-auto ${isCompact ? "p-3" : "p-4"}`}>
        <EditorContent
          editor={editor}
          className="h-full"
        />
      </div>

      {/* Floating toolbar for text selection (full mode only) */}
      {!isCompact && <FloatingToolbar editor={editor} />}
    </div>
  );
}
