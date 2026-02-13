/**
 * @fileoverview Workspace settings panel.
 * Includes profile editing, workspace management, labels, custom fields,
 * and data import/export.
 */

'use client';

import { useState, FormEvent } from 'react';
import { useUserStore, useWorkspaceStore } from '@/lib/store';
import { LABEL_COLORS, WORKSPACE_COLORS } from '@/lib/constants';
import { cn, generateId } from '@/lib/utils';
import {
    User,
    Palette,
    Tag,
    Download,
    Upload,
    Trash2,
    Plus,
    X,
    Check,
    Moon,
    Sun,
    Monitor,
} from 'lucide-react';
import toast from 'react-hot-toast';

/** Settings panel with profile, workspace, labels, and data management */
export function SettingsPanel() {
    const profile = useUserStore(s => s.profile);
    const updateProfile = useUserStore(s => s.updateProfile);
    const updatePreferences = useUserStore(s => s.updatePreferences);
    const workspaces = useWorkspaceStore(s => s.workspaces);
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const updateWorkspace = useWorkspaceStore(s => s.updateWorkspace);
    const deleteWorkspace = useWorkspaceStore(s => s.deleteWorkspace);
    const addLabel = useWorkspaceStore(s => s.addLabel);
    const removeLabel = useWorkspaceStore(s => s.removeLabel);
    const exportData = useWorkspaceStore(s => s.exportData);
    const importData = useWorkspaceStore(s => s.importData);

    const activeWs = workspaces.find(w => w.id === activeWorkspaceId);
    const [activeTab, setActiveTab] = useState<'profile' | 'workspace' | 'data'>('profile');
    const [newLabelName, setNewLabelName] = useState('');
    const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);
    const [wsName, setWsName] = useState(activeWs?.name || '');
    const [wsDesc, setWsDesc] = useState(activeWs?.description || '');
    const [profileName, setProfileName] = useState(profile?.name || '');
    const [profileEmail, setProfileEmail] = useState(profile?.email || '');

    const handleExport = () => {
        const data = exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `taskcontroller-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Data exported successfully');
    };

    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const json = ev.target?.result as string;
                const success = importData(json);
                if (success) toast.success('Data imported successfully');
                else toast.error('Failed to import data');
            };
            reader.readAsText(file);
        };
        input.click();
    };

    const handleAddLabel = (e: FormEvent) => {
        e.preventDefault();
        if (!newLabelName.trim() || !activeWorkspaceId) return;
        addLabel(activeWorkspaceId, { name: newLabelName.trim(), color: newLabelColor });
        setNewLabelName('');
        toast.success('Label added');
    };

    const handleSaveProfile = () => {
        if (!profileName.trim()) return;
        updateProfile({
            name: profileName.trim(),
            email: profileEmail.trim(),
            initials: profileName.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(),
        });
        toast.success('Profile updated');
    };

    const handleSaveWorkspace = () => {
        if (!wsName.trim() || !activeWorkspaceId) return;
        updateWorkspace(activeWorkspaceId, { name: wsName.trim(), description: wsDesc.trim() });
        toast.success('Workspace updated');
    };

    const tabs = [
        { key: 'profile' as const, label: 'Profile', icon: User },
        { key: 'workspace' as const, label: 'Workspace', icon: Palette },
        { key: 'data' as const, label: 'Data', icon: Download },
    ];

    return (
        <div className="flex flex-col gap-6" style={{ maxWidth: 640 }}>
            <div>
                <h2 className="heading-lg" style={{ marginBottom: 4 }}>Settings</h2>
                <p className="text-caption">Manage your profile, workspace, and data</p>
            </div>

            {/* Tabs */}
            <div className="tabs">
                {tabs.map(tab => (
                    <div
                        key={tab.key}
                        className={cn('tab', activeTab === tab.key && 'active')}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        <tab.icon size={14} style={{ display: 'inline', marginRight: 4 }} />
                        {tab.label}
                    </div>
                ))}
            </div>

            {/* Profile Tab */}
            {activeTab === 'profile' && (
                <div className="card">
                    <h3 className="heading-sm" style={{ marginBottom: 16 }}>Profile Settings</h3>

                    <div className="input-wrapper" style={{ marginBottom: 16 }}>
                        <label className="input-label">Name</label>
                        <input
                            className="input"
                            value={profileName}
                            onChange={e => setProfileName(e.target.value)}
                        />
                    </div>

                    <div className="input-wrapper" style={{ marginBottom: 16 }}>
                        <label className="input-label">Email</label>
                        <input
                            className="input"
                            type="email"
                            value={profileEmail}
                            onChange={e => setProfileEmail(e.target.value)}
                        />
                    </div>

                    {/* Theme */}
                    <div style={{ marginBottom: 16 }}>
                        <label className="input-label" style={{ marginBottom: 8 }}>Theme</label>
                        <div className="flex gap-2">
                            {([
                                { key: 'light' as const, icon: Sun, label: 'Light' },
                                { key: 'dark' as const, icon: Moon, label: 'Dark' },
                                { key: 'system' as const, icon: Monitor, label: 'System' },
                            ]).map(t => (
                                <button
                                    key={t.key}
                                    className={cn('btn', profile?.preferences?.theme === t.key ? 'btn-primary' : 'btn-secondary')}
                                    onClick={() => updatePreferences({ theme: t.key })}
                                >
                                    <t.icon size={14} />
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button className="btn btn-primary" onClick={handleSaveProfile}>
                        <Check size={14} />
                        Save Profile
                    </button>
                </div>
            )}

            {/* Workspace Tab */}
            {activeTab === 'workspace' && activeWs && (
                <>
                    <div className="card">
                        <h3 className="heading-sm" style={{ marginBottom: 16 }}>Workspace Settings</h3>

                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <label className="input-label">Workspace Name</label>
                            <input
                                className="input"
                                value={wsName}
                                onChange={e => setWsName(e.target.value)}
                            />
                        </div>

                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <label className="input-label">Description</label>
                            <textarea
                                className="input textarea"
                                value={wsDesc}
                                onChange={e => setWsDesc(e.target.value)}
                            />
                        </div>

                        {/* Color picker */}
                        <div style={{ marginBottom: 16 }}>
                            <label className="input-label" style={{ marginBottom: 8 }}>Color</label>
                            <div className="flex gap-2 flex-wrap">
                                {WORKSPACE_COLORS.map(color => (
                                    <div
                                        key={color}
                                        className="cursor-pointer"
                                        style={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: 'var(--radius-md)',
                                            background: color,
                                            border: activeWs.color === color ? '2px solid var(--text-primary)' : '2px solid transparent',
                                        }}
                                        onClick={() => updateWorkspace(activeWorkspaceId!, { color })}
                                    />
                                ))}
                            </div>
                        </div>

                        <button className="btn btn-primary" onClick={handleSaveWorkspace}>
                            <Check size={14} />
                            Save Workspace
                        </button>
                    </div>

                    {/* Labels */}
                    <div className="card">
                        <h3 className="heading-sm" style={{ marginBottom: 16 }}>Labels</h3>

                        <div className="flex flex-col gap-2" style={{ marginBottom: 16 }}>
                            {activeWs.labels.map(label => (
                                <div key={label.id} className="flex items-center gap-3">
                                    <div style={{
                                        width: 12,
                                        height: 12,
                                        borderRadius: 'var(--radius-full)',
                                        background: label.color,
                                        flexShrink: 0,
                                    }} />
                                    <span className="text-body flex-1">{label.name}</span>
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => { removeLabel(activeWorkspaceId!, label.id); toast.success('Label removed'); }}
                                        style={{ color: 'rgb(var(--color-danger))' }}
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleAddLabel} className="flex items-end gap-2">
                            <div className="flex-1 input-wrapper">
                                <label className="input-label">New Label</label>
                                <input
                                    className="input"
                                    placeholder="Label name"
                                    value={newLabelName}
                                    onChange={e => setNewLabelName(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-1">
                                {LABEL_COLORS.slice(0, 7).map(color => (
                                    <div
                                        key={color}
                                        className="cursor-pointer"
                                        style={{
                                            width: 20,
                                            height: 20,
                                            borderRadius: 'var(--radius-full)',
                                            background: color,
                                            border: newLabelColor === color ? '2px solid var(--text-primary)' : '2px solid transparent',
                                        }}
                                        onClick={() => setNewLabelColor(color)}
                                    />
                                ))}
                            </div>
                            <button className="btn btn-primary btn-sm" type="submit">
                                <Plus size={12} />
                                Add
                            </button>
                        </form>
                    </div>
                </>
            )}

            {/* Data Tab */}
            {activeTab === 'data' && (
                <div className="card">
                    <h3 className="heading-sm" style={{ marginBottom: 16 }}>Data Management</h3>

                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-body font-semibold">Export Data</p>
                                <p className="text-caption">Download all workspaces, tasks, and settings as JSON</p>
                            </div>
                            <button className="btn btn-secondary" onClick={handleExport}>
                                <Download size={14} />
                                Export
                            </button>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-primary)', paddingTop: 16 }}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-body font-semibold">Import Data</p>
                                    <p className="text-caption">Restore from a previously exported JSON backup</p>
                                </div>
                                <button className="btn btn-secondary" onClick={handleImport}>
                                    <Upload size={14} />
                                    Import
                                </button>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-primary)', paddingTop: 16 }}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-body font-semibold" style={{ color: 'rgb(var(--color-danger))' }}>Delete Workspace</p>
                                    <p className="text-caption">Permanently delete the current workspace and all its tasks</p>
                                </div>
                                <button
                                    className="btn btn-danger"
                                    onClick={() => {
                                        if (confirm('Are you sure? This cannot be undone.') && activeWorkspaceId) {
                                            deleteWorkspace(activeWorkspaceId);
                                            toast.success('Workspace deleted');
                                        }
                                    }}
                                >
                                    <Trash2 size={14} />
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
