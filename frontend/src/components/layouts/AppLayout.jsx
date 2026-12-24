import { Outlet } from "react-router-dom";
import TopAppBar from "./TopAppBar";
import FloatingMenu from "./FloatingMenu";
import FloatingUploadStatus from "./FloatingUploadStatus";

function AppLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <TopAppBar />

      <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        <Outlet />
      </main>

      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
        <FloatingUploadStatus />
        <FloatingMenu />
      </div>
    </div>
  );
}

export default AppLayout;
