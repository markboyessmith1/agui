"use client";

import { ChatNavPanel } from "@/components/layout/ChatNavPanel";

export default function SettingsPage() {
  return (
    <div className="flex h-screen">
      <ChatNavPanel />
      <div className="flex-1 p-8 my-4 mr-4">
        <h1 className="text-2xl font-bold mb-4">Settings</h1>
        <p className="text-gray-600">
          Settings page coming soon...
        </p>
      </div>
    </div>
  );
}
