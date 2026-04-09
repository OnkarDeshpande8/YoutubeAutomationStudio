import React, { useEffect, useState } from 'react';
import useQuotaStore from '../store/quotaStore';
import useKeyStore from '../store/keyStore';

const MODEL_LIMITS = {
    "gemini-2.0-flash": { rpm: 5, tpm: 250000, rpd: 20 },
    "gemini-2.0-flash-lite": { rpm: 10, tpm: 250000, rpd: 20 },
    "gemini-2.0-flash-tts": { rpm: 3, tpm: 10000, rpd: 10 },
    "imagen-4.0-generate-001": { rpm: -1, tpm: -1, rpd: 25 },
    "imagen-4.0-ultra-generate-001": { rpm: -1, tpm: -1, rpd: 25 },
    "imagen-4.0-fast-generate-001": { rpm: -1, tpm: -1, rpd: 25 },
};

const SHARED_IMAGE_MODELS = ["imagen-4.0-generate-001", "imagen-4.0-ultra-generate-001", "imagen-4.0-fast-generate-001"];

const getModelColor = (model) => {
    if (model.includes('tts')) return { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', bar: 'bg-emerald-500' };
    if (model.includes('imagen')) return { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', bar: 'bg-amber-500' };
    if (model.includes('lite')) return { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20', bar: 'bg-sky-500' };
    return { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20', bar: 'bg-violet-500' };
};

const getModelIcon = (model) => {
    if (model.includes('tts')) return 'record_voice_over';
    if (model.includes('imagen')) return 'image';
    return 'smart_toy';
};

const ApiQuota = () => {
    const { quotaSummary, fetchQuota, loading: quotaLoading } = useQuotaStore();
    const { keys, fetchKeys } = useKeyStore();
    const [autoRefresh, setAutoRefresh] = useState(false);

    useEffect(() => {
        fetchQuota();
        fetchKeys();
    }, [fetchQuota, fetchKeys]);

    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(() => {
            fetchQuota();
        }, 30000); // 30 seconds
        return () => clearInterval(interval);
    }, [autoRefresh, fetchQuota]);

    // Aggregate usage per model across all keys
    const aggregateByModel = () => {
        const modelMap = {};
        quotaSummary.forEach(item => {
            if (!modelMap[item.model]) {
                modelMap[item.model] = { model: item.model, total_used: 0, keys_using: [] };
            }
            modelMap[item.model].total_used += item.used;
            modelMap[item.model].keys_using.push({ label: item.key_label, used: item.used });
        });
        return Object.values(modelMap);
    };

    // Aggregate usage per key
    const aggregateByKey = () => {
        const keyMap = {};
        quotaSummary.forEach(item => {
            if (!keyMap[item.key_id]) {
                keyMap[item.key_id] = { key_id: item.key_id, key_label: item.key_label, models: [], total_calls: 0 };
            }
            keyMap[item.key_id].models.push({ model: item.model, used: item.used });
            keyMap[item.key_id].total_calls += item.used;
        });
        return Object.values(keyMap);
    };

    // Total calls today
    const totalCallsToday = quotaSummary.reduce((sum, q) => sum + q.used, 0);
    const modelAggregates = aggregateByModel();
    const keyAggregates = aggregateByKey();

    // Calculate shared image quota per key
    const getSharedImageUsage = (keyModels) => {
        return keyModels
            .filter(m => SHARED_IMAGE_MODELS.includes(m.model))
            .reduce((sum, m) => sum + m.used, 0);
    };

    return (
        <div className="p-8 space-y-8 max-w-[1400px] mx-auto min-h-[calc(100vh-4rem)] relative z-10">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-on-surface">API Quota Monitor</h2>
                    <p className="text-sm text-on-surface-variant">Track real-time API usage across all keys and models.</p>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                            autoRefresh 
                                ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                                : 'bg-surface-container-highest text-on-surface-variant border border-outline-variant/20'
                        }`}
                    >
                        <span className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-400 animate-pulse' : 'bg-on-surface-variant/50'}`}></span>
                        {autoRefresh ? 'Live' : 'Paused'}
                    </button>
                    <button
                        onClick={() => fetchQuota()}
                        className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                        title="Refresh now"
                    >
                        <span className="material-symbols-outlined text-[20px]">refresh</span>
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-surface-container p-5 rounded-lg border border-outline-variant/10 hover:border-primary/30 transition-all">
                    <div className="flex justify-between items-start mb-3">
                        <span className="p-2 bg-primary/10 rounded text-primary">
                            <span className="material-symbols-outlined flex items-center justify-center">api</span>
                        </span>
                    </div>
                    <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">Total Calls Today</div>
                    <div className="text-3xl font-black text-on-surface tracking-tighter">{totalCallsToday}</div>
                </div>

                <div className="bg-surface-container p-5 rounded-lg border border-outline-variant/10 hover:border-secondary/30 transition-all">
                    <div className="flex justify-between items-start mb-3">
                        <span className="p-2 bg-secondary/10 rounded text-secondary">
                            <span className="material-symbols-outlined flex items-center justify-center">vpn_key</span>
                        </span>
                    </div>
                    <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">Active Keys</div>
                    <div className="text-3xl font-black text-on-surface tracking-tighter">{keys.filter(k => k.enabled).length}</div>
                </div>

                <div className="bg-surface-container p-5 rounded-lg border border-outline-variant/10 hover:border-tertiary/30 transition-all">
                    <div className="flex justify-between items-start mb-3">
                        <span className="p-2 bg-tertiary/10 rounded text-tertiary">
                            <span className="material-symbols-outlined flex items-center justify-center">category</span>
                        </span>
                    </div>
                    <div className="text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-1">Models Active</div>
                    <div className="text-3xl font-black text-on-surface tracking-tighter">{modelAggregates.length}</div>
                </div>
            </section>

            {/* Model-Level Quota Breakdown */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary">bar_chart</span>
                    <h3 className="font-bold text-on-surface">Model Quota Usage</h3>
                </div>
                
                {Object.keys(MODEL_LIMITS).length === 0 ? (
                    <p className="text-on-surface-variant text-sm">No model limits configured.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {Object.entries(MODEL_LIMITS).map(([model, limits]) => {
                            const colors = getModelColor(model);
                            const icon = getModelIcon(model);
                            const aggregate = modelAggregates.find(m => m.model === model);
                            const used = aggregate?.total_used || 0;
                            const limit = limits.rpd;
                            const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
                            const isSharedImage = SHARED_IMAGE_MODELS.includes(model);

                            return (
                                <div key={model} className={`bg-surface-container rounded-lg border ${colors.border} p-5 transition-all hover:shadow-lg hover:shadow-black/20`}>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <span className={`p-1.5 rounded ${colors.bg}`}>
                                                <span className={`material-symbols-outlined text-[18px] ${colors.text}`}>{icon}</span>
                                            </span>
                                            <div>
                                                <p className="text-sm font-bold text-on-surface">{model}</p>
                                                {isSharedImage && <p className="text-[10px] text-on-surface-variant">Shared Image Pool</p>}
                                            </div>
                                        </div>
                                        <span className={`text-xs font-mono font-bold ${colors.text}`}>
                                            {used} / {limit > 0 ? limit : '∞'}
                                        </span>
                                    </div>

                                    {limit > 0 && (
                                        <div className="w-full bg-surface-container-lowest rounded-full h-2 mb-2 overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    percentage >= 90 ? 'bg-error' : percentage >= 70 ? 'bg-yellow-500' : colors.bar
                                                }`}
                                                style={{ width: `${percentage}%` }}
                                            ></div>
                                        </div>
                                    )}

                                    <div className="flex gap-4 text-[10px] text-on-surface-variant font-mono mt-2">
                                        {limits.rpm > 0 && <span>RPM: {limits.rpm}</span>}
                                        {limits.tpm > 0 && <span>TPM: {(limits.tpm / 1000).toFixed(0)}K</span>}
                                        <span>RPD: {limit > 0 ? limit : '∞'}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Per-Key Usage Breakdown */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-secondary">vpn_key</span>
                    <h3 className="font-bold text-on-surface">Per-Key Usage</h3>
                </div>

                {keyAggregates.length === 0 ? (
                    <div className="bg-surface-container rounded-lg border border-outline-variant/10 p-8 text-center">
                        <span className="material-symbols-outlined text-4xl text-surface-container-highest mb-2">data_usage</span>
                        <p className="text-on-surface-variant">No API usage recorded today. Usage will appear here as pipelines execute.</p>
                    </div>
                ) : (
                    <div className="bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-surface-container-high text-on-surface-variant border-b border-outline-variant/10">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Key Label</th>
                                    <th className="px-6 py-4 font-semibold">Model</th>
                                    <th className="px-6 py-4 font-semibold">Calls Used</th>
                                    <th className="px-6 py-4 font-semibold">Daily Limit</th>
                                    <th className="px-6 py-4 font-semibold">Usage</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant/10">
                                {quotaSummary.map((item, idx) => {
                                    const limits = MODEL_LIMITS[item.model];
                                    const dailyLimit = limits?.rpd || 0;
                                    const percentage = dailyLimit > 0 ? Math.min((item.used / dailyLimit) * 100, 100) : 0;
                                    const colors = getModelColor(item.model);

                                    return (
                                        <tr key={idx} className="hover:bg-surface-container-high/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-on-surface">{item.key_label}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold uppercase ${colors.bg} ${colors.text} border ${colors.border}`}>
                                                    <span className={`material-symbols-outlined text-[13px]`}>{getModelIcon(item.model)}</span>
                                                    {item.model}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-mono font-bold text-on-surface">{item.used}</td>
                                            <td className="px-6 py-4 font-mono text-on-surface-variant">{dailyLimit > 0 ? dailyLimit : '∞'}</td>
                                            <td className="px-6 py-4 w-48">
                                                {dailyLimit > 0 ? (
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex-1 bg-surface-container-lowest rounded-full h-1.5 overflow-hidden">
                                                            <div 
                                                                className={`h-full rounded-full transition-all duration-500 ${
                                                                    percentage >= 90 ? 'bg-error' : percentage >= 70 ? 'bg-yellow-500' : colors.bar
                                                                }`}
                                                                style={{ width: `${percentage}%` }}
                                                            ></div>
                                                        </div>
                                                        <span className={`text-[10px] font-bold ${
                                                            percentage >= 90 ? 'text-error' : percentage >= 70 ? 'text-yellow-500' : 'text-on-surface-variant'
                                                        }`}>{percentage.toFixed(0)}%</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-on-surface-variant text-xs">Unlimited</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Rate Limits Reference */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-tertiary">speed</span>
                    <h3 className="font-bold text-on-surface">Rate Limits Reference</h3>
                    <span className="text-[10px] bg-surface-container-highest text-on-surface-variant px-2 py-0.5 rounded-full ml-2">Free Tier</span>
                </div>
                <div className="bg-surface-container rounded-lg border border-outline-variant/10 overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-surface-container-high text-on-surface-variant border-b border-outline-variant/10">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Model</th>
                                <th className="px-6 py-3 font-semibold">RPM</th>
                                <th className="px-6 py-3 font-semibold">TPM</th>
                                <th className="px-6 py-3 font-semibold">RPD</th>
                                <th className="px-6 py-3 font-semibold">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/10">
                            {Object.entries(MODEL_LIMITS).map(([model, limits]) => {
                                const colors = getModelColor(model);
                                return (
                                    <tr key={model} className="hover:bg-surface-container-high/50 transition-colors">
                                        <td className="px-6 py-3">
                                            <span className={`inline-flex items-center gap-1.5 ${colors.text} font-medium text-sm`}>
                                                <span className="material-symbols-outlined text-[16px]">{getModelIcon(model)}</span>
                                                {model}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 font-mono text-on-surface-variant">{limits.rpm > 0 ? limits.rpm : '—'}</td>
                                        <td className="px-6 py-3 font-mono text-on-surface-variant">{limits.tpm > 0 ? `${(limits.tpm / 1000).toFixed(0)}K` : '—'}</td>
                                        <td className="px-6 py-3 font-mono text-on-surface">{limits.rpd > 0 ? limits.rpd : '∞'}</td>
                                        <td className="px-6 py-3 text-xs text-on-surface-variant">
                                            {SHARED_IMAGE_MODELS.includes(model) ? 'Shared pool across image models' : 'Per-key limit'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default ApiQuota;
