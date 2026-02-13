/**
 * @fileoverview Onboarding flow for first-time users.
 * Two-step flow: 1) Create profile, 2) Create first workspace.
 */

'use client';

import { useState, FormEvent } from 'react';
import { useUserStore, useWorkspaceStore } from '@/lib/store';
import { CheckCircle, Sparkles, ArrowRight, Layout } from 'lucide-react';

/** Step 1: Profile creation, Step 2: First workspace */
export function OnboardingFlow() {
    const [step, setStep] = useState(1);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [workspaceName, setWorkspaceName] = useState('My Workspace');
    const createProfile = useUserStore(s => s.createProfile);
    const createWorkspace = useWorkspaceStore(s => s.createWorkspace);

    const handleProfileSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        createProfile(name.trim(), email.trim());
        setStep(2);
    };

    const handleWorkspaceSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!workspaceName.trim()) return;
        createWorkspace(workspaceName.trim());
    };

    return (
        <div className="onboarding-container">
            <div className="onboarding-card" style={{ animation: 'scaleIn 0.3s ease-out' }}>
                {/* Logo */}
                <div className="onboarding-logo">
                    <Sparkles size={24} color="white" />
                </div>

                {step === 1 ? (
                    <>
                        <h1 className="heading-xl" style={{ marginBottom: 8 }}>
                            Welcome to TaskController
                        </h1>
                        <p className="text-body" style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
                            Enterprise-grade task management, right in your browser. Let&apos;s get you set up.
                        </p>

                        <form onSubmit={handleProfileSubmit}>
                            <div className="input-wrapper" style={{ marginBottom: 16 }}>
                                <label className="input-label" htmlFor="name">Your Name</label>
                                <input
                                    id="name"
                                    className="input"
                                    type="text"
                                    placeholder="John Doe"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div className="input-wrapper" style={{ marginBottom: 24 }}>
                                <label className="input-label" htmlFor="email">Email (optional)</label>
                                <input
                                    id="email"
                                    className="input"
                                    type="email"
                                    placeholder="john@example.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                />
                            </div>

                            <button className="btn btn-primary btn-lg w-full" type="submit">
                                Continue
                                <ArrowRight size={16} />
                            </button>
                        </form>

                        {/* Features list */}
                        <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border-primary)' }}>
                            <div className="text-caption" style={{ marginBottom: 12 }}>WHAT YOU&apos;LL GET</div>
                            {['Kanban, List, Calendar & Matrix views', 'Sub-tasks with progress tracking', 'Recurring tasks & automation rules', 'All data stored locally — 100% private'].map(f => (
                                <div key={f} className="flex items-center gap-2" style={{ marginBottom: 8 }}>
                                    <CheckCircle size={14} style={{ color: 'rgb(var(--color-success))' }} />
                                    <span className="text-body">{f}</span>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <>
                        <h1 className="heading-xl" style={{ marginBottom: 8 }}>
                            Create Your Workspace
                        </h1>
                        <p className="text-body" style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
                            Workspaces keep your projects organized. You can create more later.
                        </p>

                        <form onSubmit={handleWorkspaceSubmit}>
                            <div className="input-wrapper" style={{ marginBottom: 24 }}>
                                <label className="input-label" htmlFor="workspace">Workspace Name</label>
                                <div className="flex items-center gap-3">
                                    <div style={{
                                        width: 40,
                                        height: 40,
                                        background: 'rgb(var(--color-primary) / 0.15)',
                                        borderRadius: 'var(--radius-md)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: 20,
                                        flexShrink: 0,
                                    }}>
                                        <Layout size={20} style={{ color: 'rgb(var(--color-primary))' }} />
                                    </div>
                                    <input
                                        id="workspace"
                                        className="input"
                                        type="text"
                                        placeholder="My Workspace"
                                        value={workspaceName}
                                        onChange={e => setWorkspaceName(e.target.value)}
                                        autoFocus
                                        required
                                    />
                                </div>
                            </div>

                            <button className="btn btn-primary btn-lg w-full" type="submit">
                                <Sparkles size={16} />
                                Launch TaskController
                            </button>
                        </form>
                    </>
                )}

                {/* Step indicator */}
                <div className="flex items-center justify-center gap-2" style={{ marginTop: 24 }}>
                    <div style={{
                        width: 8,
                        height: 8,
                        borderRadius: 'var(--radius-full)',
                        background: step === 1 ? 'rgb(var(--color-primary))' : 'var(--border-secondary)',
                        transition: 'background var(--transition-fast)',
                    }} />
                    <div style={{
                        width: 8,
                        height: 8,
                        borderRadius: 'var(--radius-full)',
                        background: step === 2 ? 'rgb(var(--color-primary))' : 'var(--border-secondary)',
                        transition: 'background var(--transition-fast)',
                    }} />
                </div>
            </div>
        </div>
    );
}
