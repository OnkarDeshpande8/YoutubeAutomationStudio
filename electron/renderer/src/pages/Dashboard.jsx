import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useProjectStore from '../store/projectStore';
import api from '../utils/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const { dashboardStats, fetchStats } = useProjectStore();
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchStats();
    
    // Auto refresh stats every 10 seconds while on dashboard
    const interval = setInterval(() => {
      fetchStats();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const handleDeleteProject = async (e, projectId) => {
    e.stopPropagation(); // Prevent row click navigation
    setDeletingId(projectId);
  };

  const confirmDelete = async (e, projectId) => {
    e.stopPropagation();
    try {
      await api.delete(`/projects/${projectId}`);
      setDeletingId(null);
      fetchStats(); // Refresh the list
    } catch (err) {
      console.error("Failed to delete project", err);
    }
  };

  const cancelDelete = (e) => {
    e.stopPropagation();
    setDeletingId(null);
  };

  const getProjectAction = (project) => {
    // Always go to tracker for non-drafts to monitor status
    if (project.status === 'draft') return `/script-editor/${project.id}`;
    return `/tracker/${project.id}`;
  };

  const getActionButton = (project) => {
    switch (project.status) {
      case 'running':
        return (
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/tracker/${project.id}`); }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
          >
            <span className="material-symbols-outlined text-[13px]">visibility</span>
            Monitor
          </button>
        );
      case 'done':
        return (
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/tracker/${project.id}`); }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20 transition-colors"
          >
            <span className="material-symbols-outlined text-[13px]">folder_open</span>
            View
          </button>
        );
      case 'failed':
      case 'stopped':
        return (
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/tracker/${project.id}`); }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 hover:bg-yellow-500/20 transition-colors"
          >
            <span className="material-symbols-outlined text-[13px]">restart_alt</span>
            Retry
          </button>
        );
      default:
        return (
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/script-editor/${project.id}`); }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
          >
            <span className="material-symbols-outlined text-[13px]">edit</span>
            Edit
          </button>
        );
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-[1600px] mx-auto min-h-[calc(100vh-4rem)] relative z-10">
      {/* Top Row: Stat Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-surface-container p-5 rounded border border-outline-variant/10 hover:border-primary/30 transition-all group cursor-pointer" onClick={() => navigate('/projects')}>
          <div className="flex justify-between items-start mb-4">
            <span className="p-2 bg-primary/10 rounded text-primary">
              <span className="material-symbols-outlined flex items-center justify-center">folder</span>
            </span>
          </div>
          <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">Total Projects</div>
          <div className="text-3xl font-black text-on-surface tracking-tighter">{dashboardStats?.total_projects || 0}</div>
        </div>

        <div className="bg-surface-container p-5 rounded border border-outline-variant/10 hover:border-primary/30 transition-all group cursor-pointer">
          <div className="flex justify-between items-start mb-4">
            <span className="p-2 bg-secondary/10 rounded text-secondary">
              <span className="material-symbols-outlined flex items-center justify-center">movie_edit</span>
            </span>
          </div>
          <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">Total Completions</div>
          <div className="text-3xl font-black text-on-surface tracking-tighter">{dashboardStats?.completed_projects || 0}</div>
        </div>

        <div className="bg-surface-container p-5 rounded border border-outline-variant/10 hover:border-primary/30 transition-all group cursor-pointer" onClick={() => navigate('/keys')}>
          <div className="flex justify-between items-start mb-4">
            <span className="p-2 bg-primary-container/20 rounded text-primary-fixed-dim">
              <span className="material-symbols-outlined flex items-center justify-center">key</span>
            </span>
          </div>
          <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">API Keys Active</div>
          <div className="text-3xl font-black text-on-surface tracking-tighter">{dashboardStats?.active_keys || 0}</div>
        </div>

        <div className="bg-surface-container p-5 rounded border border-outline-variant/10 hover:border-primary/30 transition-all group cursor-pointer" onClick={() => navigate('/api-quota')}>
          <div className="flex justify-between items-start mb-4">
            <span className="p-2 bg-error/10 rounded text-error">
              <span className="material-symbols-outlined flex items-center justify-center">data_usage</span>
            </span>
          </div>
          <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">API Calls Today</div>
          <div className="text-3xl font-black text-on-surface tracking-tighter">{dashboardStats?.total_api_calls_today || 0}</div>
        </div>
      </section>

      {/* Section: Recent Completions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-12">
          <div className="flex justify-between items-end mb-6">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary">history</span>
              <h2 className="font-bold text-on-surface">Recent Projects</h2>
            </div>
          </div>
          
          <div className="bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden">
            <table className="w-full text-left text-sm">
                <thead className="bg-surface-container-high text-on-surface-variant border-b border-outline-variant/10">
                    <tr>
                    <th className="px-6 py-4 font-semibold">Video</th>
                    <th className="px-6 py-4 font-semibold">Profile Genre</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Created</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                    {(!dashboardStats?.recent_completions || dashboardStats.recent_completions.length === 0) ? (
                        <tr><td colSpan="5" className="text-center py-8 text-on-surface-variant">No projects created yet. Let's make some magic!</td></tr>
                    ) : dashboardStats.recent_completions.map(project => (
                    <tr key={project.id} onClick={() => navigate(getProjectAction(project))} className="hover:bg-surface-container-high/50 transition-colors cursor-pointer group">
                        <td className="px-6 py-4">
                            <p className="font-bold text-on-surface">{project.title}</p>
                            <p className="text-[10px] text-on-surface-variant mt-0.5 truncate max-w-[200px]">{project.topic}</p>
                        </td>
                        <td className="px-6 py-4 text-xs capitalize">
                            <span className="px-2 py-1 bg-surface-container-highest rounded text-on-surface-variant border border-outline-variant/5">
                                {project.genre_label || 'Default'}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider
                                ${project.status === 'done' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 
                                project.status === 'running' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                project.status === 'failed' ? 'bg-error/10 text-error border border-error/20' :
                                project.status === 'stopped' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                                'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'}`}
                            >
                                <span className="material-symbols-outlined text-[13px]">
                                {project.status === 'done' ? 'check_circle' : 
                                project.status === 'running' ? 'sync' :
                                project.status === 'failed' ? 'error' :
                                project.status === 'stopped' ? 'pause_circle' :
                                'schedule'}
                                </span>
                                {project.status}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-on-surface-variant">
                            {project.created_at ? project.created_at.split(' ')[0] : 'Just now'}
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                                {getActionButton(project)}
                                
                                {/* Delete button */}
                                {deletingId === project.id ? (
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={(e) => confirmDelete(e, project.id)}
                                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded bg-error text-on-error hover:bg-error/80 transition-colors"
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            onClick={cancelDelete}
                                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded text-on-surface-variant hover:text-on-surface transition-colors"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={(e) => handleDeleteProject(e, project.id)}
                                        className="p-1 text-on-surface-variant/50 hover:text-error opacity-0 group-hover:opacity-100 transition-all"
                                        title="Delete project"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">delete</span>
                                    </button>
                                )}
                            </div>
                        </td>
                    </tr>
                    ))}
                </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
