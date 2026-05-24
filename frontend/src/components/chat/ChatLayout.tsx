"use client";

import { useEffect } from "react";

import { ChatArea } from "@/components/chat/ChatArea";
import { SidebarContent } from "@/components/sidebar/SidebarContent";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useChatStore } from "@/store/chatStore";

export function ChatLayout() {
  const sidebarOpen = useChatStore((s) => s.sidebarOpen);
  const setSidebarOpen = useChatStore((s) => s.setSidebarOpen);
  const loadInitialData = useChatStore((s) => s.loadInitialData);
  const isLoading = useChatStore((s) => s.isLoading);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center text-muted-foreground">
        加载中...
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 border-r bg-sidebar md:block">
        <SidebarContent />
      </aside>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1">
        <ChatArea onOpenSidebar={() => setSidebarOpen(true)} />
      </main>
    </div>
  );
}
