import { BrainCircuit } from "lucide-react";
import { SidebarHeader } from "../ui/sidebar";

export default function SiderHeader() {
    return (
        <SidebarHeader className="flex flex-row items-center px-2 border-b h-14!">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
            <BrainCircuit className="h-4.5 w-4.5 text-primary-foreground" />
          </div>
            <span className="overflow-hidden whitespace-nowrap text-md font-semibold text-sidebar-foreground">AI KLB</span>
        </SidebarHeader>
    )
}