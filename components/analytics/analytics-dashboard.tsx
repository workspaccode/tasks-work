/**
 * @fileoverview Analytics dashboard with task statistics and charts.
 * Uses recharts for interactive data visualization.
 */

'use client';

import { useMemo } from 'react';
import { useTaskStore, useWorkspaceStore } from '@/lib/store';
import { STATUS_CONFIG, PRIORITIES } from '@/lib/constants';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, Legend, Area, AreaChart,
} from 'recharts';
import {
    CheckCircle2,
    Clock,
    AlertTriangle,
    TrendingUp,
    ListTodo,
    Timer,
} from 'lucide-react';
import { format, subDays, startOfDay, parseISO } from 'date-fns';

/** Analytics dashboard with task completion stats and charts */
export function AnalyticsDashboard() {
    const activeWorkspaceId = useWorkspaceStore(s => s.activeWorkspaceId);
    const tasks = useTaskStore(s => s.tasks);

    const workspaceTasks = useMemo(
        () => tasks.filter(t => t.workspaceId === activeWorkspaceId && !t.deletedAt),
        [tasks, activeWorkspaceId]
    );

    // ── Stats ────────────────────────────────────────────────
    const totalTasks = workspaceTasks.length;
    const completedTasks = workspaceTasks.filter(t => t.status === 'done').length;
    const overdueTasks = workspaceTasks.filter(t => {
        if (!t.dueDate || t.status === 'done') return false;
        return new Date(t.dueDate) < new Date();
    }).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const totalTrackedMinutes = workspaceTasks.reduce((sum, t) => sum + t.actualMinutes, 0);
    const avgCompletionTime = completedTasks > 0
        ? Math.round(
            workspaceTasks
                .filter(t => t.status === 'done' && t.completedAt && t.createdAt)
                .reduce((sum, t) => {
                    const created = new Date(t.createdAt).getTime();
                    const completed = new Date(t.completedAt!).getTime();
                    return sum + ((completed - created) / (1000 * 60 * 60));
                }, 0) / completedTasks
        )
        : 0;

    // ── Status Distribution (Pie Chart) ──────────────────────
    const statusData = useMemo(() => {
        const counts: Record<string, number> = {};
        workspaceTasks.forEach(t => {
            const label = STATUS_CONFIG[t.status]?.label || t.status;
            counts[label] = (counts[label] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [workspaceTasks]);

    const statusColors = Object.values(STATUS_CONFIG).map(s => s.color);

    // ── Priority Distribution (Bar Chart) ────────────────────
    const priorityData = useMemo(() => {
        return PRIORITIES.map(p => ({
            name: p.label,
            count: workspaceTasks.filter(t => t.priority === p.value).length,
            color: p.color,
        }));
    }, [workspaceTasks]);

    // ── Tasks Created Over Time (Line Chart) ─────────────────
    const timelineData = useMemo(() => {
        const days = 14;
        const data = [];

        for (let i = days - 1; i >= 0; i--) {
            const day = startOfDay(subDays(new Date(), i));
            const dayStr = format(day, 'yyyy-MM-dd');
            const created = workspaceTasks.filter(t => {
                const taskDate = format(startOfDay(parseISO(t.createdAt)), 'yyyy-MM-dd');
                return taskDate === dayStr;
            }).length;
            const completed = workspaceTasks.filter(t => {
                if (!t.completedAt) return false;
                const taskDate = format(startOfDay(parseISO(t.completedAt)), 'yyyy-MM-dd');
                return taskDate === dayStr;
            }).length;

            data.push({
                date: format(day, 'MMM d'),
                created,
                completed,
            });
        }
        return data;
    }, [workspaceTasks]);

    const tooltipStyle = {
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-primary)',
        fontSize: '0.75rem',
    };

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h2 className="heading-lg" style={{ marginBottom: 4 }}>Analytics</h2>
                <p className="text-caption">Track your team&apos;s productivity and task completion metrics</p>
            </div>

            {/* Stat Cards */}
            <div className="analytics-grid">
                <StatCard
                    icon={<ListTodo size={20} />}
                    label="Total Tasks"
                    value={totalTasks.toString()}
                    color="var(--text-primary)"
                />
                <StatCard
                    icon={<CheckCircle2 size={20} />}
                    label="Completed"
                    value={`${completedTasks} (${completionRate}%)`}
                    color="rgb(var(--color-success))"
                />
                <StatCard
                    icon={<AlertTriangle size={20} />}
                    label="Overdue"
                    value={overdueTasks.toString()}
                    color="rgb(var(--color-danger))"
                />
                <StatCard
                    icon={<Timer size={20} />}
                    label="Time Tracked"
                    value={totalTrackedMinutes > 60 ? `${Math.round(totalTrackedMinutes / 60)}h` : `${totalTrackedMinutes}m`}
                    color="rgb(var(--color-primary))"
                />
                <StatCard
                    icon={<Clock size={20} />}
                    label="Avg Completion"
                    value={avgCompletionTime > 24 ? `${Math.round(avgCompletionTime / 24)}d` : `${avgCompletionTime}h`}
                    color="rgb(var(--color-warning))"
                />
                <StatCard
                    icon={<TrendingUp size={20} />}
                    label="Active Tasks"
                    value={(totalTasks - completedTasks - workspaceTasks.filter(t => t.status === 'cancelled').length).toString()}
                    color="rgb(var(--color-info))"
                />
            </div>

            {/* Charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                {/* Task Timeline */}
                <div className="chart-container" style={{ gridColumn: '1 / -1' }}>
                    <h3 className="heading-sm" style={{ marginBottom: 16 }}>Tasks Over Time (14 Days)</h3>
                    <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={timelineData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                            <XAxis dataKey="date" tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'var(--bg-elevated)',
                                    borderColor: 'var(--glass-border)',
                                    borderRadius: 'var(--radius-md)',
                                    boxShadow: 'var(--shadow-lg)',
                                    color: 'var(--text-primary)',
                                    backdropFilter: 'blur(8px)',
                                }}
                                itemStyle={{ color: 'var(--text-primary)' }}
                            />
                            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                            <defs>
                                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="rgb(var(--color-primary))" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="rgb(var(--color-primary))" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="rgb(var(--color-success))" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="rgb(var(--color-success))" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Area
                                type="monotone"
                                dataKey="created"
                                name="Created"
                                stroke="rgb(var(--color-primary))"
                                fill="url(#colorCreated)"
                                strokeWidth={3}
                            />
                            <Area
                                type="monotone"
                                dataKey="completed"
                                name="Completed"
                                stroke="rgb(var(--color-success))"
                                fill="url(#colorCompleted)"
                                strokeWidth={3}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Status Distribution */}
                <div className="chart-container">
                    <h3 className="heading-sm" style={{ marginBottom: 16 }}>Status Distribution</h3>
                    {statusData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={240}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={90}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {statusData.map((_, idx) => (
                                        <Cell key={idx} fill={statusColors[idx % statusColors.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={tooltipStyle} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                            <p className="text-caption">No data yet</p>
                        </div>
                    )}
                </div>

                {/* Priority Distribution */}
                <div className="chart-container">
                    <h3 className="heading-sm" style={{ marginBottom: 16 }}>Priority Distribution</h3>
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={priorityData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                            <XAxis dataKey="name" tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]}>
                                {priorityData.map((entry, idx) => (
                                    <Cell key={idx} fill={entry.color} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}

// ─── Stat Card Component ────────────────────────────────────────────────────

function StatCard({
    icon,
    label,
    value,
    color,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    color: string;
}) {
    return (
        <div className="card" style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '100%',
            backgroundColor: 'var(--bg-elevated)',
            backdropFilter: 'blur(8px)',
            border: '1px solid var(--glass-border)',
            padding: 'var(--space-4)',
        }}>
            <div className="flex items-center gap-3" style={{ marginBottom: 12 }}>
                <div style={{
                    color,
                    background: `${color}15`,
                    padding: 8,
                    borderRadius: 'var(--radius-md)',
                }}>{icon}</div>
                <span className="text-caption font-medium">{label}</span>
            </div>
            <div className="heading-lg" style={{ color: 'var(--text-primary)' }}>{value}</div>
        </div>
    );
}
