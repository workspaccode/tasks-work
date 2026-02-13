/**
 * @fileoverview Core TypeScript interfaces and types for TaskController.
 * All data models used throughout the application are defined here.
 */

// ─── Enums & Literal Types ──────────────────────────────────────────────────

/** Task status options */
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';

/** Task priority levels mapped to Eisenhower matrix */
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

/** Dependency relationship types */
export type DependencyType = 'blocks' | 'waiting_on';

/** Custom field types */
export type CustomFieldType = 'text' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'url';

/** Recurrence pattern types */
export type RecurrencePattern = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'custom';

/** View modes for dashboard */
export type ViewMode = 'kanban' | 'list' | 'calendar' | 'matrix';

/** Automation trigger types */
export type AutomationTrigger = 'status_change' | 'priority_change' | 'due_date_reached' | 'task_created' | 'task_assigned';

/** Automation action types */
export type AutomationAction = 'change_status' | 'change_priority' | 'create_task' | 'add_comment' | 'move_to_workspace';

/** Sort options */
export type SortField = 'created_at' | 'updated_at' | 'due_date' | 'priority' | 'title' | 'status';
export type SortDirection = 'asc' | 'desc';

/** Group by options */
export type GroupBy = 'status' | 'priority' | 'assignee' | 'label' | 'due_date' | 'none';

// ─── Core Interfaces ────────────────────────────────────────────────────────

/** User profile for local-only mode */
export interface UserProfile {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
    initials: string;
    createdAt: string;
    preferences: UserPreferences;
}

/** User preferences */
export interface UserPreferences {
    theme: 'light' | 'dark' | 'system';
    language: string;
    defaultView: ViewMode;
    startOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
    dateFormat: string;
    timeFormat: '12h' | '24h';
    notifications: boolean;
}

/** Workspace — the top-level container for tasks */
export interface Workspace {
    id: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string;
    customFields: CustomField[];
    labels: Label[];
    statuses: StatusConfig[];
}

/** Custom status configuration per workspace */
export interface StatusConfig {
    id: string;
    name: string;
    color: string;
    order: number;
    category: 'backlog' | 'active' | 'done' | 'cancelled';
}

/** Custom field definition */
export interface CustomField {
    id: string;
    name: string;
    type: CustomFieldType;
    required: boolean;
    options?: string[]; // For dropdown type
    defaultValue?: string;
}

/** Label / Tag for categorization */
export interface Label {
    id: string;
    name: string;
    color: string;
}

/** Core Task entity */
export interface Task {
    id: string;
    workspaceId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;

    // Hierarchy
    parentId?: string;
    subtaskIds: string[];
    order: number;

    // Scheduling
    dueDate?: string;
    startDate?: string;
    completedAt?: string;

    // Recurrence
    isRecurring: boolean;
    recurrence?: RecurrenceConfig;
    recurringParentId?: string;

    // Dependencies
    dependencies: TaskDependency[];

    // Categorization
    labelIds: string[];
    customFieldValues: Record<string, string | number | boolean>;

    // Time tracking
    estimatedMinutes?: number;
    actualMinutes: number;
    timeEntries: TimeEntry[];

    // Eisenhower matrix
    isUrgent: boolean;
    isImportant: boolean;

    // Metadata
    createdAt: string;
    updatedAt: string;
    deletedAt?: string;

    // Activity
    comments: Comment[];
    activityLog: ActivityEntry[];
}

/** Task dependency link */
export interface TaskDependency {
    taskId: string;
    type: DependencyType;
}

/** Recurrence configuration */
export interface RecurrenceConfig {
    pattern: RecurrencePattern;
    interval: number; // every N days/weeks/months
    daysOfWeek?: number[]; // 0-6 for weekly
    dayOfMonth?: number; // 1-31 for monthly
    endDate?: string;
    maxOccurrences?: number;
    occurrenceCount: number;
}

/** Time tracking entry */
export interface TimeEntry {
    id: string;
    startTime: string;
    endTime?: string;
    durationMinutes: number;
    description: string;
}

/** Task comment */
export interface Comment {
    id: string;
    content: string;
    createdAt: string;
    updatedAt?: string;
    parentId?: string; // For threaded replies
}

/** Activity log entry */
export interface ActivityEntry {
    id: string;
    action: string;
    field?: string;
    oldValue?: string;
    newValue?: string;
    timestamp: string;
}

/** Task template */
export interface TaskTemplate {
    id: string;
    workspaceId: string;
    name: string;
    description: string;
    task: Partial<Task>;
    subtasks: Partial<Task>[];
    createdAt: string;
}

/** Automation rule */
export interface AutomationRule {
    id: string;
    workspaceId: string;
    name: string;
    enabled: boolean;
    trigger: {
        type: AutomationTrigger;
        conditions: Record<string, string>;
    };
    actions: {
        type: AutomationAction;
        params: Record<string, string>;
    }[];
    createdAt: string;
    executionCount: number;
    lastExecutedAt?: string;
}

/** Saved view / filter preset */
export interface SavedView {
    id: string;
    workspaceId: string;
    name: string;
    icon: string;
    viewMode: ViewMode;
    filters: TaskFilters;
    sort: { field: SortField; direction: SortDirection };
    groupBy: GroupBy;
}

/** Task filter criteria */
export interface TaskFilters {
    status?: TaskStatus[];
    priority?: TaskPriority[];
    labelIds?: string[];
    hasDueDate?: boolean;
    dueDateRange?: { start: string; end: string };
    search?: string;
    isRecurring?: boolean;
    hasSubtasks?: boolean;
}

// ─── Store Types ─────────────────────────────────────────────────────────────

/** Sort configuration */
export interface SortConfig {
    field: SortField;
    direction: SortDirection;
}
