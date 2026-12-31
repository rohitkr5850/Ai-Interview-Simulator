import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

const Layout = ({ children }) => (
  <div className="app-shell flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink)]">
    <Navbar />
    <div className="studio-main w-full min-w-0 flex-1">{children}</div>
    <Footer />
  </div>
);

export default Layout;
