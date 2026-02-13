/**
 * @fileoverview Calendar view showing tasks plotted on a month grid.
 * Tasks with due dates appear on their respective day cells.
 */

'use client';

import { useState, useMemo } from 'react';
import { useTaskStore, useWorkspaceStore, useUIStore } from '@/lib/store';
import { getCalendarDays, isSameDay, cn, formatDate } from '@/lib/utils';
import { format, addMonths, subMonths, startOfMonth, getMonth, getYear, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { STATUS_CONFIG } from '@/lib/constants';

/** Calendar month view displaying tasks by due date */
export function TaskCalendar() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const tasks = useTaskStore(s => s.tasks);
    const openTaskDetail = useUIStore(s => s.openTaskDetail);

    const year = getYear(currentDate);
    const month = getMonth(currentDate);
    const calendarDays = useMemo(() => getCalendarDays(year, month), [year, month]);
    const today = new Date();

    // Tasks with due dates for this workspace
    const tasksWithDates = useMemo(() => {
        return tasks.filter(t =>
            t.workspaceId === activeWorkspaceId &&
            !t.deletedAt &&
            !t.parentId &&
            t.dueDate
        );
    }, [tasks, activeWorkspaceId]);

    // Map tasks to days
    const tasksByDay = useMemo(() => {
        const map = new Map<string, typeof tasksWithDates>();
        tasksWithDates.forEach(task => {
            if (!task.dueDate) return;
            const key = format(parseISO(task.dueDate), 'yyyy-MM-dd');
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(task);
        });
        return map;
    }, [tasksWithDates]);

    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
        <div className="flex flex-col h-full gap-4">
            {/* Month navigation */}
            <div className="flex items-center justify-between" style={{
                background: 'var(--bg-elevated)',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--glass-border)',
                backdropFilter: 'blur(8px)',
            }}>
                <div className="flex items-center gap-4">
                    <h2 className="heading-lg" style={{ fontSize: '1.25rem' }}>{format(currentDate, 'MMMM yyyy')}</h2>
                    <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1" style={{ background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', padding: 4 }}>
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            className="btn btn-ghost btn-sm"
                            style={{ fontSize: 12, padding: '4px 8px' }}
                            onClick={() => setCurrentDate(new Date())}
                        >
                            Today
                        </button>
                        <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                <button
                    className="btn btn-primary btn-sm"
                    onClick={() => useUIStore.getState().setIsCreatingTask(true)}
                >
                    <Plus size={16} />
                    <span>Add Task</span>
                </button>
            </div>

            {/* Calendar grid */}
            <div className="task-calendar-grid flex-1">
                {/* Day headers */}
                {dayHeaders.map(day => (
                    <div key={day} className="calendar-header-cell">{day}</div>
                ))}

                {/* Day cells */}
                {calendarDays.map((day, idx) => {
                    const dayKey = format(day, 'yyyy-MM-dd');
                    const dayTasks = tasksByDay.get(dayKey) || [];
                    const isCurrentMonth = getMonth(day) === month;
                    const isToday_ = isSameDay(day, today);

                    return (
                        <div
                            key={idx}
                            className={cn(
                                'calendar-cell',
                                !isCurrentMonth && 'calendar-cell-other-month',
                                isToday_ && 'calendar-cell-today'
                            )}
                        >
                            <div className={cn('calendar-date', isToday_ && 'calendar-date-today')}>
                                {format(day, 'd')}
                            </div>
                            <div className="flex flex-col gap-1" style={{ maxHeight: 80, overflow: 'hidden' }}>
                                {dayTasks.slice(0, 3).map(task => (
                                    <div
                                        key={task.id}
                                        className="calendar-task-card"
                                        style={{
                                            borderLeftColor: STATUS_CONFIG[task.status].color,
                                            // Ensure background is solid for readability
                                            backgroundColor: 'var(--bg-primary)'
                                        }}
                                        onClick={() => openTaskDetail(task.id)}
                                        title={task.title}
                                    >
                                        {task.title}
                                    </div>
                                ))}
                                {dayTasks.length > 3 && (
                                    <div className="text-caption" style={{ fontSize: '0.625rem', textAlign: 'center' }}>
                                        +{dayTasks.length - 3} more
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
