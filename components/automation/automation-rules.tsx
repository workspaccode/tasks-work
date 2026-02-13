/**
 * @fileoverview Automation rule builder and management.
 * Allows creating IF/THEN rules for automated task actions.
 */

'use client';

import { useState, FormEvent } from 'react';
import { useAutomationStore, useWorkspaceStore } from '@/lib/store';
import { STATUS_CONFIG, PRIORITIES } from '@/lib/constants';
import { formatRelativeTime, cn } from '@/lib/utils';
import type { AutomationTrigger, AutomationAction, TaskStatus, TaskPriority } from '@/lib/types';
import {
    Zap,
    Plus,
    Trash2,
    Power,
    PowerOff,
    ChevronDown,
    Play,
    ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

const TRIGGERS: { value: AutomationTrigger; label: string }[] = [
    { value: 'status_change', label: 'Status changes' },
    { value: 'priority_change', label: 'Priority changes' },
    { value: 'task_created', label: 'Task is created' },
    { value: 'due_date_reached', label: 'Due date is reached' },
];

const ACTIONS: { value: AutomationAction; label: string }[] = [
    { value: 'change_status', label: 'Change status' },
    { value: 'change_priority', label: 'Change priority' },
    { value: 'create_task', label: 'Create follow-up task' },
    { value: 'add_comment', label: 'Add a comment' },
];

/** Automation rules management page */
export function AutomationRules() {
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const rules = useAutomationStore(s => s.rules);
    const createRule = useAutomationStore(s => s.createRule);
    const deleteRule = useAutomationStore(s => s.deleteRule);
    const toggleRule = useAutomationStore(s => s.toggleRule);

    const [showForm, setShowForm] = useState(false);
    const [ruleName, setRuleName] = useState('');
    const [trigger, setTrigger] = useState<AutomationTrigger>('status_change');
    const [conditionField, setConditionField] = useState('status');
    const [conditionValue, setConditionValue] = useState('done');
    const [actionType, setActionType] = useState<AutomationAction>('create_task');
    const [actionTitle, setActionTitle] = useState('');
    const [actionStatus, setActionStatus] = useState<TaskStatus>('todo');
    const [actionPriority, setActionPriority] = useState<TaskPriority>('medium');
    const [actionComment, setActionComment] = useState('');

    const workspaceRules = rules.filter(r => r.workspaceId === activeWorkspaceId);

    const handleCreateRule = (e: FormEvent) => {
        e.preventDefault();
        if (!ruleName.trim() || !activeWorkspaceId) return;

        const params: Record<string, string> = {};
        switch (actionType) {
            case 'change_status': params.status = actionStatus; break;
            case 'change_priority': params.priority = actionPriority; break;
            case 'create_task': params.title = actionTitle || 'Follow-up task'; break;
            case 'add_comment': params.comment = actionComment || 'Automated comment'; break;
        }

        createRule({
            workspaceId: activeWorkspaceId,
            name: ruleName.trim(),
            enabled: true,
            trigger: {
                type: trigger,
                conditions: { [conditionField]: conditionValue },
            },
            actions: [{ type: actionType, params }],
            lastExecutedAt: undefined,
        });

        setShowForm(false);
        setRuleName('');
        setActionTitle('');
        setActionComment('');
        toast.success('Automation rule created');
    };

    return (
        <div className="flex flex-col gap-6" style={{ maxWidth: 720 }}>
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="heading-lg" style={{ marginBottom: 4 }}>Automation</h2>
                    <p className="text-caption">Create rules to automate repetitive task actions</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    <Plus size={14} />
                    New Rule
                </button>
            </div>

            {/* Create Rule Form */}
            {showForm && (
                <div className="card" style={{ animation: 'slideUp 0.2s ease-out' }}>
                    <form onSubmit={handleCreateRule}>
                        <h3 className="heading-sm" style={{ marginBottom: 16 }}>New Automation Rule</h3>

                        {/* Rule name */}
                        <div className="input-wrapper" style={{ marginBottom: 16 }}>
                            <label className="input-label">Rule Name</label>
                            <input
                                className="input"
                                placeholder="e.g. Auto-create follow-up when done"
                                value={ruleName}
                                onChange={e => setRuleName(e.target.value)}
                                autoFocus
                                required
                            />
                        </div>

                        {/* Trigger */}
                        <div style={{ marginBottom: 16 }}>
                            <label className="input-label" style={{ marginBottom: 8 }}>
                                <Zap size={12} style={{ display: 'inline', marginRight: 4 }} />
                                WHEN (Trigger)
                            </label>
                            <div className="flex gap-3">
                                <select
                                    className="input flex-1"
                                    value={trigger}
                                    onChange={e => setTrigger(e.target.value as AutomationTrigger)}
                                >
                                    {TRIGGERS.map(t => (
                                        <option key={t.value} value={t.value}>{t.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Condition */}
                        <div style={{ marginBottom: 16 }}>
                            <label className="input-label" style={{ marginBottom: 8 }}>
                                IF (Condition)
                            </label>
                            <div className="flex gap-3">
                                <select
                                    className="input"
                                    value={conditionField}
                                    onChange={e => setConditionField(e.target.value)}
                                    style={{ width: 120 }}
                                >
                                    <option value="status">Status</option>
                                    <option value="priority">Priority</option>
                                </select>
                                <span className="flex items-center text-caption">=</span>
                                <select
                                    className="input flex-1"
                                    value={conditionValue}
                                    onChange={e => setConditionValue(e.target.value)}
                                >
                                    {conditionField === 'status' && (
                                        Object.entries(STATUS_CONFIG).map(([key, val]) => (
                                            <option key={key} value={key}>{val.label}</option>
                                        ))
                                    )}
                                    {conditionField === 'priority' && (
                                        PRIORITIES.map(p => (
                                            <option key={p.value} value={p.value}>{p.label}</option>
                                        ))
                                    )}
                                </select>
                            </div>
                        </div>

                        {/* Action */}
                        <div style={{ marginBottom: 16 }}>
                            <label className="input-label" style={{ marginBottom: 8 }}>
                                <ArrowRight size={12} style={{ display: 'inline', marginRight: 4 }} />
                                THEN (Action)
                            </label>
                            <select
                                className="input"
                                value={actionType}
                                onChange={e => setActionType(e.target.value as AutomationAction)}
                                style={{ marginBottom: 8 }}
                            >
                                {ACTIONS.map(a => (
                                    <option key={a.value} value={a.value}>{a.label}</option>
                                ))}
                            </select>

                            {/* Action parameters */}
                            {actionType === 'change_status' && (
                                <select
                                    className="input"
                                    value={actionStatus}
                                    onChange={e => setActionStatus(e.target.value as TaskStatus)}
                                >
                                    {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                                        <option key={key} value={key}>{val.label}</option>
                                    ))}
                                </select>
                            )}
                            {actionType === 'change_priority' && (
                                <select
                                    className="input"
                                    value={actionPriority}
                                    onChange={e => setActionPriority(e.target.value as TaskPriority)}
                                >
                                    {PRIORITIES.map(p => (
                                        <option key={p.value} value={p.value}>{p.label}</option>
                                    ))}
                                </select>
                            )}
                            {actionType === 'create_task' && (
                                <input
                                    className="input"
                                    placeholder="Task title to create..."
                                    value={actionTitle}
                                    onChange={e => setActionTitle(e.target.value)}
                                />
                            )}
                            {actionType === 'add_comment' && (
                                <input
                                    className="input"
                                    placeholder="Comment text..."
                                    value={actionComment}
                                    onChange={e => setActionComment(e.target.value)}
                                />
                            )}
                        </div>

                        <div className="flex gap-2 justify-end">
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary">
                                <Zap size={14} />
                                Create Rule
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Existing Rules */}
            <div className="flex flex-col gap-3">
                {workspaceRules.map(rule => (
                    <div key={rule.id} className="card flex items-center gap-4">
                        <button
                            className={cn('btn btn-icon btn-sm', rule.enabled ? 'btn-primary' : 'btn-ghost')}
                            onClick={() => toggleRule(rule.id)}
                            title={rule.enabled ? 'Disable rule' : 'Enable rule'}
                        >
                            {rule.enabled ? <Power size={14} /> : <PowerOff size={14} />}
                        </button>

                        <div className="flex-1">
                            <p className={cn('text-body font-semibold', !rule.enabled && 'opacity-50')}>
                                {rule.name}
                            </p>
                            <p className="text-caption">
                                When {TRIGGERS.find(t => t.value === rule.trigger.type)?.label} →{' '}
                                {ACTIONS.find(a => a.value === rule.actions[0]?.type)?.label}
                                {rule.executionCount > 0 && (
                                    <> · Executed {rule.executionCount} time{rule.executionCount !== 1 ? 's' : ''}</>
                                )}
                                {rule.lastExecutedAt && (
                                    <> · Last: {formatRelativeTime(rule.lastExecutedAt)}</>
                                )}
                            </p>
                        </div>

                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => { deleteRule(rule.id); toast.success('Rule deleted'); }}
                            style={{ color: 'rgb(var(--color-danger))' }}
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}

                {workspaceRules.length === 0 && !showForm && (
                    <div className="empty-state">
                        <Zap size={48} className="empty-state-icon" />
                        <p className="empty-state-title">No automation rules yet</p>
                        <p className="empty-state-subtitle">
                            Create rules like &quot;When status changes to Done, create a follow-up task&quot;
                        </p>
                        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                            <Plus size={14} />
                            Create Your First Rule
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
