"use client";

import { PageHeader } from "@/components/PageHeader";
import { Bot } from "lucide-react";
import dynamic from 'next/dynamic';
import { Skeleton } from "@/components/ui/skeleton";

const ChatInterface = dynamic(
  () => import('@/components/ai/ChatInterface').then(mod => mod.ChatInterface),
  { 
    ssr: false,
    loading: () => <ChatInterfaceSkeleton />
  }
);

function ChatInterfaceSkeleton() {
    return (
        <div className="w-full h-full flex flex-col shadow-xl border rounded-lg">
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                {/* AI Welcome Message Skeleton */}
                <div className="flex items-end gap-2">
                    <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
                    <div className="max-w-[85%] lg:max-w-[75%] p-3 rounded-xl shadow bg-muted">
                        <Skeleton className="h-4 w-64 mb-2" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                </div>
            </div>
            <div className="border-t p-4 space-y-3 bg-background">
                {/* Inputs Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Skeleton className="h-10 w-full rounded-md" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>
                {/* Textarea and Send Button Skeleton */}
                <div className="flex items-center gap-2">
                    <Skeleton className="h-10 flex-1 rounded-md" />
                    <Skeleton className="h-10 w-10 rounded-md" />
                </div>
            </div>
        </div>
    )
}

export default function AiAssistantPage() {
  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Molecular Tumor Board Assistant"
        description="Generate tumor-board-style reports by integrating omics, clinical data, and medical guidelines."
        icon={Bot}
      />
      <div className="flex-1 min-h-0"> {/* This allows ChatInterface to take up remaining height */}
        <ChatInterface />
      </div>
    </div>
  );
}
