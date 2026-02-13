/**
 * @fileoverview List view for tasks with sorting, grouping, and inline editing.
 * Displays tasks in a compact table format with sortable columns.
 */

'use client';

import { useMemo, useState } from 'react';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { STATUS_CONFIG, PRIORITIES } from '@/lib/constants';
import { cn, formatDate, isOverdue, calculateSubtaskProgress } from '@/lib/utils';
import type { Task, TaskStatus, TaskPriority, SortField, SortDirection } from '@/lib/types';
import {
    ChevronDown,
    ChevronRight,
    CheckCircle2,
    Circle,
    Clock,
    ArrowUp,
    ArrowDown,
    CheckSquare,
    Square,
    Minus,
} from 'lucide-react';

/** Table-style list view for tasks */
export function TaskList() {
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const tasks = useTaskStore(s => s.tasks);
    const changeStatus = useTaskStore(s => s.changeStatus);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);
    const sort = useUIStore(s => s.sort);
    const setSort = useUIStore(s => s.setSort);
    const groupBy = useUIStore(s => s.groupBy);
    const filters = useUIStore(s => s.filters);
    const selectedTaskIds = useUIStore(s => s.selectedTaskIds);
    const toggleTaskSelection = useUIStore(s => s.toggleTaskSelection);
    const selectAllTasks = useUIStore(s => s.selectAllTasks);
    const clearSelection = useUIStore(s => s.clearSelection);

    // Filter tasks
    const workspaceTasks = useMemo(() => {
        let filtered = tasks.filter(t =>
            t.workspaceId === activeWorkspaceId && !t.deletedAt && !t.parentId
        );

        if (filters.status?.length) filtered = filtered.filter(t => filters.status!.includes(t.status));
        if (filters.priority?.length) filtered = filtered.filter(t => filters.priority!.includes(t.priority));
        if (filters.search) {
            const q = filters.search.toLowerCase();
            filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
        }

        return filtered;
    }, [tasks, activeWorkspaceId, filters]);

    // Sort tasks
    const sortedTasks = useMemo(() => {
        const sorted = [...workspaceTasks];
        const dir = sort.direction === 'asc' ? 1 : -1;

        sorted.sort((a, b) => {
            switch (sort.field) {
                case 'title': return dir * a.title.localeCompare(b.title);
                case 'priority': {
                    const order = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };
                    return dir * (order[a.priority] - order[b.priority]);
                }
                case 'due_date': {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return dir * (new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
                }
                case 'status': return dir * a.status.localeCompare(b.status);
                case 'created_at': return dir * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                case 'updated_at': return dir * (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
                default: return 0;
            }
        });

        return sorted;
    }, [workspaceTasks, sort]);

    // Group tasks
    const groupedTasks = useMemo(() => {
        if (groupBy === 'none') return { 'All Tasks': sortedTasks };

        const groups: Record<string, Task[]> = {};
        sortedTasks.forEach(task => {
            let key = '';
            switch (groupBy) {
                case 'status': key = STATUS_CONFIG[task.status].label; break;
                case 'priority': key = PRIORITIES.find(p => p.value === task.priority)?.label || 'None'; break;
                default: key = 'Ungrouped';
            }
            if (!groups[key]) groups[key] = [];
            groups[key].push(task);
        });

        return groups;
    }, [sortedTasks, groupBy]);

    const toggleSort = (field: SortField) => {
        if (sort.field === field) {
            setSort({ field, direction: sort.direction === 'asc' ? 'desc' : 'asc' });
        } else {
            setSort({ field, direction: 'asc' });
        }
    };

    const allSelected = selectedTaskIds.length === sortedTasks.length && sortedTasks.length > 0;

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sort.field !== field) return null;
        return sort.direction === 'asc' ? <ArrowUp size={10} /> : <ArrowDown size={10} />;
    };

    return (
        <div className="task-list">
            {/* Header */}
            <div className="task-list-header">
                <div
                    className="flex items-center justify-center cursor-pointer"
                    onClick={() => allSelected ? clearSelection() : selectAllTasks(sortedTasks.map(t => t.id))}
                >
                    {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                </div>
                <div className="flex items-center gap-1 cursor-pointer" onClick={() => toggleSort('title')}>
                    Task <SortIcon field="title" />
                </div>
                <div className="flex items-center gap-1 cursor-pointer" onClick={() => toggleSort('status')}>
                    Status <SortIcon field="status" />
                </div>
                <div className="flex items-center gap-1 cursor-pointer" onClick={() => toggleSort('priority')}>
                    Priority <SortIcon field="priority" />
                </div>
                <div className="flex items-center gap-1 cursor-pointer" onClick={() => toggleSort('due_date')}>
                    Due Date <SortIcon field="due_date" />
                </div>
                <div>Progress</div>
            </div>

            {/* Rows */}
            {Object.entries(groupedTasks).map(([groupName, groupTasks]) => (
                <TaskGroup
                    key={groupName}
                    name={groupName}
                    tasks={groupTasks}
                    allTasks={tasks}
                    onTaskClick={openTaskDetail}
                    selectedIds={selectedTaskIds}
                    onToggleSelect={toggleTaskSelection}
                    showGroupHeader={groupBy !== 'none'}
                    onStatusChange={changeStatus}
                />
            ))}

            {sortedTasks.length === 0 && (
                <div className="empty-state">
                    <p className="empty-state-title">No tasks found</p>
                    <p className="empty-state-subtitle">Create a new task to get started, or adjust your filters.</p>
                </div>
            )}
        </div>
    );
}

// ─── Task Group ─────────────────────────────────────────────────────────────

interface TaskGroupProps {
    name: string;
    tasks: Task[];
    allTasks: Task[];
    onTaskClick: (id: string) => void;
    selectedIds: string[];
    onToggleSelect: (id: string) => void;
    showGroupHeader: boolean;
    onStatusChange: (id: string, status: TaskStatus) => void;
}

function TaskGroup({ name, tasks, allTasks, onTaskClick, selectedIds, onToggleSelect, showGroupHeader, onStatusChange }: TaskGroupProps) {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <>
            {showGroupHeader && (
                <div
                    className="flex items-center gap-2 cursor-pointer select-none"
                    style={{
                        padding: '8px 16px',
                        background: 'var(--bg-tertiary)',
                        borderBottom: '1px solid var(--border-primary)',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                    }}
                    onClick={() => setCollapsed(!collapsed)}
                >
                    {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    <span>{name}</span>
                    <span className="kanban-column-count">{tasks.length}</span>
                </div>
            )}

            {!collapsed && tasks.map(task => (
                <TaskListRow
                    key={task.id}
                    task={task}
                    allTasks={allTasks}
                    onClick={() => onTaskClick(task.id)}
                    selected={selectedIds.includes(task.id)}
                    onToggleSelect={() => onToggleSelect(task.id)}
                    onStatusChange={onStatusChange}
                />
            ))}
        </>
    );
}

// ─── Task List Row ──────────────────────────────────────────────────────────

interface TaskListRowProps {
    task: Task;
    allTasks: Task[];
    onClick: () => void;
    selected: boolean;
    onToggleSelect: () => void;
    onStatusChange: (id: string, status: TaskStatus) => void;
}

function TaskListRow({ task, allTasks, onClick, selected, onToggleSelect, onStatusChange }: TaskListRowProps) {
    const config = STATUS_CONFIG[task.status];
    const priority = PRIORITIES.find(p => p.value === task.priority);
    const overdue = isOverdue(task.dueDate);
    const subtaskProgress = calculateSubtaskProgress(task.id, allTasks);

    const StatusIcon = task.status === 'done'
        ? CheckCircle2
        : task.status === 'cancelled'
            ? Minus
            : Circle;

    return (
        <div
            className={cn('task-list-row', selected && 'selected')}
            style={selected ? { background: 'rgb(var(--color-primary) / 0.05)' } : undefined}
            onClick={onClick}
        >
            {/* Checkbox */}
            <div
                className="flex items-center justify-center"
                onClick={(e) => { e.stopPropagation(); onToggleSelect(); }}
            >
                {selected ? (
                    <CheckSquare size={16} style={{ color: 'rgb(var(--color-primary))' }} />
                ) : (
                    <Square size={16} style={{ color: 'var(--text-tertiary)' }} />
                )}
            </div>

            {/* Title */}
            <div className="flex items-center gap-2 truncate">
                <StatusIcon
                    size={16}
                    style={{ color: config.color, flexShrink: 0, cursor: 'pointer' }}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (task.status === 'done') onStatusChange(task.id, 'todo');
                        else onStatusChange(task.id, 'done');
                    }}
                />
                <span className={cn('truncate', task.status === 'done' && 'opacity-50')}
                    style={task.status === 'done' ? { textDecoration: 'line-through' } : undefined}>
                    {task.title}
                </span>
            </div>

            {/* Status badge */}
            <div>
                <span className="badge" style={{ background: config.bgColor, color: config.color }}>
                    {config.label}
                </span>
            </div>

            {/* Priority */}
            <div>
                {priority && task.priority !== 'none' && (
                    <span className="badge" style={{
                        background: `${priority.color}15`,
                        color: priority.color,
                    }}>
                        {priority.icon} {priority.label}
                    </span>
                )}
            </div>

            {/* Due date */}
            <div>
                {task.dueDate && (
                    <span className="text-caption" style={overdue ? { color: '#EF4444' } : undefined}>
                        <Clock size={10} style={{ display: 'inline', marginRight: 4 }} />
                        {formatDate(task.dueDate, 'MMM d')}
                    </span>
                )}
            </div>

            {/* Subtask progress */}
            <div>
                {subtaskProgress.total > 0 && (
                    <div className="flex items-center gap-2">
                        <div className="progress-bar" style={{ width: 40 }}>
                            <div
                                className="progress-bar-fill"
                                style={{ width: `${subtaskProgress.percentage}%` }}
                            />
                        </div>
                        <span className="text-caption">{subtaskProgress.percentage}%</span>
                    </div>
                )}
            </div>
        </div>
    );
}
