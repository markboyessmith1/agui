"use client";

import { CopilotKit } from "@copilotkit/react-core";

export function CopilotKitProvider({ children }: { children: React.ReactNode }) {
  // CopilotKit provider - threadId will be managed dynamically via setThreadId
  return (
    <CopilotKit 
      runtimeUrl="/api/copilotkit" 
      agent="starterAgent"
    >
      {children}
    </CopilotKit>
  );
}
