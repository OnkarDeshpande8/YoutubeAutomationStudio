import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = ({ className }) => {
  const navItems = [
    { name: 'Dashboard', icon: 'dashboard', path: '/dashboard' },
    { name: 'Projects', icon: 'folder_copy', path: '/projects' },
    { name: 'SFX Library', icon: 'library_music', path: '/sfx-library' },
    { name: 'Key Manager', icon: 'vpn_key', path: '/keys' },
    { name: 'API Quota', icon: 'data_usage', path: '/api-quota' },
    { name: 'Profiles', icon: 'account_circle', path: '/profiles' },
    { name: 'Settings', icon: 'settings', path: '/settings' },
  ];

  return (
    <aside className={`fixed left-0 top-0 h-full w-64 flex flex-col bg-surface-container-low font-sans text-sm tracking-tight border-r border-outline-variant/10 ${className}`}>
      <div className="p-6">
        <div className="text-lg font-bold tracking-tighter text-neutral-100 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>smart_display</span>
          YT Automation
        </div>
        <div className="text-[10px] text-on-surface-variant font-medium tracking-widest mt-1 opacity-60">Studio Pro</div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 transition-colors ${
                isActive 
                  ? 'text-violet-300 bg-violet-500/10 border-r-2 border-violet-500' 
                  : 'text-neutral-400 hover:bg-neutral-800/50 hover:text-white'
              }`
            }
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 mt-auto border-t border-outline-variant/10">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer">
          <img 
            alt="User Profile" 
            className="w-8 h-8 rounded-full border border-primary/20 object-cover" 
            src="https://ui-avatars.com/api/?name=Admin+User&background=3b1e6f&color=d2bbff" 
          />
          <div className="overflow-hidden">
            <p className="text-xs font-bold truncate text-on-surface">Admin User</p>
            <p className="text-[10px] text-on-surface-variant truncate">Premium Account</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
