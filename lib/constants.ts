/**
 * @fileoverview Application constants for TaskController.
 * Defines status options, priorities, colors, keyboard shortcuts, and defaults.
 */

import { TaskPriority, TaskStatus, StatusConfig } from './types';

// ─── Status Configuration ───────────────────────────────────────────────────

/** Default status definitions */
export const DEFAULT_STATUSES: StatusConfig[] = [
    { id: 'backlog', name: 'Backlog', color: '#6B7280', order: 0, category: 'backlog' },
    { id: 'todo', name: 'To Do', color: '#8B5CF6', order: 1, category: 'active' },
    { id: 'in_progress', name: 'In Progress', color: '#3B82F6', order: 2, category: 'active' },
    { id: 'in_review', name: 'In Review', color: '#F59E0B', order: 3, category: 'active' },
    { id: 'done', name: 'Done', color: '#10B981', order: 4, category: 'done' },
    { id: 'cancelled', name: 'Cancelled', color: '#EF4444', order: 5, category: 'cancelled' },
];

/** Priority configuration */
export const PRIORITIES: { value: TaskPriority; label: string; color: string; icon: string }[] = [
    { value: 'urgent', label: 'Urgent', color: '#EF4444', icon: '🔴' },
    { value: 'high', label: 'High', color: '#F59E0B', icon: '🟠' },
    { value: 'medium', label: 'Medium', color: '#3B82F6', icon: '🔵' },
    { value: 'low', label: 'Low', color: '#6B7280', icon: '⚪' },
    { value: 'none', label: 'No Priority', color: '#374151', icon: '➖' },
];

/** Maps status to display info */
export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bgColor: string }> = {
    backlog: { label: 'Backlog', color: '#6B7280', bgColor: '#6B728015' },
    todo: { label: 'To Do', color: '#8B5CF6', bgColor: '#8B5CF615' },
    in_progress: { label: 'In Progress', color: '#3B82F6', bgColor: '#3B82F615' },
    in_review: { label: 'In Review', color: '#F59E0B', bgColor: '#F59E0B15' },
    done: { label: 'Done', color: '#10B981', bgColor: '#10B98115' },
    cancelled: { label: 'Cancelled', color: '#EF4444', bgColor: '#EF444415' },
};

// ─── Colors ─────────────────────────────────────────────────────────────────

/** Brand colors */
export const COLORS = {
    primary: '#6366F1',
    primaryLight: '#818CF8',
    primaryDark: '#4F46E5',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
} as const;

/** Workspace color palette */
export const WORKSPACE_COLORS = [
    '#6366F1', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B',
    '#10B981', '#14B8A6', '#3B82F6', '#6B7280', '#F97316',
];

/** Label color palette */
export const LABEL_COLORS = [
    '#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981',
    '#14B8A6', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6',
    '#A855F7', '#EC4899', '#F43F5E', '#6B7280',
];

// ─── Keyboard Shortcuts ─────────────────────────────────────────────────────

export const KEYBOARD_SHORTCUTS = {
    commandPalette: { key: 'k', meta: true, label: '⌘K', description: 'Open command palette' },
    newTask: { key: 'n', meta: false, label: 'N', description: 'New task' },
    search: { key: '/', meta: false, label: '/', description: 'Focus search' },
    kanbanView: { key: '1', meta: false, alt: true, label: 'Alt+1', description: 'Kanban view' },
    listView: { key: '2', meta: false, alt: true, label: 'Alt+2', description: 'List view' },
    calendarView: { key: '3', meta: false, alt: true, label: 'Alt+3', description: 'Calendar view' },
    matrixView: { key: '4', meta: false, alt: true, label: 'Alt+4', description: 'Matrix view' },
    toggleSidebar: { key: 'b', meta: true, label: '⌘B', description: 'Toggle sidebar' },
    escape: { key: 'Escape', meta: false, label: 'Esc', description: 'Close / Go back' },
} as const;

// ─── Default Values ─────────────────────────────────────────────────────────

export const DEFAULT_WORKSPACE_ICON = '📋';

export const ITEMS_PER_PAGE = 50;

/** Recurrence pattern options */
export const RECURRENCE_OPTIONS = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'biweekly', label: 'Every 2 Weeks' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
    { value: 'custom', label: 'Custom...' },
] as const;

/** Days of the week */
export const DAYS_OF_WEEK = [
    { value: 0, label: 'Sun', full: 'Sunday' },
    { value: 1, label: 'Mon', full: 'Monday' },
    { value: 2, label: 'Tue', full: 'Tuesday' },
    { value: 3, label: 'Wed', full: 'Wednesday' },
    { value: 4, label: 'Thu', full: 'Thursday' },
    { value: 5, label: 'Fri', full: 'Friday' },
    { value: 6, label: 'Sat', full: 'Saturday' },
] as const;
