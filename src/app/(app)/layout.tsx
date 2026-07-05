import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { Bootstrap } from "@/components/Bootstrap";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Bootstrap>
      <div className="app-shell">
        <Sidebar />
        <div className="main">
          <TopBar />
          {children}
        </div>
      </div>
    </Bootstrap>
  );
}
