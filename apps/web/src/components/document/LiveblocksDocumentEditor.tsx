"use client";

import { LiveblocksProvider, RoomProvider, ClientSideSuspense } from "@liveblocks/react/suspense";
import { TiptapDocumentEditor } from "./TiptapDocumentEditor";

interface LiveblocksDocumentEditorProps {
  roomId: string;
  mode: "compact" | "full";
  initialContent?: string;
  placeholder?: string;
}

function LoadingFallback({ mode }: { mode: "compact" | "full" }) {
  const isCompact = mode === "compact";
  
  return (
    <div className={`flex items-center justify-center ${isCompact ? "h-[120px]" : "h-full"}`}>
      <div className="flex items-center gap-2 text-gray-400">
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <span className="text-sm">Loading editor...</span>
      </div>
    </div>
  );
}

export function LiveblocksDocumentEditor({
  roomId,
  mode,
  initialContent = "",
  placeholder,
}: LiveblocksDocumentEditorProps) {
  const publicKey = process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY || "pk_dev_SBDCv0nFaLLXSIobGG11803j7P7KT2DkNqhZHFLrNN8pZgZO6jPinSWuwlLvQfZP";

  return (
    <LiveblocksProvider publicApiKey={publicKey}>
      <RoomProvider id={roomId}>
        <ClientSideSuspense fallback={<LoadingFallback mode={mode} />}>
          <TiptapDocumentEditor
            mode={mode}
            initialContent={initialContent}
            placeholder={placeholder}
          />
        </ClientSideSuspense>
      </RoomProvider>
    </LiveblocksProvider>
  );
}
