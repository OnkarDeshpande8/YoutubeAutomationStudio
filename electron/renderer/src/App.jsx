import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import KeyManager from './pages/KeyManager';
import ApiQuota from './pages/ApiQuota';
import ProfileEditor from './pages/ProfileEditor';
import NewProject from './pages/NewProject';
import ScriptEditor from './pages/ScriptEditor';
import PipelineTracker from './pages/PipelineTracker';
import SFXLibrary from './pages/SFXLibrary';
import { Link } from 'react-router-dom';

function App() {
  return (
    <Router>
      <div className="flex h-screen overflow-hidden dark">
        <Sidebar className="z-40" />
        <div className="flex-1 flex flex-col pt-16 ml-64 overflow-y-auto">
          {/* Top header could go here or inside pages */}
          <header className="fixed top-0 right-0 left-64 h-16 flex justify-between items-center px-8 z-30 bg-neutral-950 border-b border-white/5 shadow-2xl shadow-black/50">
            <div className="flex items-center gap-6">
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-primary transition-colors">search</span>
                <input 
                  type="text" 
                  placeholder="Search projects or logs..." 
                  className="bg-surface-container-low border-none rounded-full pl-10 pr-4 py-1.5 text-sm w-64 focus:ring-1 focus:ring-primary/40 placeholder:text-neutral-600 outline-none text-on-surface"
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 mr-4">
                <button onClick={() => alert("All systems operational. No new notifications.")} className="p-2 text-neutral-400 hover:text-primary transition-colors">
                  <span className="material-symbols-outlined">notifications</span>
                </button>
                <button onClick={() => alert("Check the docs/ folder in the project root for further documentation on YouTube Automation Studio.")} className="p-2 text-neutral-400 hover:text-primary transition-colors">
                  <span className="material-symbols-outlined">help_outline</span>
                </button>
              </div>
              <Link to="/project/new" className="bg-gradient-to-br from-[#d2bbff] to-[#7c3aed] text-on-primary-fixed font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 hover:scale-95 active:scale-90 transition-transform shadow-lg shadow-primary/20">
                <span className="material-symbols-outlined text-[18px]">add</span>
                Create Video
              </Link>
            </div>
          </header>

          <main className="flex-1 mt-6">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/keys" element={<KeyManager />} />
              <Route path="/api-quota" element={<ApiQuota />} />
              <Route path="/profiles" element={<ProfileEditor />} />
              <Route path="/project/new" element={<NewProject />} />
              <Route path="/script-editor/:id" element={<ScriptEditor />} />
              <Route path="/tracker/:id" element={<PipelineTracker />} />
              <Route path="/sfx-library" element={<SFXLibrary />} />
              {/* Other routes will be added here */}
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
