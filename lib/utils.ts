/**
 * @fileoverview Utility functions for TaskController.
 * Includes class merging, date formatting, ID generation, dependency graph
 * validation, cron-based recurrence calculation, and priority scoring.
 */

import { v4 as uuidv4 } from 'uuid';
import {
    format,
    formatDistanceToNow,
    addDays,
    addWeeks,
    addMonths,
    addYears,
    isAfter,
    isBefore,
    isSameDay,
    startOfDay,
    endOfDay,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    getDay,
    setDate,
    parseISO,
} from 'date-fns';
import type { Task, RecurrenceConfig, TaskDependency, TaskPriority } from './types';

// ─── Class Name Utility ─────────────────────────────────────────────────────

/**
 * Merges CSS class names, filtering out falsy values.
 * @param classes - Class name strings or conditionals
 * @returns Merged class string
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
    return classes.filter(Boolean).join(' ');
}

// ─── ID Generation ──────────────────────────────────────────────────────────

/** Generates a new UUID v4 */
export function generateId(): string {
    return uuidv4();
}

// ─── Date Utilities ─────────────────────────────────────────────────────────

/** Formats a date string to a human-readable format */
export function formatDate(dateStr: string, fmt: string = 'MMM d, yyyy'): string {
    try {
        return format(parseISO(dateStr), fmt);
    } catch {
        return dateStr;
    }
}

/** Returns relative time string (e.g., "2 hours ago") */
export function formatRelativeTime(dateStr: string): string {
    try {
        return formatDistanceToNow(parseISO(dateStr), { addSuffix: true });
    } catch {
        return dateStr;
    }
}

/** Gets the current timestamp as ISO string */
export function now(): string {
    return new Date().toISOString();
}

/** Checks if a date is overdue (before today) */
export function isOverdue(dateStr?: string): boolean {
    if (!dateStr) return false;
    return isBefore(parseISO(dateStr), startOfDay(new Date()));
}

/** Checks if a date is today */
export function isToday(dateStr?: string): boolean {
    if (!dateStr) return false;
    return isSameDay(parseISO(dateStr), new Date());
}

/** Gets days until a date, negative if overdue */
export function daysUntil(dateStr?: string): number | null {
    if (!dateStr) return null;
    const target = startOfDay(parseISO(dateStr));
    const today = startOfDay(new Date());
    const diff = target.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/** Gets all days in a month for calendar view */
export function getCalendarDays(year: number, month: number): Date[] {
    const monthStart = startOfMonth(new Date(year, month));
    const monthEnd = endOfMonth(monthStart);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
}

// ─── Dependency Graph Utilities ─────────────────────────────────────────────

/**
 * Detects circular dependencies using DFS with three-color marking.
 * @param tasks - All tasks in the workspace
 * @param sourceId - The task that wants to add a dependency
 * @param targetId - The task being depended on
 * @returns true if adding this dependency would create a cycle
 */
export function wouldCreateCycle(
    tasks: Task[],
    sourceId: string,
    targetId: string
): boolean {
    // Build adjacency list: task -> tasks it depends on
    const adj = new Map<string, string[]>();
    for (const task of tasks) {
        const deps = task.dependencies.map(d => d.taskId);
        adj.set(task.id, deps);
    }

    // Temporarily add the new edge
    const sourceDeps = adj.get(sourceId) || [];
    adj.set(sourceId, [...sourceDeps, targetId]);

    // DFS with coloring to detect back edges (cycles)
    const WHITE = 0, GRAY = 1, BLACK = 2;
    const color = new Map<string, number>();
    for (const task of tasks) {
        color.set(task.id, WHITE);
    }

    function dfs(nodeId: string): boolean {
        color.set(nodeId, GRAY);
        const neighbors = adj.get(nodeId) || [];
        for (const neighbor of neighbors) {
            const c = color.get(neighbor);
            if (c === GRAY) return true; // Back edge = cycle
            if (c === WHITE && dfs(neighbor)) return true;
        }
        color.set(nodeId, BLACK);
        return false;
    }

    // Start DFS from sourceId
    return dfs(sourceId);
}

/**
 * Gets all tasks that are blocked by a given task (transitive).
 * @param tasks - All tasks
 * @param taskId - The blocking task
 * @returns Array of task IDs that are waiting on this task
 */
export function getBlockedTasks(tasks: Task[], taskId: string): string[] {
    const blocked: string[] = [];
    for (const task of tasks) {
        const isBlocked = task.dependencies.some(
            d => d.taskId === taskId && d.type === 'waiting_on'
        );
        if (isBlocked) {
            blocked.push(task.id);
            blocked.push(...getBlockedTasks(tasks, task.id));
        }
    }
    return [...new Set(blocked)];
}

// ─── Recurring Task Generation ──────────────────────────────────────────────

/**
 * Calculates the next occurrence dates for a recurring task.
 * @param config - The recurrence configuration
 * @param fromDate - The starting anchor date
 * @param count - Number of future occurrences to generate
 * @returns Array of ISO date strings for future occurrences
 */
export function getNextOccurrences(
    config: RecurrenceConfig,
    fromDate: string,
    count: number = 5
): string[] {
    const dates: string[] = [];
    let current = parseISO(fromDate);
    const maxDate = config.endDate ? parseISO(config.endDate) : addYears(new Date(), 2);
    const maxOccurrences = config.maxOccurrences || Infinity;

    let generated = 0;
    let iterations = 0;
    const MAX_ITERATIONS = 365 * 3; // Safety limit

    while (generated < count && generated < maxOccurrences && iterations < MAX_ITERATIONS) {
        iterations++;

        switch (config.pattern) {
            case 'daily':
                current = addDays(current, config.interval);
                break;
            case 'weekly':
                if (config.daysOfWeek && config.daysOfWeek.length > 0) {
                    // Find next matching day of week
                    let found = false;
                    for (let i = 1; i <= 7 && !found; i++) {
                        const next = addDays(current, i);
                        if (config.daysOfWeek.includes(getDay(next))) {
                            current = next;
                            found = true;
                        }
                    }
                    if (!found) current = addDays(current, 1);
                } else {
                    current = addWeeks(current, config.interval);
                }
                break;
            case 'biweekly':
                current = addWeeks(current, 2);
                break;
            case 'monthly':
                if (config.dayOfMonth) {
                    current = setDate(addMonths(current, config.interval), config.dayOfMonth);
                } else {
                    current = addMonths(current, config.interval);
                }
                break;
            case 'yearly':
                current = addYears(current, config.interval);
                break;
            case 'custom':
                current = addDays(current, config.interval);
                break;
        }

        if (isAfter(current, maxDate)) break;

        dates.push(current.toISOString());
        generated++;
    }

    return dates;
}

// ─── Priority Scoring ───────────────────────────────────────────────────────

/** Priority weights for scoring */
const PRIORITY_WEIGHTS: Record<TaskPriority, number> = {
    urgent: 100,
    high: 75,
    medium: 50,
    low: 25,
    none: 0,
};

/**
 * Calculates a smart priority score for a task.
 * Higher score = higher priority.
 * Factors: manual priority, due date urgency, blocking other tasks, Eisenhower flags.
 * @returns Score from 0-200
 */
export function calculatePriorityScore(task: Task, allTasks: Task[]): number {
    let score = 0;

    // Base priority weight
    score += PRIORITY_WEIGHTS[task.priority];

    // Due date urgency (tasks due sooner score higher)
    if (task.dueDate) {
        const days = daysUntil(task.dueDate);
        if (days !== null) {
            if (days < 0) score += 50; // Overdue
            else if (days === 0) score += 40; // Due today
            else if (days <= 2) score += 30;
            else if (days <= 7) score += 15;
        }
    }

    // Blocking penalty: tasks that block others should be done first
    const blocked = getBlockedTasks(allTasks, task.id);
    score += blocked.length * 10;

    // Eisenhower matrix boost
    if (task.isUrgent && task.isImportant) score += 20;
    else if (task.isUrgent) score += 10;
    else if (task.isImportant) score += 5;

    return Math.min(score, 200);
}

// ─── Sub-task Progress ──────────────────────────────────────────────────────

/**
 * Calculates completion progress for a task based on its sub-tasks.
 * @returns An object with total, completed, and percentage
 */
export function calculateSubtaskProgress(
    taskId: string,
    allTasks: Task[]
): { total: number; completed: number; percentage: number } {
    const subtasks = allTasks.filter(t => t.parentId === taskId && !t.deletedAt);
    if (subtasks.length === 0) return { total: 0, completed: 0, percentage: 0 };

    const completed = subtasks.filter(t => t.status === 'done').length;
    return {
        total: subtasks.length,
        completed,
        percentage: Math.round((completed / subtasks.length) * 100),
    };
}

// ─── Text Utilities ─────────────────────────────────────────────────────────

/** Extracts initials from a name (max 2 chars) */
export function getInitials(name: string): string {
    return name
        .split(' ')
        .map(word => word[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase();
}

/** Truncates text with ellipsis */
export function truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 1) + '…';
}

/** Slugifies a string for URLs */
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
}

// ─── LocalStorage Helpers ───────────────────────────────────────────────────

/** Safely reads from localStorage with JSON parsing */
export function readFromStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : fallback;
    } catch {
        return fallback;
    }
}

/** Safely writes to localStorage with JSON serialization */
export function writeToStorage<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error('Failed to write to localStorage:', e);
    }
}

// Re-export date-fns utilities used by components
export {
    format,
    parseISO,
    isSameDay,
    startOfDay,
    endOfDay,
    startOfMonth,
    endOfMonth,
    addDays,
    addMonths,
    isAfter,
    isBefore,
    getDay,
};
