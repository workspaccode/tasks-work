/**
 * @fileoverview Kanban board view with drag-and-drop columns.
 * Tasks are grouped by status and can be dragged between columns.
 */

'use client';

import { useState, useMemo } from 'react';
import {
    DndContext,
    DragOverlay,
    closestCorners,
    PointerSensor,
    useSensor,
    useSensors,
    type DragStartEvent,
    type DragEndEvent,
    type DragOverEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { STATUS_CONFIG } from '@/lib/constants';
import { cn, isOverdue, formatDate, daysUntil, calculateSubtaskProgress } from '@/lib/utils';
import type { Task, TaskStatus } from '@/lib/types';
import { Clock, MessageSquare, GitBranch, AlertCircle, Repeat, CheckCircle2, Plus } from 'lucide-react';

/** Kanban board with drag-and-drop task cards */
export function TaskBoard() {
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const tasks = useTaskStore(s => s.tasks);
    const changeStatus = useTaskStore(s => s.changeStatus);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);
    const setIsCreatingTask = useUIStore(s => s.setIsCreatingTask);
    const filters = useUIStore(s => s.filters);

    const [activeTask, setActiveTask] = useState<Task | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    // Filter tasks for active workspace
    const workspaceTasks = useMemo(() => {
        let filtered = tasks.filter(t =>
            t.workspaceId === activeWorkspaceId &&
            !t.deletedAt &&
            !t.parentId // Don't show subtasks at top level
        );

        // Apply filters
        if (filters.status?.length) filtered = filtered.filter(t => filters.status!.includes(t.status));
        if (filters.priority?.length) filtered = filtered.filter(t => filters.priority!.includes(t.priority));
        if (filters.search) {
            const q = filters.search.toLowerCase();
            filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
        }

        return filtered;
    }, [tasks, activeWorkspaceId, filters]);

    // Group tasks by status
    const columns: Record<TaskStatus, Task[]> = useMemo(() => {
        const cols: Record<TaskStatus, Task[]> = {
            backlog: [],
            todo: [],
            in_progress: [],
            in_review: [],
            done: [],
            cancelled: [],
        };

        workspaceTasks.forEach(t => {
            if (cols[t.status]) {
                cols[t.status].push(t);
            }
        });

        // Sort by order within each column
        Object.keys(cols).forEach(key => {
            cols[key as TaskStatus].sort((a, b) => a.order - b.order);
        });

        return cols;
    }, [workspaceTasks]);

    const visibleStatuses: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

    const handleDragStart = (event: DragStartEvent) => {
        const task = workspaceTasks.find(t => t.id === event.active.id);
        if (task) setActiveTask(task);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        setActiveTask(null);
        const { active, over } = event;
        if (!over) return;

        const taskId = active.id as string;
        const overId = over.id as string;

        // Check if dropped on a column
        if (visibleStatuses.includes(overId as TaskStatus)) {
            changeStatus(taskId, overId as TaskStatus);
        } else {
            // Dropped on another task — get that task's status
            const overTask = workspaceTasks.find(t => t.id === overId);
            if (overTask && overTask.status !== activeTask?.status) {
                changeStatus(taskId, overTask.status);
            }
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="kanban-board">
                {visibleStatuses.map(status => (
                    <KanbanColumn
                        key={status}
                        status={status}
                        tasks={columns[status]}
                        onTaskClick={openTaskDetail}
                        onAddTask={() => setIsCreatingTask(true)}
                    />
                ))}
            </div>

            <DragOverlay>
                {activeTask && <TaskCardOverlay task={activeTask} />}
            </DragOverlay>
        </DndContext>
    );
}

// ─── Kanban Column ──────────────────────────────────────────────────────────

interface KanbanColumnProps {
    status: TaskStatus;
    tasks: Task[];
    onTaskClick: (id: string) => void;
    onAddTask: () => void;
}

function KanbanColumn({ status, tasks, onTaskClick, onAddTask }: KanbanColumnProps) {
    const config = STATUS_CONFIG[status];
    const allTasks = useTaskStore(s => s.tasks);

    return (
        <div className="kanban-column" id={`column-${status}`}>
            <div className="kanban-column-header">
                <div className="kanban-column-title">
                    <div style={{
                        width: 8,
                        height: 8,
                        borderRadius: 'var(--radius-full)',
                        background: config.color,
                        boxShadow: `0 0 8px ${config.color}60`,
                    }} />
                    <span>{config.label}</span>
                    <span className="kanban-column-count">{tasks.length}</span>
                </div>
                <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={onAddTask}
                    title="Add task"
                >
                    <Plus size={14} />
                </button>
            </div>

            <SortableContext
                id={status}
                items={tasks.map(t => t.id)}
                strategy={verticalListSortingStrategy}
            >
                <div className="kanban-column-body">
                    {tasks.map(task => (
                        <SortableTaskCard
                            key={task.id}
                            task={task}
                            onClick={() => onTaskClick(task.id)}
                            allTasks={allTasks}
                        />
                    ))}

                    {tasks.length === 0 && (
                        <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                            <p className="text-caption">No tasks</p>
                        </div>
                    )}
                </div>
            </SortableContext>
        </div>
    );
}

// ─── Sortable Task Card ─────────────────────────────────────────────────────

interface SortableTaskCardProps {
    task: Task;
    onClick: () => void;
    allTasks: Task[];
}

function SortableTaskCard({ task, onClick, allTasks }: SortableTaskCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1, // Hide original when dragging (overlay takes over)
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={cn('kanban-card', isDragging && 'kanban-card-dragging')}
            onClick={(e) => {
                e.stopPropagation();
                onClick();
            }}
        >
            <TaskCardContent task={task} allTasks={allTasks} />
        </div>
    );
}

// ─── Task Card Content ──────────────────────────────────────────────────────

function TaskCardContent({ task, allTasks }: { task: Task; allTasks: Task[] }) {
    const workspace = useWorkspaceStore(s => s.workspaces.find(w => w.id === task.workspaceId));
    const priorityColors: Record<string, string> = {
        urgent: '#EF4444',
        high: '#F59E0B',
        medium: '#3B82F6',
        low: '#6B7280',
        none: 'transparent',
    };

    const subtaskProgress = calculateSubtaskProgress(task.id, allTasks);
    const overdue = isOverdue(task.dueDate);
    const taskLabels = workspace?.labels.filter(l => task.labelIds.includes(l.id)) || [];

    return (
        <>
            {/* Priority indicator */}
            {task.priority !== 'none' && (
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 3,
                    height: '100%',
                    background: priorityColors[task.priority],
                    borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
                }} />
            )}

            {/* Labels */}
            {taskLabels.length > 0 && (
                <div className="flex gap-1 flex-wrap" style={{ marginBottom: 6 }}>
                    {taskLabels.map(label => (
                        <span
                            key={label.id}
                            className="badge"
                            style={{
                                background: `${label.color}20`,
                                color: label.color,
                                fontSize: '0.5625rem',
                                padding: '1px 6px',
                            }}
                        >
                            {label.name}
                        </span>
                    ))}
                </div>
            )}

            {/* Title */}
            <div className="kanban-card-title">{task.title}</div>

            {/* Meta */}
            <div className="kanban-card-meta">
                {/* Due date */}
                {task.dueDate && (
                    <span
                        className="badge"
                        style={{
                            background: overdue ? '#EF444420' : 'var(--bg-tertiary)',
                            color: overdue ? '#EF4444' : 'var(--text-secondary)',
                            fontSize: '0.625rem',
                        }}
                    >
                        <Clock size={10} />
                        {formatDate(task.dueDate, 'MMM d')}
                    </span>
                )}

                {/* Subtask progress */}
                {subtaskProgress.total > 0 && (
                    <span className="badge" style={{
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.625rem',
                    }}>
                        <CheckCircle2 size={10} />
                        {subtaskProgress.completed}/{subtaskProgress.total}
                    </span>
                )}

                {/* Comments count */}
                {task.comments.length > 0 && (
                    <span className="badge" style={{
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.625rem',
                    }}>
                        <MessageSquare size={10} />
                        {task.comments.length}
                    </span>
                )}

                {/* Dependencies */}
                {task.dependencies.length > 0 && (
                    <span className="badge" style={{
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.625rem',
                    }}>
                        <GitBranch size={10} />
                        {task.dependencies.length}
                    </span>
                )}

                {/* Recurring */}
                {task.isRecurring && (
                    <Repeat size={12} style={{ color: 'rgb(var(--color-primary))', opacity: 0.7 }} />
                )}
            </div>
        </>
    );
}

// ─── Drag Overlay Card ──────────────────────────────────────────────────────

function TaskCardOverlay({ task }: { task: Task }) {
    const allTasks = useTaskStore(s => s.tasks);
    return (
        <div className="kanban-card" style={{
            boxShadow: 'var(--shadow-xl)',
            transform: 'rotate(2deg) scale(1.02)',
            cursor: 'grabbing',
            borderColor: 'var(--border-focus)',
            backdropFilter: 'blur(4px)',
            background: 'var(--bg-elevated)',
        }}>
            <TaskCardContent task={task} allTasks={allTasks} />
        </div>
    );
}
