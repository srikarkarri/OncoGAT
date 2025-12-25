// This file is being renamed to src/app/(app)/molecular-tumor-board-assistant/page.tsx
import { PageHeader } from "@/components/PageHeader";
import { ChatInterface } from "@/components/ai/ChatInterface";
import { Bot } from "lucide-react";

export default function MolecularTumorBoardAssistantPage() {
  return (
    <div className="flex flex-col h-full">
      <PageHeader 
        title="Molecular Tumor Board Assistant"
        description="Interact with an AI assistant for diagnosis, prognosis, and treatment planning."
        icon={Bot}
      />
      <div className="flex-1 min-h-0"> {/* This allows ChatInterface to take up remaining height */}
        <ChatInterface />
      </div>
    </div>
  );
}
