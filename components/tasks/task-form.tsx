/**
 * @fileoverview Task creation/editing modal form.
 * Supports all task fields: title, description, status, priority,
 * due date, labels, estimated time, urgency/importance flags, and recurrence.
 */

'use client';

import { useState, FormEvent } from 'react';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { STATUS_CONFIG, PRIORITIES, RECURRENCE_OPTIONS, DAYS_OF_WEEK } from '@/lib/constants';
import type { TaskStatus, TaskPriority, RecurrencePattern } from '@/lib/types';
import {
    X,
    Calendar,
    Clock,
    Tag,
    AlertTriangle,
    Star,
    Repeat,
    ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskFormProps {
    onClose: () => void;
    editTaskId?: string;
}

/** Modal form for creating or editing a task */
export function TaskForm({ onClose, editTaskId }: TaskFormProps) {
    const createTask = useTaskStore(s => s.createTask);
    const updateTask = useTaskStore(s => s.updateTask);
    const existingTask = useTaskStore(s => editTaskId ? s.tasks.find(t => t.id === editTaskId) : undefined);
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const workspace = useWorkspaceStore(s => s.workspaces.find(w => w.id === activeWorkspaceId));
    const openTaskDetail = useUIStore(s => s.openTaskDetail);

    const [title, setTitle] = useState(existingTask?.title || '');
    const [description, setDescription] = useState(existingTask?.description || '');
    const [status, setStatus] = useState<TaskStatus>(existingTask?.status || 'todo');
    const [priority, setPriority] = useState<TaskPriority>(existingTask?.priority || 'none');
    const [dueDate, setDueDate] = useState(existingTask?.dueDate?.split('T')[0] || '');
    const [startDate, setStartDate] = useState(existingTask?.startDate?.split('T')[0] || '');
    const [estimatedMinutes, setEstimatedMinutes] = useState(existingTask?.estimatedMinutes?.toString() || '');
    const [isUrgent, setIsUrgent] = useState(existingTask?.isUrgent || false);
    const [isImportant, setIsImportant] = useState(existingTask?.isImportant || false);
    const [selectedLabels, setSelectedLabels] = useState<string[]>(existingTask?.labelIds || []);
    const [isRecurring, setIsRecurring] = useState(existingTask?.isRecurring || false);
    const [recurrencePattern, setRecurrencePattern] = useState<RecurrencePattern>(
        existingTask?.recurrence?.pattern || 'daily'
    );
    const [recurrenceInterval, setRecurrenceInterval] = useState(
        existingTask?.recurrence?.interval?.toString() || '1'
    );
    const [showStatusDropdown, setShowStatusDropdown] = useState(false);
    const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !activeWorkspaceId) return;

        const taskData = {
            workspaceId: activeWorkspaceId,
            title: title.trim(),
            description: description.trim(),
            status,
            priority,
            dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
            startDate: startDate ? new Date(startDate).toISOString() : undefined,
            estimatedMinutes: estimatedMinutes ? parseInt(estimatedMinutes) : undefined,
            isUrgent,
            isImportant,
            labelIds: selectedLabels,
            isRecurring,
            recurrence: isRecurring
                ? {
                    pattern: recurrencePattern,
                    interval: parseInt(recurrenceInterval) || 1,
                    occurrenceCount: 0,
                }
                : undefined,
        };

        if (editTaskId) {
            updateTask(editTaskId, taskData);
        } else {
            const newId = createTask(taskData);
            openTaskDetail(newId);
        }

        onClose();
    };

    const toggleLabel = (id: string) => {
        setSelectedLabels(prev =>
            prev.includes(id) ? prev.filter(l => l !== id) : [...prev, id]
        );
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="heading-md">{editTaskId ? 'Edit Task' : 'New Task'}</h3>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        {/* Title */}
                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <input
                                className="input"
                                type="text"
                                placeholder="Task title..."
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                autoFocus
                                required
                                style={{ fontSize: '1rem', fontWeight: 500, padding: '10px 12px' }}
                            />
                        </div>

                        {/* Description */}
                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <textarea
                                className="input textarea"
                                placeholder="Add a description..."
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                style={{ minHeight: 60 }}
                            />
                        </div>

                        {/* Status & Priority Row */}
                        <div className="flex gap-3" style={{ marginBottom: 16 }}>
                            {/* Status */}
                            <div className="flex-1 relative">
                                <label className="input-label">Status</label>
                                <button
                                    type="button"
                                    className="input flex items-center justify-between"
                                    onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className="flex items-center gap-2">
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_CONFIG[status].color }} />
                                        {STATUS_CONFIG[status].label}
                                    </div>
                                    <ChevronDown size={14} />
                                </button>
                                {showStatusDropdown && (
                                    <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', width: '100%', zIndex: 10 }}>
                                        {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map(s => (
                                            <div
                                                key={s}
                                                className="dropdown-item"
                                                onClick={() => { setStatus(s); setShowStatusDropdown(false); }}
                                            >
                                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_CONFIG[s].color }} />
                                                {STATUS_CONFIG[s].label}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Priority */}
                            <div className="flex-1 relative">
                                <label className="input-label">Priority</label>
                                <button
                                    type="button"
                                    className="input flex items-center justify-between"
                                    onClick={() => setShowPriorityDropdown(!showPriorityDropdown)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <span>{PRIORITIES.find(p => p.value === priority)?.icon} {PRIORITIES.find(p => p.value === priority)?.label}</span>
                                    <ChevronDown size={14} />
                                </button>
                                {showPriorityDropdown && (
                                    <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', width: '100%', zIndex: 10 }}>
                                        {PRIORITIES.map(p => (
                                            <div
                                                key={p.value}
                                                className="dropdown-item"
                                                onClick={() => { setPriority(p.value); setShowPriorityDropdown(false); }}
                                            >
                                                <span>{p.icon}</span> {p.label}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Dates Row */}
                        <div className="flex gap-3" style={{ marginBottom: 16 }}>
                            <div className="flex-1 input-wrapper">
                                <label className="input-label">
                                    <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />
                                    Start Date
                                </label>
                                <input
                                    type="date"
                                    className="input"
                                    value={startDate}
                                    onChange={e => setStartDate(e.target.value)}
                                />
                            </div>
                            <div className="flex-1 input-wrapper">
                                <label className="input-label">
                                    <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />
                                    Due Date
                                </label>
                                <input
                                    type="date"
                                    className="input"
                                    value={dueDate}
                                    onChange={e => setDueDate(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Time Estimate */}
                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <label className="input-label">
                                <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                                Estimated Time (minutes)
                            </label>
                            <input
                                type="number"
                                className="input"
                                placeholder="e.g. 60"
                                value={estimatedMinutes}
                                onChange={e => setEstimatedMinutes(e.target.value)}
                                min="0"
                            />
                        </div>

                        {/* Labels */}
                        {workspace && workspace.labels.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                                <label className="input-label" style={{ marginBottom: 8 }}>
                                    <Tag size={12} style={{ display: 'inline', marginRight: 4 }} />
                                    Labels
                                </label>
                                <div className="flex gap-2 flex-wrap">
                                    {workspace.labels.map(label => (
                                        <button
                                            key={label.id}
                                            type="button"
                                            className={cn('badge cursor-pointer transition-all')}
                                            style={{
                                                background: selectedLabels.includes(label.id) ? `${label.color}30` : 'var(--bg-tertiary)',
                                                color: selectedLabels.includes(label.id) ? label.color : 'var(--text-secondary)',
                                                border: `1px solid ${selectedLabels.includes(label.id) ? label.color : 'transparent'}`,
                                                padding: '4px 10px',
                                            }}
                                            onClick={() => toggleLabel(label.id)}
                                        >
                                            {label.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Urgency / Importance */}
                        <div className="flex gap-3" style={{ marginBottom: 16 }}>
                            <button
                                type="button"
                                className={cn('btn flex-1', isUrgent ? 'btn-danger' : 'btn-secondary')}
                                onClick={() => setIsUrgent(!isUrgent)}
                            >
                                <AlertTriangle size={14} />
                                Urgent
                            </button>
                            <button
                                type="button"
                                className={cn('btn flex-1', isImportant ? 'btn-primary' : 'btn-secondary')}
                                onClick={() => setIsImportant(!isImportant)}
                            >
                                <Star size={14} />
                                Important
                            </button>
                        </div>

                        {/* Recurring */}
                        <div style={{ marginBottom: 16 }}>
                            <div
                                className="flex items-center gap-2 cursor-pointer select-none"
                                onClick={() => setIsRecurring(!isRecurring)}
                                style={{ marginBottom: isRecurring ? 12 : 0 }}
                            >
                                <div className={cn('checkbox', isRecurring && 'checked')}>
                                    {isRecurring && <span style={{ color: 'white', fontSize: 10 }}>✓</span>}
                                </div>
                                <Repeat size={14} style={{ color: 'var(--text-secondary)' }} />
                                <span className="text-body">Recurring task</span>
                            </div>

                            {isRecurring && (
                                <div className="flex gap-3">
                                    <div className="flex-1 input-wrapper">
                                        <label className="input-label">Pattern</label>
                                        <select
                                            className="input"
                                            value={recurrencePattern}
                                            onChange={e => setRecurrencePattern(e.target.value as RecurrencePattern)}
                                        >
                                            {RECURRENCE_OPTIONS.map(opt => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="input-wrapper" style={{ width: 80 }}>
                                        <label className="input-label">Every</label>
                                        <input
                                            type="number"
                                            className="input"
                                            value={recurrenceInterval}
                                            onChange={e => setRecurrenceInterval(e.target.value)}
                                            min="1"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
                            {editTaskId ? 'Save Changes' : 'Create Task'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
