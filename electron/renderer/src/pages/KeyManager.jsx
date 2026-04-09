import React, { useEffect, useState } from 'react';
import useKeyStore from '../store/keyStore';

const KeyManager = () => {
  const { keys, fetchKeys, addKey, toggleKey, deleteKey, loading } = useKeyStore();
  const [newKey, setNewKey] = useState({ label: '', api_key: '', notes: '' });
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newKey.label && newKey.api_key) {
      await addKey(newKey);
      setNewKey({ label: '', api_key: '', notes: '' });
      setShowModal(false);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-[1200px] mx-auto min-h-[calc(100vh-4rem)] relative z-10">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-on-surface">API Key Manager</h2>
          <p className="text-sm text-on-surface-variant">Manage your Google AI Studio pool limits and active generation accounts.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-primary text-on-primary font-semibold px-4 py-2 rounded text-sm flex items-center gap-2 hover:scale-95 active:scale-90 transition-transform shadow-lg shadow-primary/20"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add New Key
        </button>
      </div>

      <div className="bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-container-high text-on-surface-variant border-b border-outline-variant/10">
            <tr>
              <th className="px-6 py-4 font-semibold">Label</th>
              <th className="px-6 py-4 font-semibold">Key</th>
              <th className="px-6 py-4 font-semibold">Added At</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/10">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-8 text-on-surface-variant">Loading keys...</td></tr>
            ) : keys.length === 0 ? (
              <tr><td colSpan="5" className="text-center py-8 text-on-surface-variant">No keys discovered. Add your first Gemini 2.5 Flash API Key.</td></tr>
            ) : keys.map(key_obj => (
              <tr key={key_obj.id} className="hover:bg-surface-container-high/50 transition-colors">
                <td className="px-6 py-4 font-medium text-on-surface">{key_obj.label}</td>
                <td className="px-6 py-4 font-mono text-on-surface-variant text-xs">
                  ••••••••••••{key_obj.api_key.slice(-4)}
                </td>
                <td className="px-6 py-4 text-on-surface-variant">{key_obj.added_at?.split(' ')[0] || 'Today'}</td>
                <td className="px-6 py-4">
                  <button 
                    onClick={() => toggleKey(key_obj.id, !key_obj.enabled)}
                    className={`px-3 py-1 text-[10px] uppercase font-bold rounded-full ${
                      key_obj.enabled 
                        ? 'bg-primary-container text-on-primary-container border border-primary/20' 
                        : 'bg-surface-container-highest text-on-surface-variant border border-outline-variant/50'
                    }`}
                  >
                    {key_obj.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => deleteKey(key_obj.id)} className="text-error hover:text-error-container p-2 transition-colors">
                    <span className="material-symbols-outlined text-[20px]">delete</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface-container-high rounded-xl p-6 w-full max-w-md border border-outline-variant/30 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-on-surface text-[17px]">Add API Key</h3>
              <button onClick={() => setShowModal(false)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Account Label</label>
                <input 
                  autoFocus
                  required
                  type="text" 
                  placeholder="e.g. Google Acc 1 (John)"
                  className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50"
                  value={newKey.label}
                  onChange={e => setNewKey({...newKey, label: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">API Key</label>
                <input 
                  required
                  type="password" 
                  placeholder="AIza..."
                  className="w-full bg-surface-container-low border border-outline-variant/20 rounded px-3 py-2 text-on-surface focus:outline-none focus:border-primary/50 font-mono text-sm"
                  value={newKey.api_key}
                  onChange={e => setNewKey({...newKey, api_key: e.target.value})}
                />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-on-surface-variant hover:text-on-surface">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold bg-primary text-on-primary rounded hover:bg-primary/90">Save Key</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default KeyManager;
