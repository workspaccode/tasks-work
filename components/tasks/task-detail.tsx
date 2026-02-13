/**
 * @fileoverview Task detail side panel with rich editing, comments,
 * subtasks, time tracking, dependencies, and activity timeline.
 */

'use client';

import { useState, FormEvent, useMemo } from 'react';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { STATUS_CONFIG, PRIORITIES } from '@/lib/constants';
import { formatDate, formatRelativeTime, calculateSubtaskProgress, cn, isOverdue, daysUntil } from '@/lib/utils';
import type { Task, TaskStatus, TaskPriority } from '@/lib/types';
import {
    X,
    Calendar,
    Clock,
    Tag,
    GitBranch,
    ChevronDown,
    Plus,
    Trash2,
    Copy,
    CheckCircle2,
    Circle,
    MessageSquare,
    Activity,
    Timer,
    AlertTriangle,
    Star,
    Send,
    Play,
    Square,
    MoreHorizontal,
} from 'lucide-react';

interface TaskDetailProps {
    taskId: string;
}

/** Full task detail panel (slides in from right) */
export function TaskDetail({ taskId }: TaskDetailProps) {
    const task = useTaskStore(s => s.tasks.find(t => t.id === taskId));
    const allTasks = useTaskStore(s => s.tasks);
    const updateTask = useTaskStore(s => s.updateTask);
    const deleteTask = useTaskStore(s => s.deleteTask);
    const duplicateTask = useTaskStore(s => s.duplicateTask);
    const changeStatus = useTaskStore(s => s.changeStatus);
    const addSubtask = useTaskStore(s => s.addSubtask);
    const addComment = useTaskStore(s => s.addComment);
    const addTimeEntry = useTaskStore(s => s.addTimeEntry);
    const closeTaskDetail = useUIStore(s => s.closeTaskDetail);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);
    const workspace = useWorkspaceStore(s => s.workspaces.find(w => w.id === task?.workspaceId));

    const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>('details');
    const [newComment, setNewComment] = useState('');
    const [newSubtask, setNewSubtask] = useState('');
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [isEditingDesc, setIsEditingDesc] = useState(false);
    const [editDesc, setEditDesc] = useState('');
    const [showStatusMenu, setShowStatusMenu] = useState(false);
    const [showPriorityMenu, setShowPriorityMenu] = useState(false);
    const [showLabelMenu, setShowLabelMenu] = useState(false);
    const [trackingMinutes, setTrackingMinutes] = useState('');
    const [trackingDesc, setTrackingDesc] = useState('');

    if (!task) return null;

    const subtasks = allTasks.filter(t => t.parentId === taskId && !t.deletedAt);
    const subtaskProgress = calculateSubtaskProgress(taskId, allTasks);
    const overdue = isOverdue(task.dueDate);
    const taskLabels = workspace?.labels.filter(l => task.labelIds.includes(l.id)) || [];
    const daysLeft = daysUntil(task.dueDate);

    const handleTitleSave = () => {
        if (editTitle.trim()) updateTask(taskId, { title: editTitle.trim() });
        setIsEditingTitle(false);
    };

    const handleDescSave = () => {
        updateTask(taskId, { description: editDesc });
        setIsEditingDesc(false);
    };

    const handleAddComment = (e: FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        addComment(taskId, newComment.trim());
        setNewComment('');
    };

    const handleAddSubtask = (e: FormEvent) => {
        e.preventDefault();
        if (!newSubtask.trim()) return;
        addSubtask(taskId, newSubtask.trim());
        setNewSubtask('');
    };

    const handleAddTime = (e: FormEvent) => {
        e.preventDefault();
        const mins = parseInt(trackingMinutes);
        if (!mins || mins <= 0) return;
        addTimeEntry(taskId, {
            startTime: new Date().toISOString(),
            durationMinutes: mins,
            description: trackingDesc || 'Work session',
        });
        setTrackingMinutes('');
        setTrackingDesc('');
    };

    const handleToggleLabel = (labelId: string) => {
        const currentIds = task.labelIds || [];
        const newIds = currentIds.includes(labelId)
            ? currentIds.filter(id => id !== labelId)
            : [...currentIds, labelId];
        updateTask(taskId, { labelIds: newIds });
    };

    return (
        <div className="task-detail-overlay" onClick={closeTaskDetail}>
            <div className="task-detail-panel" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="task-detail-header">
                    <div className="flex items-center gap-2">
                        <span className="text-caption">
                            {task.parentId ? 'Sub-task' : 'Task'}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => {
                                const newId = duplicateTask(taskId);
                                openTaskDetail(newId);
                            }}
                            title="Duplicate"
                        >
                            <Copy size={14} />
                        </button>
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => { deleteTask(taskId); closeTaskDetail(); }}
                            title="Delete"
                            style={{ color: 'rgb(var(--color-danger))' }}
                        >
                            <Trash2 size={14} />
                        </button>
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={closeTaskDetail}
                            title="Close (Esc)"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="task-detail-body">
                    {/* Status + Priority Row */}
                    <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 16 }}>
                        {/* Status Dropdown */}
                        <div className="dropdown" style={{ position: 'relative' }}>
                            <button
                                className="badge cursor-pointer"
                                style={{
                                    background: STATUS_CONFIG[task.status].bgColor,
                                    color: STATUS_CONFIG[task.status].color,
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                }}
                                onClick={() => setShowStatusMenu(!showStatusMenu)}
                            >
                                {STATUS_CONFIG[task.status].label}
                                <ChevronDown size={10} />
                            </button>
                            {showStatusMenu && (
                                <div className="dropdown-menu" style={{ minWidth: 160 }}>
                                    {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map(s => (
                                        <div
                                            key={s}
                                            className="dropdown-item"
                                            onClick={() => { changeStatus(taskId, s); setShowStatusMenu(false); }}
                                        >
                                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_CONFIG[s].color }} />
                                            {STATUS_CONFIG[s].label}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Priority Dropdown */}
                        <div className="dropdown" style={{ position: 'relative' }}>
                            <button
                                className="badge cursor-pointer"
                                style={{
                                    background: 'var(--bg-tertiary)',
                                    color: 'var(--text-secondary)',
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                }}
                                onClick={() => setShowPriorityMenu(!showPriorityMenu)}
                            >
                                {PRIORITIES.find(p => p.value === task.priority)?.icon}{' '}
                                {PRIORITIES.find(p => p.value === task.priority)?.label}
                                <ChevronDown size={10} />
                            </button>
                            {showPriorityMenu && (
                                <div className="dropdown-menu" style={{ minWidth: 140 }}>
                                    {PRIORITIES.map(p => (
                                        <div
                                            key={p.value}
                                            className="dropdown-item"
                                            onClick={() => { updateTask(taskId, { priority: p.value }); setShowPriorityMenu(false); }}
                                        >
                                            <span>{p.icon}</span> {p.label}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Urgency / Importance toggles */}
                        <button
                            className={cn('btn btn-sm', task.isUrgent ? 'btn-danger' : 'btn-ghost')}
                            onClick={() => updateTask(taskId, { isUrgent: !task.isUrgent })}
                            title="Toggle urgent flag"
                            style={{ fontSize: '0.6875rem' }}
                        >
                            <AlertTriangle size={12} />
                            Urgent
                        </button>

                        <button
                            className={cn('btn btn-sm', task.isImportant ? 'btn-primary' : 'btn-ghost')}
                            onClick={() => updateTask(taskId, { isImportant: !task.isImportant })}
                            title="Toggle important flag"
                            style={{ fontSize: '0.6875rem' }}
                        >
                            <Star size={12} />
                            Important
                        </button>
                    </div>

                    {/* Title */}
                    {isEditingTitle ? (
                        <input
                            className="input heading-lg"
                            style={{ marginBottom: 8, fontWeight: 600 }}
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            onBlur={handleTitleSave}
                            onKeyDown={e => { if (e.key === 'Enter') handleTitleSave(); if (e.key === 'Escape') setIsEditingTitle(false); }}
                            autoFocus
                        />
                    ) : (
                        <h2
                            className="heading-lg cursor-pointer"
                            style={{
                                marginBottom: 8,
                                textDecoration: task.status === 'done' ? 'line-through' : undefined,
                                opacity: task.status === 'done' ? 0.6 : 1,
                            }}
                            onClick={() => { setEditTitle(task.title); setIsEditingTitle(true); }}
                        >
                            {task.title}
                        </h2>
                    )}

                    {/* Description */}
                    {isEditingDesc ? (
                        <textarea
                            className="input textarea"
                            value={editDesc}
                            onChange={e => setEditDesc(e.target.value)}
                            onBlur={handleDescSave}
                            onKeyDown={e => { if (e.key === 'Escape') setIsEditingDesc(false); }}
                            autoFocus
                            style={{ marginBottom: 16 - 8 }}
                        />
                    ) : (
                        <p
                            className="text-body cursor-pointer"
                            style={{ color: task.description ? 'var(--text-secondary)' : 'var(--text-tertiary)', marginBottom: 24, minHeight: 20 }}
                            onClick={() => { setEditDesc(task.description); setIsEditingDesc(true); }}
                        >
                            {task.description || 'Click to add a description...'}
                        </p>
                    )}

                    {/* Properties Grid */}
                    <div className="task-detail-section">
                        <div className="task-detail-section-title">Properties</div>
                        <div className="flex flex-col gap-3">
                            {/* Due Date */}
                            <div className="flex items-center gap-3">
                                <Calendar size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                <span className="text-caption" style={{ width: 80 }}>Due date</span>
                                <input
                                    type="date"
                                    className="input"
                                    style={{ flex: 1, padding: '4px 8px', fontSize: '0.8125rem' }}
                                    value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                                    onChange={e => updateTask(taskId, { dueDate: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                                />
                                {task.dueDate && daysLeft !== null && (
                                    <span className={cn('text-caption', overdue && 'badge')} style={overdue ? { background: '#EF444420', color: '#EF4444', padding: '1px 6px', borderRadius: 'var(--radius-full)' } : undefined}>
                                        {overdue ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                                    </span>
                                )}
                            </div>

                            {/* Start Date */}
                            <div className="flex items-center gap-3">
                                <Calendar size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                <span className="text-caption" style={{ width: 80 }}>Start date</span>
                                <input
                                    type="date"
                                    className="input"
                                    style={{ flex: 1, padding: '4px 8px', fontSize: '0.8125rem' }}
                                    value={task.startDate ? task.startDate.split('T')[0] : ''}
                                    onChange={e => updateTask(taskId, { startDate: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                                />
                            </div>

                            {/* Labels */}
                            <div className="flex items-center gap-3">
                                <Tag size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                <span className="text-caption" style={{ width: 80 }}>Labels</span>
                                <div className="flex-1 relative">
                                    <div className="flex gap-1 flex-wrap items-center">
                                        {taskLabels.map(l => (
                                            <span
                                                key={l.id}
                                                className="badge cursor-pointer"
                                                style={{ background: `${l.color}20`, color: l.color }}
                                                onClick={() => handleToggleLabel(l.id)}
                                            >
                                                {l.name} ×
                                            </span>
                                        ))}
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => setShowLabelMenu(!showLabelMenu)}
                                            style={{ fontSize: '0.6875rem', padding: '2px 6px' }}
                                        >
                                            <Plus size={10} /> Add
                                        </button>
                                    </div>
                                    {showLabelMenu && workspace && (
                                        <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', left: 0 }}>
                                            {workspace.labels.map(l => (
                                                <div key={l.id} className="dropdown-item" onClick={() => handleToggleLabel(l.id)}>
                                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: l.color }} />
                                                    {l.name}
                                                    {task.labelIds.includes(l.id) && <CheckCircle2 size={12} style={{ marginLeft: 'auto', color: 'rgb(var(--color-success))' }} />}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Time Tracking */}
                            <div className="flex items-center gap-3">
                                <Timer size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                <span className="text-caption" style={{ width: 80 }}>Time</span>
                                <div className="flex items-center gap-2">
                                    {task.estimatedMinutes && (
                                        <span className="text-caption">Est: {task.estimatedMinutes}m</span>
                                    )}
                                    <span className="text-caption">Actual: {task.actualMinutes}m</span>
                                    {task.estimatedMinutes && task.actualMinutes > 0 && (
                                        <span className={cn('badge', task.actualMinutes > task.estimatedMinutes ? 'badge' : '')} style={{
                                            background: task.actualMinutes > task.estimatedMinutes ? '#EF444415' : '#10B98115',
                                            color: task.actualMinutes > task.estimatedMinutes ? '#EF4444' : '#10B981',
                                            fontSize: '0.625rem',
                                        }}>
                                            {task.actualMinutes > task.estimatedMinutes ? 'Over' : 'Under'} by {Math.abs(task.actualMinutes - task.estimatedMinutes)}m
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Estimated time input */}
                            <div className="flex items-center gap-3">
                                <Clock size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                <span className="text-caption" style={{ width: 80 }}>Estimate</span>
                                <input
                                    type="number"
                                    className="input"
                                    style={{ width: 80, padding: '4px 8px', fontSize: '0.8125rem' }}
                                    placeholder="min"
                                    value={task.estimatedMinutes || ''}
                                    onChange={e => updateTask(taskId, { estimatedMinutes: parseInt(e.target.value) || undefined })}
                                />
                                <span className="text-caption">minutes</span>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="tabs" style={{ marginBottom: 16 }}>
                        <div className={cn('tab', activeTab === 'details' && 'active')} onClick={() => setActiveTab('details')}>
                            Details
                        </div>
                        <div className={cn('tab', activeTab === 'comments' && 'active')} onClick={() => setActiveTab('comments')}>
                            <MessageSquare size={12} style={{ display: 'inline', marginRight: 4 }} />
                            Comments ({task.comments.length})
                        </div>
                        <div className={cn('tab', activeTab === 'activity' && 'active')} onClick={() => setActiveTab('activity')}>
                            <Activity size={12} style={{ display: 'inline', marginRight: 4 }} />
                            Activity
                        </div>
                    </div>

                    {/* Tab Content */}
                    {activeTab === 'details' && (
                        <>
                            {/* Subtasks */}
                            <div className="task-detail-section">
                                <div className="task-detail-section-title">
                                    Sub-tasks
                                    {subtaskProgress.total > 0 && (
                                        <span style={{ fontWeight: 400, marginLeft: 8 }}>
                                            {subtaskProgress.completed}/{subtaskProgress.total} ({subtaskProgress.percentage}%)
                                        </span>
                                    )}
                                </div>

                                {subtaskProgress.total > 0 && (
                                    <div className="progress-bar" style={{ marginBottom: 12 }}>
                                        <div className="progress-bar-fill" style={{ width: `${subtaskProgress.percentage}%` }} />
                                    </div>
                                )}

                                <div className="flex flex-col gap-1">
                                    {subtasks.map(st => (
                                        <div
                                            key={st.id}
                                            className="flex items-center gap-2 cursor-pointer"
                                            style={{ padding: '4px 0' }}
                                        >
                                            <button
                                                className="btn btn-ghost btn-icon btn-sm"
                                                onClick={() => changeStatus(st.id, st.status === 'done' ? 'todo' : 'done')}
                                            >
                                                {st.status === 'done' ? (
                                                    <CheckCircle2 size={16} style={{ color: 'rgb(var(--color-success))' }} />
                                                ) : (
                                                    <Circle size={16} style={{ color: 'var(--text-tertiary)' }} />
                                                )}
                                            </button>
                                            <span
                                                className={cn('text-body flex-1 cursor-pointer', st.status === 'done' && 'opacity-50')}
                                                style={st.status === 'done' ? { textDecoration: 'line-through' } : undefined}
                                                onClick={() => openTaskDetail(st.id)}
                                            >
                                                {st.title}
                                            </span>
                                        </div>
                                    ))}

                                    {/* Add subtask form */}
                                    <form onSubmit={handleAddSubtask} className="flex items-center gap-2" style={{ marginTop: 4 }}>
                                        <Plus size={14} style={{ color: 'var(--text-tertiary)' }} />
                                        <input
                                            className="input"
                                            style={{ flex: 1, padding: '4px 8px', fontSize: '0.8125rem', border: 'none', background: 'transparent' }}
                                            placeholder="Add sub-task..."
                                            value={newSubtask}
                                            onChange={e => setNewSubtask(e.target.value)}
                                        />
                                    </form>
                                </div>
                            </div>

                            {/* Time Tracking */}
                            <div className="task-detail-section">
                                <div className="task-detail-section-title">Log Time</div>
                                <form onSubmit={handleAddTime} className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        className="input"
                                        style={{ width: 70, padding: '4px 8px', fontSize: '0.8125rem' }}
                                        placeholder="min"
                                        value={trackingMinutes}
                                        onChange={e => setTrackingMinutes(e.target.value)}
                                    />
                                    <input
                                        className="input"
                                        style={{ flex: 1, padding: '4px 8px', fontSize: '0.8125rem' }}
                                        placeholder="Description..."
                                        value={trackingDesc}
                                        onChange={e => setTrackingDesc(e.target.value)}
                                    />
                                    <button className="btn btn-primary btn-sm" type="submit">
                                        <Play size={12} />
                                        Log
                                    </button>
                                </form>

                                {task.timeEntries.length > 0 && (
                                    <div className="flex flex-col gap-1" style={{ marginTop: 8 }}>
                                        {task.timeEntries.map(entry => (
                                            <div key={entry.id} className="flex items-center gap-2 text-caption">
                                                <Timer size={10} />
                                                <span>{entry.durationMinutes}m</span>
                                                <span className="flex-1 truncate">{entry.description}</span>
                                                <span>{formatRelativeTime(entry.startTime)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* Comments Tab */}
                    {activeTab === 'comments' && (
                        <div className="task-detail-section">
                            <div className="flex flex-col gap-3">
                                {task.comments.map(comment => (
                                    <div key={comment.id} className="card" style={{ padding: 'var(--space-3)' }}>
                                        <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                                            <div className="avatar avatar-sm">U</div>
                                            <span className="text-caption">{formatRelativeTime(comment.createdAt)}</span>
                                        </div>
                                        <p className="text-body">{comment.content}</p>
                                    </div>
                                ))}

                                {task.comments.length === 0 && (
                                    <p className="text-body" style={{ color: 'var(--text-tertiary)' }}>
                                        No comments yet. Be the first to add one.
                                    </p>
                                )}

                                <form onSubmit={handleAddComment} className="flex items-center gap-2">
                                    <input
                                        className="input flex-1"
                                        placeholder="Write a comment..."
                                        value={newComment}
                                        onChange={e => setNewComment(e.target.value)}
                                    />
                                    <button className="btn btn-primary btn-sm" type="submit" disabled={!newComment.trim()}>
                                        <Send size={12} />
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Activity Tab */}
                    {activeTab === 'activity' && (
                        <div className="task-detail-section">
                            <div className="flex flex-col gap-2">
                                {task.activityLog
                                    .slice()
                                    .reverse()
                                    .map(entry => (
                                        <div key={entry.id} className="flex items-start gap-3" style={{ padding: '4px 0' }}>
                                            <Activity size={12} style={{ color: 'var(--text-tertiary)', marginTop: 4, flexShrink: 0 }} />
                                            <div>
                                                <span className="text-body">
                                                    {entry.action === 'created' && 'Task created'}
                                                    {entry.action === 'updated' && entry.field && (
                                                        <>Changed <strong>{entry.field.replace(/_/g, ' ')}</strong>{entry.oldValue ? ` from "${entry.oldValue}"` : ''} to &quot;{entry.newValue}&quot;</>
                                                    )}
                                                    {entry.action === 'dependency_added' && `Added dependency`}
                                                </span>
                                                <div className="text-caption">{formatRelativeTime(entry.timestamp)}</div>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
