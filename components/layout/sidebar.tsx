/**
 * @fileoverview Sidebar component with workspace switcher, navigation, and labels.
 * Supports collapsed mode and responsive mobile overlay.
 */

'use client';

import { useState } from 'react';
import { useWorkspaceStore, useUIStore, useTaskStore } from '@/lib/store';
import {
    LayoutDashboard,
    List,
    Calendar,
    Grid3X3,
    BarChart3,
    Settings,
    Zap,
    Plus,
    ChevronDown,
    PanelLeftClose,
    PanelLeft,
    Search,
    Tag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ViewMode } from '@/lib/types';

interface SidebarProps {
    activeSection: string;
    onSectionChange: (section: 'tasks' | 'analytics' | 'settings' | 'automation') => void;
}

/** App sidebar with workspace switcher, view navigation, and labels */
export function Sidebar({ activeSection, onSectionChange }: SidebarProps) {
    const sidebarOpen = useUIStore(s => s.sidebarOpen);
    const sidebarCollapsed = useUIStore(s => s.sidebarCollapsed);
    const toggleSidebarCollapsed = useUIStore(s => s.toggleSidebarCollapsed);
    const activeView = useUIStore(s => s.activeView);
    const setActiveView = useUIStore(s => s.setActiveView);
    const setCommandPaletteOpen = useUIStore(s => s.setCommandPaletteOpen);

    const workspaces = useWorkspaceStore(s => s.workspaces);
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const setActiveWorkspace = useWorkspaceStore(s => s.setActiveWorkspace);
    const createWorkspace = useWorkspaceStore(s => s.createWorkspace);

    const tasks = useTaskStore(s => s.tasks);

    const [wsDropdownOpen, setWsDropdownOpen] = useState(false);

    const activeWs = workspaces.find(w => w.id === activeWorkspaceId);
    const taskCount = tasks.filter(t => t.workspaceId === activeWorkspaceId && !t.deletedAt).length;

    const viewNavItems: { key: ViewMode; icon: typeof LayoutDashboard; label: string; shortcut: string }[] = [
        { key: 'kanban', icon: LayoutDashboard, label: 'Board', shortcut: 'Alt+1' },
        { key: 'list', icon: List, label: 'List', shortcut: 'Alt+2' },
        { key: 'calendar', icon: Calendar, label: 'Calendar', shortcut: 'Alt+3' },
        { key: 'matrix', icon: Grid3X3, label: 'Matrix', shortcut: 'Alt+4' },
    ];

    const sectionNavItems = [
        { key: 'analytics' as const, icon: BarChart3, label: 'Analytics' },
        { key: 'automation' as const, icon: Zap, label: 'Automation' },
        { key: 'settings' as const, icon: Settings, label: 'Settings' },
    ];

    const handleViewClick = (view: ViewMode) => {
        setActiveView(view);
        onSectionChange('tasks');
    };

    return (
        <>
            {/* Mobile backdrop */}
            {sidebarOpen && (
                <div
                    className="hidden"
                    style={{ display: 'none' }}
                    onClick={() => useUIStore.getState().toggleSidebar()}
                />
            )}

            <aside
                className={cn(
                    'sidebar',
                    sidebarCollapsed && 'collapsed',
                    sidebarOpen && 'open'
                )}
                style={{
                    backdropFilter: 'blur(12px)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderRight: '1px solid var(--glass-border)',
                }}
            >
                {/* Workspace Switcher Header */}
                <div className="sidebar-header">
                    {!sidebarCollapsed && (
                        <div
                            className="flex items-center gap-3 flex-1 cursor-pointer select-none"
                            style={{ position: 'relative' }}
                            onClick={() => setWsDropdownOpen(!wsDropdownOpen)}
                        >
                            <div style={{
                                width: 32,
                                height: 32,
                                background: activeWs?.color || 'rgb(var(--color-primary))',
                                borderRadius: 'var(--radius-md)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 16,
                                flexShrink: 0,
                            }}>
                                {activeWs?.icon || '📋'}
                            </div>
                            <div className="flex-1 truncate">
                                <div className="heading-sm truncate">{activeWs?.name || 'Workspace'}</div>
                                <div className="text-caption">{taskCount} tasks</div>
                            </div>
                            <ChevronDown size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                        </div>
                    )}

                    {/* Collapse/Expand button */}
                    <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={toggleSidebarCollapsed}
                        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {sidebarCollapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
                    </button>
                </div>

                {/* Workspace dropdown */}
                {wsDropdownOpen && !sidebarCollapsed && (
                    <div style={{
                        position: 'absolute',
                        top: 60,
                        left: 8,
                        right: 8,
                        zIndex: 'var(--z-dropdown)',
                    }}>
                        <div className="dropdown-menu" style={{ position: 'relative', width: '100%' }}>
                            {workspaces.map(ws => (
                                <div
                                    key={ws.id}
                                    className={cn('dropdown-item', ws.id === activeWorkspaceId && 'active')}
                                    style={ws.id === activeWorkspaceId ? { background: 'var(--bg-hover)' } : undefined}
                                    onClick={() => {
                                        setActiveWorkspace(ws.id);
                                        setWsDropdownOpen(false);
                                    }}
                                >
                                    <span style={{ fontSize: 16 }}>{ws.icon}</span>
                                    <span className="truncate">{ws.name}</span>
                                </div>
                            ))}
                            <div className="dropdown-separator" />
                            <div
                                className="dropdown-item"
                                onClick={() => {
                                    createWorkspace(`Workspace ${workspaces.length + 1}`);
                                    setWsDropdownOpen(false);
                                }}
                            >
                                <Plus size={14} />
                                <span>New workspace</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className="sidebar-nav">
                    {/* Search */}
                    {!sidebarCollapsed && (
                        <div
                            className="sidebar-item"
                            style={{ marginBottom: 'var(--space-3)' }}
                            onClick={() => setCommandPaletteOpen(true)}
                        >
                            <Search size={16} className="sidebar-item-icon" />
                            <span className="flex-1">Search</span>
                            <span className="text-caption text-mono" style={{ fontSize: '0.625rem' }}>⌘K</span>
                        </div>
                    )}

                    {/* Views */}
                    <div className="sidebar-section">
                        {!sidebarCollapsed && <div className="sidebar-section-title">Views</div>}
                        {viewNavItems.map(item => (
                            <div
                                key={item.key}
                                className={cn('sidebar-item', activeSection === 'tasks' && activeView === item.key && 'active')}
                                onClick={() => handleViewClick(item.key)}
                                title={sidebarCollapsed ? item.label : undefined}
                            >
                                <item.icon size={16} className="sidebar-item-icon" />
                                {!sidebarCollapsed && (
                                    <>
                                        <span className="flex-1">{item.label}</span>
                                        <span className="text-caption text-mono" style={{ fontSize: '0.625rem' }}>{item.shortcut}</span>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Labels */}
                    {!sidebarCollapsed && activeWs && activeWs.labels.length > 0 && (
                        <div className="sidebar-section">
                            <div className="sidebar-section-title">Labels</div>
                            {activeWs.labels.map(label => (
                                <div key={label.id} className="sidebar-item">
                                    <div style={{
                                        width: 10,
                                        height: 10,
                                        borderRadius: 'var(--radius-full)',
                                        background: label.color,
                                        flexShrink: 0,
                                    }} />
                                    <span>{label.name}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Other sections */}
                    <div className="sidebar-section">
                        {!sidebarCollapsed && <div className="sidebar-section-title">Workspace</div>}
                        {sectionNavItems.map(item => (
                            <div
                                key={item.key}
                                className={cn('sidebar-item', activeSection === item.key && 'active')}
                                onClick={() => onSectionChange(item.key)}
                                title={sidebarCollapsed ? item.label : undefined}
                            >
                                <item.icon size={16} className="sidebar-item-icon" />
                                {!sidebarCollapsed && <span>{item.label}</span>}
                            </div>
                        ))}
                    </div>
                </nav>

                {/* Footer */}
                {!sidebarCollapsed && (
                    <div className="sidebar-footer">
                        <div className="text-caption" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Tag size={10} />
                            TaskController v1.0
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
}
