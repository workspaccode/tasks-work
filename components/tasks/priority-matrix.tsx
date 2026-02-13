/**
 * @fileoverview Eisenhower Priority Matrix view.
 * Displays tasks in 4 quadrants: Urgent+Important, Important, Urgent, Neither.
 */

'use client';

import { useMemo } from 'react';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { Task } from '@/lib/types';
import { AlertTriangle, Star, Clock, Coffee } from 'lucide-react';
import { STATUS_CONFIG } from '@/lib/constants';

/** Eisenhower matrix with 4 quadrants */
export function PriorityMatrix() {
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const tasks = useTaskStore(s => s.tasks);
    const updateTask = useTaskStore(s => s.updateTask);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);

    const activeTasks = useMemo(() => {
        return tasks.filter(t =>
            t.workspaceId === activeWorkspaceId &&
            !t.deletedAt &&
            !t.parentId &&
            t.status !== 'done' &&
            t.status !== 'cancelled'
        );
    }, [tasks, activeWorkspaceId]);

    const quadrants = useMemo(() => ({
        urgentImportant: activeTasks.filter(t => t.isUrgent && t.isImportant),
        important: activeTasks.filter(t => !t.isUrgent && t.isImportant),
        urgent: activeTasks.filter(t => t.isUrgent && !t.isImportant),
        neither: activeTasks.filter(t => !t.isUrgent && !t.isImportant),
    }), [activeTasks]);

    const quadrantConfig = [
        {
            key: 'urgentImportant' as const,
            title: 'Do First',
            subtitle: 'Urgent & Important',
            icon: AlertTriangle,
            color: '#EF4444',
            tasks: quadrants.urgentImportant,
        },
        {
            key: 'important' as const,
            title: 'Schedule',
            subtitle: 'Important, Not Urgent',
            icon: Star,
            color: '#3B82F6',
            tasks: quadrants.important,
        },
        {
            key: 'urgent' as const,
            title: 'Delegate',
            subtitle: 'Urgent, Not Important',
            icon: Clock,
            color: '#F59E0B',
            tasks: quadrants.urgent,
        },
        {
            key: 'neither' as const,
            title: 'Eliminate',
            subtitle: 'Not Urgent, Not Important',
            icon: Coffee,
            color: '#6B7280',
            tasks: quadrants.neither,
        },
    ];

    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="heading-lg">Priority Matrix</h2>
                    <p className="text-caption">Drag tasks or click to set urgency/importance flags</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-caption">{activeTasks.length} active tasks</span>
                </div>
            </div>

            {/* Axis labels */}
            <div style={{ position: 'relative' }}>
                <div className="flex items-center justify-center gap-2" style={{ marginBottom: 8 }}>
                    <span className="text-caption">← Not Urgent</span>
                    <span style={{ flex: 1 }} />
                    <span className="text-caption font-semibold" style={{ color: 'var(--text-primary)' }}>URGENCY →</span>
                </div>
            </div>

            <div className="matrix-grid">
                {quadrantConfig.map(q => (
                    <div key={q.key} className="matrix-quadrant">
                        <div className="matrix-quadrant-title" style={{ color: q.color }}>
                            <q.icon size={14} />
                            <span>{q.title}</span>
                            <span className="kanban-column-count">{q.tasks.length}</span>
                        </div>
                        <p className="text-caption" style={{ marginBottom: 12, fontSize: '0.6875rem' }}>{q.subtitle}</p>

                        <div className="flex flex-col gap-2">
                            {q.tasks.map(task => (
                                <div
                                    key={task.id}
                                    className="kanban-card cursor-pointer"
                                    onClick={() => openTaskDetail(task.id)}
                                >
                                    <div className="flex items-center gap-2">
                                        <div style={{
                                            width: 8,
                                            height: 8,
                                            borderRadius: 'var(--radius-full)',
                                            background: STATUS_CONFIG[task.status].color,
                                            flexShrink: 0,
                                        }} />
                                        <span className="text-body truncate">{task.title}</span>
                                    </div>
                                </div>
                            ))}

                            {q.tasks.length === 0 && (
                                <div className="text-caption text-center" style={{ padding: 'var(--space-4)', opacity: 0.5 }}>
                                    No tasks in this quadrant
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
