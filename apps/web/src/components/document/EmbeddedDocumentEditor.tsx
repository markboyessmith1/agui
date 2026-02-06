"use client";

import { memo, useState, useCallback } from "react";
import { createClient } from "@liveblocks/client";
import { createRoomContext, ClientSideSuspense } from "@liveblocks/react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Undo,
  Redo,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

// Create a separate Liveblocks client for embedded documents
// This avoids the "cannot nest LiveblocksProvider" error
const embeddedClient = createClient({
  publicApiKey: process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY || "pk_dev_SBDCv0nFaLLXSIobGG11803j7P7KT2DkNqhZHFLrNN8pZgZO6jPinSWuwlLvQfZP",
});

// Create a separate room context for embedded documents
const {
  suspense: {
    RoomProvider: EmbeddedRoomProvider,
  },
} = createRoomContext(embeddedClient);

interface EmbeddedDocumentEditorProps {
  roomId: string;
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
      className={`p-1 rounded transition-colors ${
        isActive
          ? "bg-gray-200 text-gray-900"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );
}

function CompactToolbar({ editor }: { editor: ReturnType<typeof useEditor> | null }) {
  if (!editor) return null;

  const iconSize = 14;

  return (
    <div className="flex items-center gap-0.5 px-2 py-1 border-b border-gray-100 bg-gray-50/50">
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

      <div className="w-px h-4 bg-gray-200 mx-1" />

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

      <div className="w-px h-4 bg-gray-200 mx-1" />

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

// Inner editor component that uses the Liveblocks extension
function EmbeddedEditorContent({
  initialContent,
  placeholder,
}: {
  initialContent: string;
  placeholder: string;
}) {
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
        class: "prose prose-sm max-w-none focus:outline-none min-h-[100px] p-3",
      },
    },
  });

  return (
    <div className="flex flex-col h-full">
      <CompactToolbar editor={editor} />
      <div className="flex-1 overflow-auto">
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}

function EmbeddedDocumentEditorInner({
  roomId,
  initialContent = "",
  placeholder = "Start writing...",
}: EmbeddedDocumentEditorProps) {
  return (
    <EmbeddedRoomProvider id={`embedded-doc-${roomId}`}>
      <ClientSideSuspense
        fallback={<LoadingSpinner size="sm" className="h-full" />}
      >
        <EmbeddedEditorContent
          initialContent={initialContent}
          placeholder={placeholder}
        />
      </ClientSideSuspense>
    </EmbeddedRoomProvider>
  );
}

export const EmbeddedDocumentEditor = memo(EmbeddedDocumentEditorInner);
