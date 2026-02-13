/**
 * @fileoverview Header component with breadcrumbs, view toggles, and action buttons.
 */

'use client';

import { useUIStore, useWorkspaceStore } from '@/lib/store';
import {
    LayoutDashboard,
    List,
    Calendar,
    Grid3X3,
    Plus,
    Search,
    Sun,
    Moon,
    Filter,
    SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/lib/store';
import type { ViewMode } from '@/lib/types';

interface HeaderProps {
    activeSection: string;
    onSectionChange: (section: 'tasks' | 'analytics' | 'settings' | 'automation') => void;
}

/** Top header bar with breadcrumbs, view toggles, and actions */
export function Header({ activeSection }: HeaderProps) {
    const activeView = useUIStore(s => s.activeView);
    const setActiveView = useUIStore(s => s.setActiveView);
    const setCommandPaletteOpen = useUIStore(s => s.setCommandPaletteOpen);
    const setIsCreatingTask = useUIStore(s => s.setIsCreatingTask);
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const workspaces = useWorkspaceStore(s => s.workspaces);
    const profile = useUserStore(s => s.profile);
    const updatePreferences = useUserStore(s => s.updatePreferences);

    const activeWs = workspaces.find(w => w.id === activeWorkspaceId);
    const theme = profile?.preferences?.theme || 'dark';
    const isDark = theme === 'dark';

    const viewButtons: { key: ViewMode; icon: typeof LayoutDashboard; label: string }[] = [
        { key: 'kanban', icon: LayoutDashboard, label: 'Board' },
        { key: 'list', icon: List, label: 'List' },
        { key: 'calendar', icon: Calendar, label: 'Calendar' },
        { key: 'matrix', icon: Grid3X3, label: 'Matrix' },
    ];

    const sectionLabels: Record<string, string> = {
        tasks: activeView === 'kanban' ? 'Board' : activeView === 'list' ? 'List' : activeView === 'calendar' ? 'Calendar' : 'Matrix',
        analytics: 'Analytics',
        settings: 'Settings',
        automation: 'Automation',
    };

    return (
        <header
            className="header"
            style={{
                backgroundColor: 'var(--bg-elevated)',
                backdropFilter: 'blur(12px)',
                borderBottom: '1px solid var(--glass-border)',
                position: 'sticky',
                top: 0,
                zIndex: 'var(--z-sticky)',
            }}
        >
            <div className="header-left">
                {/* Breadcrumb */}
                <nav className="breadcrumb" aria-label="Breadcrumb">
                    <span>{activeWs?.icon} {activeWs?.name}</span>
                    <span className="breadcrumb-separator">/</span>
                    <span className="breadcrumb-current">{sectionLabels[activeSection]}</span>
                </nav>

                {/* View toggle buttons (only visible in tasks section) */}
                {activeSection === 'tasks' && (
                    <div className="flex items-center gap-1" style={{
                        background: 'var(--bg-secondary)',
                        borderRadius: 'var(--radius-md)',
                        padding: 2,
                        border: '1px solid var(--border-primary)',
                    }}>
                        {viewButtons.map(btn => (
                            <button
                                key={btn.key}
                                className={cn('btn btn-ghost btn-sm', activeView === btn.key && 'btn-primary')}
                                style={activeView === btn.key ? { padding: '4px 10px' } : { padding: '4px 10px' }}
                                onClick={() => setActiveView(btn.key)}
                                title={btn.label}
                            >
                                <btn.icon size={14} />
                                <span className="hidden" style={{ display: activeView === btn.key ? 'inline' : 'none', fontSize: '0.75rem' }}>
                                    {btn.label}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="header-right">
                {/* Search button */}
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => setCommandPaletteOpen(true)}
                    title="Search (⌘K)"
                >
                    <Search size={16} />
                </button>

                {/* Theme toggle */}
                <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => updatePreferences({ theme: isDark ? 'light' : 'dark' })}
                    title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                    {isDark ? <Sun size={16} /> : <Moon size={16} />}
                </button>

                {/* New task button */}
                {activeSection === 'tasks' && (
                    <button
                        className="btn btn-primary"
                        onClick={() => setIsCreatingTask(true)}
                    >
                        <Plus size={14} />
                        New Task
                    </button>
                )}

                {/* User avatar */}
                {profile && (
                    <div className="avatar" title={profile.name}>
                        {profile.initials}
                    </div>
                )}
            </div>
        </header>
    );
}
