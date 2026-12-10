import { Outlet } from "react-router-dom";
import Header from "./Header";

const Layout = () => {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <Header />
      <main className="min-w-0 flex-1 p-4 pb-24 lg:p-4">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
