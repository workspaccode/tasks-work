/**
 * @fileoverview Main app shell with sidebar, header, and content area.
 * Orchestrates view switching and keyboard shortcuts.
 */

'use client';

import { useEffect, useCallback, useState } from 'react';
import { useUIStore, useWorkspaceStore, useTaskStore, useUserStore } from '@/lib/store';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { TaskBoard } from '@/components/tasks/task-board';
import { TaskList } from '@/components/tasks/task-list';
import { TaskCalendar } from '@/components/tasks/task-calendar';
import { PriorityMatrix } from '@/components/tasks/priority-matrix';
import { TaskDetail } from '@/components/tasks/task-detail';
import { TaskForm } from '@/components/tasks/task-form';
import { CommandPalette } from '@/components/ui/command-palette';
import { AnalyticsDashboard } from '@/components/analytics/analytics-dashboard';
import { SettingsPanel } from '@/components/workspace/settings-panel';
import { AutomationRules } from '@/components/automation/automation-rules';

/** The main application shell rendered after onboarding */
export function AppShell() {
    const activeView = useUIStore(s => s.activeView);
    const taskDetailId = useUIStore(s => s.taskDetailId);
    const commandPaletteOpen = useUIStore(s => s.commandPaletteOpen);
    const isCreatingTask = useUIStore(s => s.isCreatingTask);
    const setCommandPaletteOpen = useUIStore(s => s.setCommandPaletteOpen);
    const setActiveView = useUIStore(s => s.setActiveView);
    const closeTaskDetail = useUIStore(s => s.closeTaskDetail);
    const setIsCreatingTask = useUIStore(s => s.setIsCreatingTask);
    const sidebarOpen = useUIStore(s => s.sidebarOpen);
    const toggleSidebar = useUIStore(s => s.toggleSidebar);
    const [activeSection, setActiveSection] = useState<'tasks' | 'analytics' | 'settings' | 'automation'>('tasks');

    // Global keyboard shortcuts
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Cmd/Ctrl + K = Command palette
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            setCommandPaletteOpen(!commandPaletteOpen);
            return;
        }

        // Cmd/Ctrl + B = Toggle sidebar
        if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
            e.preventDefault();
            toggleSidebar();
            return;
        }

        // Don't capture shortcuts when typing in inputs
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
            return;
        }

        // Escape = Close modals
        if (e.key === 'Escape') {
            if (commandPaletteOpen) setCommandPaletteOpen(false);
            else if (taskDetailId) closeTaskDetail();
            else if (isCreatingTask) setIsCreatingTask(false);
            return;
        }

        // N = New task
        if (e.key === 'n' && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            setIsCreatingTask(true);
            return;
        }

        // Alt + 1/2/3/4 = Switch views
        if (e.altKey) {
            switch (e.key) {
                case '1': e.preventDefault(); setActiveView('kanban'); setActiveSection('tasks'); break;
                case '2': e.preventDefault(); setActiveView('list'); setActiveSection('tasks'); break;
                case '3': e.preventDefault(); setActiveView('calendar'); setActiveSection('tasks'); break;
                case '4': e.preventDefault(); setActiveView('matrix'); setActiveSection('tasks'); break;
            }
        }
    }, [commandPaletteOpen, taskDetailId, isCreatingTask, setCommandPaletteOpen, toggleSidebar, closeTaskDetail, setIsCreatingTask, setActiveView]);

    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    /** Renders the active content view */
    const renderContent = () => {
        if (activeSection === 'analytics') return <AnalyticsDashboard />;
        if (activeSection === 'settings') return <SettingsPanel />;
        if (activeSection === 'automation') return <AutomationRules />;

        switch (activeView) {
            case 'kanban': return <TaskBoard />;
            case 'list': return <TaskList />;
            case 'calendar': return <TaskCalendar />;
            case 'matrix': return <PriorityMatrix />;
            default: return <TaskBoard />;
        }
    };

    return (
        <div className="app-container">
            <Sidebar
                activeSection={activeSection}
                onSectionChange={setActiveSection}
            />

            <div className="main-content">
                <Header
                    activeSection={activeSection}
                    onSectionChange={setActiveSection}
                />
                <div className="content-area">
                    {renderContent()}
                </div>
            </div>

            {/* Task Detail Side Panel */}
            {taskDetailId && <TaskDetail taskId={taskDetailId} />}

            {/* Create Task Modal */}
            {isCreatingTask && (
                <TaskForm onClose={() => setIsCreatingTask(false)} />
            )}

            {/* Command Palette */}
            {commandPaletteOpen && <CommandPalette />}
        </div>
    );
}
