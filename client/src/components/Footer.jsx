import { Link } from 'react-router-dom';
import { FiActivity } from 'react-icons/fi';

const Footer = () => (
  <footer className="site-footer">
    <div className="studio-container flex flex-col gap-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
      <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight text-[var(--ink)]">
        <FiActivity className="text-[#718f3b] dark:text-[#c7f36b]" size={16} /> Interview Studio
      </Link>
      <span>Built for the work before the big moment.</span>
      <span>Practice. Reflect. Improve.</span>
    </div>
  </footer>
);

export default Footer;
