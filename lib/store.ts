/**
 * @fileoverview Zustand stores with localStorage persistence for TaskController.
 * Manages workspaces, tasks, user profile, automation rules, and UI state.
 */

'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
    Workspace,
    Task,
    UserProfile,
    AutomationRule,
    TaskTemplate,
    SavedView,
    TaskStatus,
    TaskPriority,
    TaskFilters,
    SortConfig,
    ViewMode,
    GroupBy,
    Comment,
    ActivityEntry,
    TimeEntry,
    Label,
    CustomField,
    UserPreferences,
    TaskDependency,
} from './types';
import { generateId, now, wouldCreateCycle } from './utils';
import { DEFAULT_STATUSES, DEFAULT_WORKSPACE_ICON, WORKSPACE_COLORS } from './constants';

// ─── User Store ─────────────────────────────────────────────────────────────

interface UserState {
    profile: UserProfile | null;
    isOnboarded: boolean;

    createProfile: (name: string, email: string) => void;
    updateProfile: (updates: Partial<UserProfile>) => void;
    updatePreferences: (prefs: Partial<UserPreferences>) => void;
}

export const useUserStore = create<UserState>()(
    persist(
        (set) => ({
            profile: null,
            isOnboarded: false,

            createProfile: (name, email) => {
                const initials = name
                    .split(' ')
                    .map(w => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                set({
                    profile: {
                        id: generateId(),
                        name,
                        email,
                        initials,
                        createdAt: now(),
                        preferences: {
                            theme: 'dark',
                            language: 'en',
                            defaultView: 'kanban',
                            startOfWeek: 1,
                            dateFormat: 'MMM d, yyyy',
                            timeFormat: '24h',
                            notifications: true,
                        },
                    },
                    isOnboarded: true,
                });
            },

            updateProfile: (updates) =>
                set((state) => ({
                    profile: state.profile ? { ...state.profile, ...updates } : null,
                })),

            updatePreferences: (prefs) =>
                set((state) => ({
                    profile: state.profile
                        ? { ...state.profile, preferences: { ...state.profile.preferences, ...prefs } }
                        : null,
                })),
        }),
        { name: 'tc-user', storage: createJSONStorage(() => localStorage) }
    )
);

// ─── Workspace Store ────────────────────────────────────────────────────────

interface WorkspaceState {
    workspaces: Workspace[];
    activeWorkspaceId: string | null;

    // Getters
    getActiveWorkspace: () => Workspace | undefined;

    // Actions
    createWorkspace: (name: string, description?: string) => string;
    updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
    deleteWorkspace: (id: string) => void;
    setActiveWorkspace: (id: string) => void;
    addLabel: (workspaceId: string, label: Omit<Label, 'id'>) => void;
    removeLabel: (workspaceId: string, labelId: string) => void;
    addCustomField: (workspaceId: string, field: Omit<CustomField, 'id'>) => void;
    removeCustomField: (workspaceId: string, fieldId: string) => void;
    exportData: () => string;
    importData: (json: string) => boolean;
}

export const useWorkspaceStore = create<WorkspaceState>()(
    persist(
        (set, get) => ({
            workspaces: [],
            activeWorkspaceId: null,

            getActiveWorkspace: () => {
                const state = get();
                return state.workspaces.find(w => w.id === state.activeWorkspaceId);
            },

            createWorkspace: (name, description = '') => {
                const id = generateId();
                const colorIndex = get().workspaces.length % WORKSPACE_COLORS.length;
                const workspace: Workspace = {
                    id,
                    name,
                    description,
                    icon: DEFAULT_WORKSPACE_ICON,
                    color: WORKSPACE_COLORS[colorIndex],
                    createdAt: now(),
                    updatedAt: now(),
                    customFields: [],
                    labels: [
                        { id: generateId(), name: 'Bug', color: '#EF4444' },
                        { id: generateId(), name: 'Feature', color: '#3B82F6' },
                        { id: generateId(), name: 'Improvement', color: '#10B981' },
                        { id: generateId(), name: 'Documentation', color: '#8B5CF6' },
                    ],
                    statuses: [...DEFAULT_STATUSES],
                };

                set((state) => ({
                    workspaces: [...state.workspaces, workspace],
                    activeWorkspaceId: state.activeWorkspaceId || id,
                }));

                return id;
            },

            updateWorkspace: (id, updates) =>
                set((state) => ({
                    workspaces: state.workspaces.map(w =>
                        w.id === id ? { ...w, ...updates, updatedAt: now() } : w
                    ),
                })),

            deleteWorkspace: (id) =>
                set((state) => {
                    const remaining = state.workspaces.filter(w => w.id !== id);
                    return {
                        workspaces: remaining,
                        activeWorkspaceId:
                            state.activeWorkspaceId === id
                                ? remaining[0]?.id || null
                                : state.activeWorkspaceId,
                    };
                }),

            setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),

            addLabel: (workspaceId, label) =>
                set((state) => ({
                    workspaces: state.workspaces.map(w =>
                        w.id === workspaceId
                            ? { ...w, labels: [...w.labels, { ...label, id: generateId() }] }
                            : w
                    ),
                })),

            removeLabel: (workspaceId, labelId) =>
                set((state) => ({
                    workspaces: state.workspaces.map(w =>
                        w.id === workspaceId
                            ? { ...w, labels: w.labels.filter(l => l.id !== labelId) }
                            : w
                    ),
                })),

            addCustomField: (workspaceId, field) =>
                set((state) => ({
                    workspaces: state.workspaces.map(w =>
                        w.id === workspaceId
                            ? { ...w, customFields: [...w.customFields, { ...field, id: generateId() }] }
                            : w
                    ),
                })),

            removeCustomField: (workspaceId, fieldId) =>
                set((state) => ({
                    workspaces: state.workspaces.map(w =>
                        w.id === workspaceId
                            ? { ...w, customFields: w.customFields.filter(f => f.id !== fieldId) }
                            : w
                    ),
                })),

            exportData: () => {
                const workspaces = get().workspaces;
                const tasks = useTaskStore.getState().tasks;
                const templates = useTaskStore.getState().templates;
                const rules = useAutomationStore.getState().rules;
                return JSON.stringify({ workspaces, tasks, templates, rules, exportedAt: now() }, null, 2);
            },

            importData: (json) => {
                try {
                    const data = JSON.parse(json);
                    if (data.workspaces) {
                        set((state) => ({
                            workspaces: [...state.workspaces, ...data.workspaces],
                        }));
                    }
                    if (data.tasks) {
                        useTaskStore.setState((state) => ({
                            tasks: [...state.tasks, ...data.tasks],
                        }));
                    }
                    if (data.templates) {
                        useTaskStore.setState((state) => ({
                            templates: [...state.templates, ...data.templates],
                        }));
                    }
                    if (data.rules) {
                        useAutomationStore.setState((state) => ({
                            rules: [...state.rules, ...data.rules],
                        }));
                    }
                    return true;
                } catch {
                    return false;
                }
            },
        }),
        { name: 'tc-workspaces', storage: createJSONStorage(() => localStorage) }
    )
);

// ─── Task Store ─────────────────────────────────────────────────────────────

interface TaskState {
    tasks: Task[];
    templates: TaskTemplate[];
    savedViews: SavedView[];

    // Task CRUD
    createTask: (task: Partial<Task> & { workspaceId: string; title: string }) => string;
    updateTask: (id: string, updates: Partial<Task>) => void;
    deleteTask: (id: string) => void;
    restoreTask: (id: string) => void;
    permanentlyDeleteTask: (id: string) => void;
    duplicateTask: (id: string) => string;

    // Bulk operations
    bulkUpdateStatus: (ids: string[], status: TaskStatus) => void;
    bulkDelete: (ids: string[]) => void;

    // Sub-tasks
    addSubtask: (parentId: string, title: string) => string;
    reorderSubtasks: (parentId: string, subtaskIds: string[]) => void;

    // Dependencies
    addDependency: (taskId: string, dep: TaskDependency) => boolean;
    removeDependency: (taskId: string, depTaskId: string) => void;

    // Status changes
    changeStatus: (taskId: string, status: TaskStatus) => void;

    // Comments
    addComment: (taskId: string, content: string, parentId?: string) => void;
    deleteComment: (taskId: string, commentId: string) => void;

    // Time tracking
    addTimeEntry: (taskId: string, entry: Omit<TimeEntry, 'id'>) => void;
    removeTimeEntry: (taskId: string, entryId: string) => void;

    // Templates
    createTemplate: (template: Omit<TaskTemplate, 'id' | 'createdAt'>) => void;
    deleteTemplate: (id: string) => void;
    createFromTemplate: (templateId: string, workspaceId: string) => string | null;

    // Saved views
    saveView: (view: Omit<SavedView, 'id'>) => void;
    deleteSavedView: (id: string) => void;

    // Queries
    getTasksByWorkspace: (workspaceId: string) => Task[];
    getSubtasks: (parentId: string) => Task[];
    getTaskById: (id: string) => Task | undefined;
}

export const useTaskStore = create<TaskState>()(
    persist(
        (set, get) => ({
            tasks: [],
            templates: [],
            savedViews: [],

            // ── Task CRUD ──────────────────────────────────────────────────

            createTask: (partial) => {
                const id = generateId();
                const timestamp = now();
                const task: Task = {
                    id,
                    workspaceId: partial.workspaceId,
                    title: partial.title,
                    description: partial.description || '',
                    status: partial.status || 'todo',
                    priority: partial.priority || 'none',
                    parentId: partial.parentId,
                    subtaskIds: [],
                    order: get().tasks.filter(t => t.workspaceId === partial.workspaceId && t.status === (partial.status || 'todo')).length,
                    dueDate: partial.dueDate,
                    startDate: partial.startDate,
                    isRecurring: partial.isRecurring || false,
                    recurrence: partial.recurrence,
                    dependencies: partial.dependencies || [],
                    labelIds: partial.labelIds || [],
                    customFieldValues: partial.customFieldValues || {},
                    estimatedMinutes: partial.estimatedMinutes,
                    actualMinutes: 0,
                    timeEntries: [],
                    isUrgent: partial.isUrgent || false,
                    isImportant: partial.isImportant || false,
                    createdAt: timestamp,
                    updatedAt: timestamp,
                    comments: [],
                    activityLog: [{
                        id: generateId(),
                        action: 'created',
                        timestamp,
                    }],
                };

                set((state) => {
                    const updatedTasks = [...state.tasks, task];
                    // If this is a subtask, update parent's subtaskIds
                    if (partial.parentId) {
                        return {
                            tasks: updatedTasks.map(t =>
                                t.id === partial.parentId
                                    ? { ...t, subtaskIds: [...t.subtaskIds, id], updatedAt: timestamp }
                                    : t
                            ),
                        };
                    }
                    return { tasks: updatedTasks };
                });

                // Run automation rules
                setTimeout(() => {
                    useAutomationStore.getState().executeRules('task_created', task);
                }, 0);

                return id;
            },

            updateTask: (id, updates) =>
                set((state) => ({
                    tasks: state.tasks.map(t => {
                        if (t.id !== id) return t;
                        const changes: ActivityEntry[] = [];
                        const timestamp = now();

                        // Track changes in activity log
                        for (const [key, val] of Object.entries(updates)) {
                            if (key !== 'activityLog' && key !== 'updatedAt' && t[key as keyof Task] !== val) {
                                changes.push({
                                    id: generateId(),
                                    action: 'updated',
                                    field: key,
                                    oldValue: String(t[key as keyof Task] ?? ''),
                                    newValue: String(val ?? ''),
                                    timestamp,
                                });
                            }
                        }

                        return {
                            ...t,
                            ...updates,
                            updatedAt: timestamp,
                            activityLog: [...t.activityLog, ...changes],
                        };
                    }),
                })),

            deleteTask: (id) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === id ? { ...t, deletedAt: now() } : t
                    ),
                })),

            restoreTask: (id) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === id ? { ...t, deletedAt: undefined } : t
                    ),
                })),

            permanentlyDeleteTask: (id) =>
                set((state) => ({
                    tasks: state.tasks.filter(t => t.id !== id),
                })),

            duplicateTask: (id) => {
                const original = get().tasks.find(t => t.id === id);
                if (!original) return id;

                const newId = get().createTask({
                    ...original,
                    title: `${original.title} (Copy)`,
                    status: 'todo',
                    comments: [],
                    activityLog: [],
                    timeEntries: [],
                    actualMinutes: 0,
                    completedAt: undefined,
                });
                return newId;
            },

            // ── Bulk Operations ────────────────────────────────────────────

            bulkUpdateStatus: (ids, status) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        ids.includes(t.id) ? { ...t, status, updatedAt: now() } : t
                    ),
                })),

            bulkDelete: (ids) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        ids.includes(t.id) ? { ...t, deletedAt: now() } : t
                    ),
                })),

            // ── Sub-tasks ──────────────────────────────────────────────────

            addSubtask: (parentId, title) => {
                const parent = get().tasks.find(t => t.id === parentId);
                if (!parent) return '';

                return get().createTask({
                    workspaceId: parent.workspaceId,
                    title,
                    parentId,
                    status: 'todo',
                    priority: 'none',
                });
            },

            reorderSubtasks: (parentId, subtaskIds) =>
                set((state) => ({
                    tasks: state.tasks.map(t => {
                        if (t.id === parentId) {
                            return { ...t, subtaskIds, updatedAt: now() };
                        }
                        const idx = subtaskIds.indexOf(t.id);
                        if (idx !== -1) {
                            return { ...t, order: idx };
                        }
                        return t;
                    }),
                })),

            // ── Dependencies ───────────────────────────────────────────────

            addDependency: (taskId, dep) => {
                const allTasks = get().tasks.filter(t => !t.deletedAt);
                if (wouldCreateCycle(allTasks, taskId, dep.taskId)) {
                    return false; // Circular dependency detected
                }

                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === taskId
                            ? {
                                ...t,
                                dependencies: [...t.dependencies, dep],
                                updatedAt: now(),
                                activityLog: [...t.activityLog, {
                                    id: generateId(),
                                    action: 'dependency_added',
                                    newValue: dep.taskId,
                                    timestamp: now(),
                                }],
                            }
                            : t
                    ),
                }));
                return true;
            },

            removeDependency: (taskId, depTaskId) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === taskId
                            ? {
                                ...t,
                                dependencies: t.dependencies.filter(d => d.taskId !== depTaskId),
                                updatedAt: now(),
                            }
                            : t
                    ),
                })),

            // ── Status Changes ─────────────────────────────────────────────

            changeStatus: (taskId, status) => {
                const task = get().tasks.find(t => t.id === taskId);
                if (!task) return;

                const updates: Partial<Task> = { status };
                if (status === 'done' && !task.completedAt) {
                    updates.completedAt = now();
                } else if (status !== 'done') {
                    updates.completedAt = undefined;
                }

                get().updateTask(taskId, updates);

                // Run automation rules
                setTimeout(() => {
                    const updatedTask = get().tasks.find(t => t.id === taskId);
                    if (updatedTask) {
                        useAutomationStore.getState().executeRules('status_change', updatedTask);
                    }
                }, 0);
            },

            // ── Comments ───────────────────────────────────────────────────

            addComment: (taskId, content, parentId) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === taskId
                            ? {
                                ...t,
                                comments: [
                                    ...t.comments,
                                    {
                                        id: generateId(),
                                        content,
                                        createdAt: now(),
                                        parentId,
                                    },
                                ],
                                updatedAt: now(),
                            }
                            : t
                    ),
                })),

            deleteComment: (taskId, commentId) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === taskId
                            ? { ...t, comments: t.comments.filter(c => c.id !== commentId) }
                            : t
                    ),
                })),

            // ── Time Tracking ──────────────────────────────────────────────

            addTimeEntry: (taskId, entry) =>
                set((state) => ({
                    tasks: state.tasks.map(t =>
                        t.id === taskId
                            ? {
                                ...t,
                                timeEntries: [...t.timeEntries, { ...entry, id: generateId() }],
                                actualMinutes: t.actualMinutes + entry.durationMinutes,
                                updatedAt: now(),
                            }
                            : t
                    ),
                })),

            removeTimeEntry: (taskId, entryId) =>
                set((state) => ({
                    tasks: state.tasks.map(t => {
                        if (t.id !== taskId) return t;
                        const entry = t.timeEntries.find(e => e.id === entryId);
                        return {
                            ...t,
                            timeEntries: t.timeEntries.filter(e => e.id !== entryId),
                            actualMinutes: Math.max(0, t.actualMinutes - (entry?.durationMinutes || 0)),
                            updatedAt: now(),
                        };
                    }),
                })),

            // ── Templates ──────────────────────────────────────────────────

            createTemplate: (template) =>
                set((state) => ({
                    templates: [
                        ...state.templates,
                        { ...template, id: generateId(), createdAt: now() },
                    ],
                })),

            deleteTemplate: (id) =>
                set((state) => ({
                    templates: state.templates.filter(t => t.id !== id),
                })),

            createFromTemplate: (templateId, workspaceId) => {
                const template = get().templates.find(t => t.id === templateId);
                if (!template) return null;

                const mainTaskId = get().createTask({
                    ...template.task,
                    workspaceId,
                    title: template.task.title || template.name,
                    status: 'todo',
                });

                // Create subtasks from template
                for (const subtask of template.subtasks) {
                    get().createTask({
                        ...subtask,
                        workspaceId,
                        parentId: mainTaskId,
                        title: subtask.title || 'Subtask',
                        status: 'todo',
                    });
                }

                return mainTaskId;
            },

            // ── Saved Views ────────────────────────────────────────────────

            saveView: (view) =>
                set((state) => ({
                    savedViews: [...state.savedViews, { ...view, id: generateId() }],
                })),

            deleteSavedView: (id) =>
                set((state) => ({
                    savedViews: state.savedViews.filter(v => v.id !== id),
                })),

            // ── Queries ────────────────────────────────────────────────────

            getTasksByWorkspace: (workspaceId) =>
                get().tasks.filter(t => t.workspaceId === workspaceId && !t.deletedAt),

            getSubtasks: (parentId) =>
                get().tasks.filter(t => t.parentId === parentId && !t.deletedAt),

            getTaskById: (id) => get().tasks.find(t => t.id === id),
        }),
        { name: 'tc-tasks', storage: createJSONStorage(() => localStorage) }
    )
);

// ─── Automation Store ───────────────────────────────────────────────────────

interface AutomationState {
    rules: AutomationRule[];

    createRule: (rule: Omit<AutomationRule, 'id' | 'createdAt' | 'executionCount'>) => void;
    updateRule: (id: string, updates: Partial<AutomationRule>) => void;
    deleteRule: (id: string) => void;
    toggleRule: (id: string) => void;
    executeRules: (triggerType: string, task: Task) => void;
}

export const useAutomationStore = create<AutomationState>()(
    persist(
        (set, get) => ({
            rules: [],

            createRule: (rule) =>
                set((state) => ({
                    rules: [
                        ...state.rules,
                        { ...rule, id: generateId(), createdAt: now(), executionCount: 0 },
                    ],
                })),

            updateRule: (id, updates) =>
                set((state) => ({
                    rules: state.rules.map(r => (r.id === id ? { ...r, ...updates } : r)),
                })),

            deleteRule: (id) =>
                set((state) => ({ rules: state.rules.filter(r => r.id !== id) })),

            toggleRule: (id) =>
                set((state) => ({
                    rules: state.rules.map(r =>
                        r.id === id ? { ...r, enabled: !r.enabled } : r
                    ),
                })),

            executeRules: (triggerType, task) => {
                const rules = get().rules.filter(
                    r => r.enabled && r.trigger.type === triggerType && r.workspaceId === task.workspaceId
                );

                for (const rule of rules) {
                    // Check conditions
                    let match = true;
                    for (const [field, value] of Object.entries(rule.trigger.conditions)) {
                        if (task[field as keyof Task] !== value) {
                            match = false;
                            break;
                        }
                    }

                    if (!match) continue;

                    // Execute actions
                    for (const action of rule.actions) {
                        switch (action.type) {
                            case 'change_status':
                                if (action.params.status) {
                                    useTaskStore.getState().updateTask(task.id, {
                                        status: action.params.status as TaskStatus,
                                    });
                                }
                                break;
                            case 'change_priority':
                                if (action.params.priority) {
                                    useTaskStore.getState().updateTask(task.id, {
                                        priority: action.params.priority as TaskPriority,
                                    });
                                }
                                break;
                            case 'add_comment':
                                if (action.params.comment) {
                                    useTaskStore.getState().addComment(task.id, action.params.comment);
                                }
                                break;
                            case 'create_task':
                                if (action.params.title) {
                                    useTaskStore.getState().createTask({
                                        workspaceId: task.workspaceId,
                                        title: action.params.title,
                                        description: action.params.description || '',
                                        status: (action.params.status as TaskStatus) || 'todo',
                                        priority: (action.params.priority as TaskPriority) || 'medium',
                                    });
                                }
                                break;
                        }
                    }

                    // Update execution count
                    set((state) => ({
                        rules: state.rules.map(r =>
                            r.id === rule.id
                                ? { ...r, executionCount: r.executionCount + 1, lastExecutedAt: now() }
                                : r
                        ),
                    }));
                }
            },
        }),
        { name: 'tc-automation', storage: createJSONStorage(() => localStorage) }
    )
);

// ─── UI Store (Non-persisted ephemeral state + persisted preferences) ────────

interface UIState {
    sidebarOpen: boolean;
    sidebarCollapsed: boolean;
    activeView: ViewMode;
    commandPaletteOpen: boolean;
    taskDetailId: string | null;
    filters: TaskFilters;
    sort: SortConfig;
    groupBy: GroupBy;
    selectedTaskIds: string[];
    isCreatingTask: boolean;

    toggleSidebar: () => void;
    toggleSidebarCollapsed: () => void;
    setActiveView: (view: ViewMode) => void;
    setCommandPaletteOpen: (open: boolean) => void;
    openTaskDetail: (id: string) => void;
    closeTaskDetail: () => void;
    setFilters: (filters: TaskFilters) => void;
    clearFilters: () => void;
    setSort: (sort: SortConfig) => void;
    setGroupBy: (groupBy: GroupBy) => void;
    toggleTaskSelection: (id: string) => void;
    selectAllTasks: (ids: string[]) => void;
    clearSelection: () => void;
    setIsCreatingTask: (v: boolean) => void;
}

export const useUIStore = create<UIState>()(
    persist(
        (set) => ({
            sidebarOpen: true,
            sidebarCollapsed: false,
            activeView: 'kanban',
            commandPaletteOpen: false,
            taskDetailId: null,
            filters: {},
            sort: { field: 'created_at', direction: 'desc' },
            groupBy: 'status',
            selectedTaskIds: [],
            isCreatingTask: false,

            toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
            toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
            setActiveView: (view) => set({ activeView: view }),
            setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
            openTaskDetail: (id) => set({ taskDetailId: id }),
            closeTaskDetail: () => set({ taskDetailId: null }),
            setFilters: (filters) => set({ filters }),
            clearFilters: () => set({ filters: {} }),
            setSort: (sort) => set({ sort }),
            setGroupBy: (groupBy) => set({ groupBy }),
            toggleTaskSelection: (id) =>
                set((s) => ({
                    selectedTaskIds: s.selectedTaskIds.includes(id)
                        ? s.selectedTaskIds.filter(i => i !== id)
                        : [...s.selectedTaskIds, id],
                })),
            selectAllTasks: (ids) => set({ selectedTaskIds: ids }),
            clearSelection: () => set({ selectedTaskIds: [] }),
            setIsCreatingTask: (v) => set({ isCreatingTask: v }),
        }),
        {
            name: 'tc-ui',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                sidebarOpen: state.sidebarOpen,
                sidebarCollapsed: state.sidebarCollapsed,
                activeView: state.activeView,
                sort: state.sort,
                groupBy: state.groupBy,
            }),
        }
    )
);
