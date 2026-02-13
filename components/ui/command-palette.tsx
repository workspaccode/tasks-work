/**
 * @fileoverview Command palette (Cmd+K) for quick navigation and task actions.
 * Uses cmdk library for accessible keyboard-navigable command list.
 */

'use client';

import { useEffect, useState, useMemo } from 'react';
import { Command } from 'cmdk';
import { useUIStore, useTaskStore, useWorkspaceStore, useUserStore } from '@/lib/store';
import {
    LayoutDashboard,
    List,
    Calendar,
    Grid3X3,
    BarChart3,
    Settings,
    Zap,
    Plus,
    Search,
    Sun,
    Moon,
    FileText,
    CheckCircle2,
} from 'lucide-react';
import type { ViewMode } from '@/lib/types';

/** Command palette overlay for quick actions */
export function CommandPalette() {
    const [search, setSearch] = useState('');
    const setCommandPaletteOpen = useUIStore(s => s.setCommandPaletteOpen);
    const setActiveView = useUIStore(s => s.setActiveView);
    const setIsCreatingTask = useUIStore(s => s.setIsCreatingTask);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);
    const tasks = useTaskStore(s => s.tasks);
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const profile = useUserStore(s => s.profile);
    const updatePreferences = useUserStore(s => s.updatePreferences);

    const close = () => setCommandPaletteOpen(false);

    const activeTasks = useMemo(() =>
        tasks.filter(t => t.workspaceId === activeWorkspaceId && !t.deletedAt && !t.parentId)
            .slice(0, 20),
        [tasks, activeWorkspaceId]
    );

    return (
        <div className="command-palette-overlay" onClick={close}>
            <div className="command-palette" onClick={e => e.stopPropagation()}>
                <Command label="Command palette" shouldFilter={true}>
                    <Command.Input
                        className="command-palette-input"
                        placeholder="Type a command or search tasks..."
                        value={search}
                        onValueChange={setSearch}
                        autoFocus
                    />
                    <Command.List className="command-palette-list">
                        <Command.Empty style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
                            No results found.
                        </Command.Empty>

                        {/* Quick Actions */}
                        <Command.Group heading="Actions" style={{ padding: '4px 0' }}>
                            <Command.Item
                                className="command-palette-item"
                                onSelect={() => { setIsCreatingTask(true); close(); }}
                            >
                                <Plus size={16} style={{ color: 'var(--text-secondary)' }} />
                                <span>Create new task</span>
                                <span className="command-palette-item-shortcut">N</span>
                            </Command.Item>
                        </Command.Group>

                        {/* Views */}
                        <Command.Group heading="Views" style={{ padding: '4px 0' }}>
                            {([
                                { key: 'kanban' as ViewMode, icon: LayoutDashboard, label: 'Board View', shortcut: 'Alt+1' },
                                { key: 'list' as ViewMode, icon: List, label: 'List View', shortcut: 'Alt+2' },
                                { key: 'calendar' as ViewMode, icon: Calendar, label: 'Calendar View', shortcut: 'Alt+3' },
                                { key: 'matrix' as ViewMode, icon: Grid3X3, label: 'Matrix View', shortcut: 'Alt+4' },
                            ]).map(v => (
                                <Command.Item
                                    key={v.key}
                                    className="command-palette-item"
                                    onSelect={() => { setActiveView(v.key); close(); }}
                                >
                                    <v.icon size={16} style={{ color: 'var(--text-secondary)' }} />
                                    <span>{v.label}</span>
                                    <span className="command-palette-item-shortcut">{v.shortcut}</span>
                                </Command.Item>
                            ))}
                        </Command.Group>

                        {/* Theme */}
                        <Command.Group heading="Preferences" style={{ padding: '4px 0' }}>
                            <Command.Item
                                className="command-palette-item"
                                onSelect={() => {
                                    const isDark = profile?.preferences?.theme === 'dark';
                                    updatePreferences({ theme: isDark ? 'light' : 'dark' });
                                    close();
                                }}
                            >
                                {profile?.preferences?.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                                <span>Toggle theme</span>
                            </Command.Item>
                        </Command.Group>

                        {/* Tasks */}
                        {activeTasks.length > 0 && (
                            <Command.Group heading="Tasks" style={{ padding: '4px 0' }}>
                                {activeTasks.map(task => (
                                    <Command.Item
                                        key={task.id}
                                        className="command-palette-item"
                                        value={task.title}
                                        onSelect={() => { openTaskDetail(task.id); close(); }}
                                    >
                                        {task.status === 'done' ? (
                                            <CheckCircle2 size={16} style={{ color: 'rgb(var(--color-success))' }} />
                                        ) : (
                                            <FileText size={16} style={{ color: 'var(--text-secondary)' }} />
                                        )}
                                        <span className="truncate">{task.title}</span>
                                    </Command.Item>
                                ))}
                            </Command.Group>
                        )}
                    </Command.List>
                </Command>
            </div>
        </div>
    );
}
