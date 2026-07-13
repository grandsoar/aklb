"use client"

import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { SidebarFooter, useSidebar } from "../ui/sidebar";
import { Button } from "../ui/button";


export default function SiderFooter() {
    const { state, toggleSidebar } = useSidebar()
    return (
        <SidebarFooter className="flex justify-center items-center border-t">
            <Button variant='ghost' className="w-full" onClick={toggleSidebar}>
                {state === 'collapsed' ? <ChevronsRight /> : <ChevronsLeft />}
            </Button>
        </SidebarFooter>
    )
}
