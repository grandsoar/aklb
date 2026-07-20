"use client"
import * as React from "react"

import { Sidebar, SidebarRail } from "@/components/ui/sidebar"
import { NavMain } from "./nav-item"
import SiderFooter from "./sider-footer"
import SiderHeader from "./sider-header"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar {...props}>
            <SiderHeader />
            <NavMain />
            {/* <SiderFooter /> */}
            {/* <SidebarRail /> */}
        </Sidebar>
    )
}
