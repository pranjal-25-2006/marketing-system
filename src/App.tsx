import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Film,
  MessageSquare,
  Play,
  RotateCcw,
  Search,
  Send,
  Share2,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AgentId,
  ChannelId,
  ChatMessage,
  MarketingEmployee,
  MarketingTask,
  MarketingWorkspaceState,
} from './types';

const AGENT_COLORS: Record<AgentId, { badgeBg: string; text: string; border: string }> = {
  coordinator: {
    badgeBg: 'bg-blue-600',
    text: 'text-blue-400',
    border: 'border-blue-500/40',
  },
  researcher: {
    badgeBg: 'bg-purple-600',
    text: 'text-purple-400',
    border: 'border-purple-500/40',
  },
  scriptwriter: {
    badgeBg: 'bg-amber-600',
    text: 'text-amber-400',
    border: 'border-amber-500/40',
  },
  video: {
    badgeBg: 'bg-pink-600',
    text: 'text-pink-400',
    border: 'border-pink-500/40',
  },
  poster: {
    badgeBg: 'bg-emerald-600',
    text: 'text-emerald-400',
    border: 'border-emerald-500/40',
  },
};

export default function App() {
  const [state, setState] = useState<MarketingWorkspaceState | null>(null);
  const [activeChannel, setActiveChannel] = useState<ChannelId>('team-room');
  const [inputText, setInputText] = useState<string>('');
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [activeWorkerStatus, setActiveWorkerStatus] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedTaskModal, setSelectedTaskModal] = useState<MarketingTask | null>(null);
  const [editedPostMap, setEditedPostMap] = useState<Record<string, string>>({});
  const [mobileTab, setMobileTab] = useState<'chat' | 'board'>('chat');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch('/api/marketing/state');
      if (!res.ok) return;
      const data: MarketingWorkspaceState = await res.json();
      setState(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state?.messages.length, activeChannel, activeWorkerStatus]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  // Run the full 4-step Marketing Team chain in the Team War Room
  const runMarketingTeamCampaign = async (topicText: string) => {
    const cleanTopic = topicText.trim();
    if (!cleanTopic || activeWorkerStatus) return;

    setActiveChannel('team-room');
    setMobileTab('chat');
    setInputText('');
    setActiveWorkerStatus('Alex (CEO Coordinator) is briefing the Marketing Team...');

    try {
      const startRes = await fetch('/api/marketing/start-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: cleanTopic }),
      });
      if (!startRes.ok) throw new Error('Failed to start campaign');
      const startData: { task: MarketingTask; state: MarketingWorkspaceState } =
        await startRes.json();
      setState(startData.state);

      const taskId = startData.task.id;

      const stepLabels: Record<number, string> = {
        1: 'Step 1/4: Maya (Researcher) is finding viral hooks & pain points...',
        2: 'Step 2/4: Leo (Scriptwriter) is writing the 45-second video script...',
        3: 'Step 3/4: Chloe (Video Director) is planning camera scenes & AI prompts...',
        4: 'Step 4/4: Sam (Post Manager) is writing the final LinkedIn & social posts...',
      };

      for (let stepNumber = 1; stepNumber <= 4; stepNumber++) {
        setActiveWorkerStatus(stepLabels[stepNumber]);
        const stepRes = await fetch('/api/marketing/run-step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ taskId, stepNumber }),
        });
        if (!stepRes.ok) throw new Error(`Step ${stepNumber} failed`);
        const stepData: { task: MarketingTask; state: MarketingWorkspaceState } =
          await stepRes.json();
        setState(stepData.state);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActiveWorkerStatus(null);
    }
  };

  // Send a chat message (or if in Team Room and user clicks Send, smartly detect if they want to chat or run a campaign)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSendingChat || activeWorkerStatus) return;

    setInputText('');
    setIsSendingChat(true);

    try {
      const res = await fetch('/api/marketing/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: activeChannel,
          message: trimmed,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setState(data.state);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleApproveTask = async (taskId: string, defaultContent: string) => {
    const editedPost = editedPostMap[taskId] ?? defaultContent;
    const res = await fetch('/api/marketing/approve-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, editedPost }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setState(data.state);
    if (selectedTaskModal?.id === taskId) {
      setSelectedTaskModal(data.task);
    }
  };

  const handleReset = async () => {
    const res = await fetch('/api/marketing/reset', { method: 'POST' });
    if (!res.ok) return;
    const fresh: MarketingWorkspaceState = await res.json();
    setState(fresh);
  };

  if (!state) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="text-sm font-medium text-slate-200">
            Waking up your AI Marketing Team...
          </div>
          <div className="text-xs text-slate-400">
            Alex · Maya · Leo · Chloe · Sam
          </div>
        </div>
      </div>
    );
  }

  const currentEmployee: MarketingEmployee | null =
    activeChannel === 'team-room'
      ? null
      : state.employees.find((e) => e.id === activeChannel) || null;

  const channelMessages = state.messages.filter((m) => m.channelId === activeChannel);
  const quickSuggestions =
    activeChannel === 'team-room'
      ? [
          'How AI Voice Receptionists save dental clinics 10 hours a week',
          'Why manual invoice entry is costing logistics companies $8k/month',
          'Behind the scenes: How our solo AI agency automates lead follow-up in 5 seconds',
        ]
      : currentEmployee?.quickPrompts || [];

  const needsApprovalCount = state.tasks.filter((t) => t.status === 'needs_approval').length;

  return (
    <div className="h-screen flex flex-col bg-[#0B0F19] text-[#F8FAFC] overflow-hidden">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="flex items-center justify-between gap-8 border-b border-slate-800 bg-[#0B0F19] px-6 py-3.5 shrink-0">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#war-room"
          onClick={(e) => {
            e.preventDefault();
            setActiveChannel('team-room');
            setMobileTab('chat');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
        >
          MarketingCrew AI
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          <a
            href="#team-room"
            onClick={(e) => {
              e.preventDefault();
              setActiveChannel('team-room');
              setMobileTab('chat');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
              activeChannel === 'team-room' && mobileTab === 'chat'
                ? 'text-slate-50 underline underline-offset-8 decoration-blue-500 decoration-2'
                : ''
            }`}
          >
            Team War Room
          </a>
          <a
            href="#maya"
            onClick={(e) => {
              e.preventDefault();
              setActiveChannel('researcher');
              setMobileTab('chat');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
              activeChannel === 'researcher'
                ? 'text-slate-50 underline underline-offset-8 decoration-blue-500 decoration-2'
                : ''
            }`}
          >
            1-on-1 Employee Chat
          </a>
          <a
            href="#board"
            onClick={(e) => {
              e.preventDefault();
              setMobileTab('board');
              if (state.tasks[0]) setSelectedTaskModal(state.tasks[0]);
            }}
            className="transition-colors whitespace-nowrap shrink-0 hover:text-slate-100"
          >
            Saved Campaigns ({state.tasks.length})
          </a>
          <a
            href="#reset"
            onClick={(e) => {
              e.preventDefault();
              handleReset();
            }}
            className="transition-colors whitespace-nowrap shrink-0 hover:text-slate-100"
          >
            Reset Chat
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              runMarketingTeamCampaign(
                'How our AI Automation Agency saves local businesses 15 hours a week'
              )
            }
            disabled={Boolean(activeWorkerStatus)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Run Quick Demo Campaign
          </button>
        </div>
      </header>

      {/* Main 3-Pane Conversational Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: YOUR AI MARKETING EMPLOYEES */}
        <aside className="w-64 shrink-0 border-r border-slate-800 bg-[#0E1320] flex flex-col justify-between p-4 overflow-y-auto hidden md:flex">
          <div className="space-y-6">
            {/* Group Chat Room */}
            <div className="space-y-1.5">
              <div className="px-2 text-xs font-medium text-slate-400">
                Full Marketing Pipeline
              </div>
              <button
                type="button"
                onClick={() => setActiveChannel('team-room')}
                className={`w-full flex items-center gap-3 rounded-xl p-3 text-left transition-colors ${
                  activeChannel === 'team-room'
                    ? 'bg-blue-600/20 border border-blue-500/50 text-slate-50'
                    : 'border border-transparent text-slate-300 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Users className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-100 truncate">
                    Team War Room
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    Research → Script → Video → Post
                  </div>
                </div>
              </button>
            </div>

            {/* Individual Employees (1-on-1 Groq-Style Fast Chat) */}
            <div className="space-y-1.5">
              <div className="px-2 text-xs font-medium text-slate-400">
                Talk 1-on-1 With Your Team
              </div>
              <div className="space-y-1">
                {state.employees.map((emp) => {
                  const isSelected = activeChannel === emp.id;
                  const colors = AGENT_COLORS[emp.id];
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setActiveChannel(emp.id)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-slate-800 text-slate-50 border border-slate-700'
                          : 'border border-transparent text-slate-300 hover:bg-slate-800/40'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${colors.badgeBg}`}
                      >
                        {emp.name[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-100">
                            {emp.name}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {emp.stepLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {emp.role}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Simple Cost Meter at Bottom of Sidebar */}
          <div className="border-t border-slate-800 pt-3 space-y-2 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Speed Engine:</span>
              <span className="font-mono text-slate-200">Gemini Flash-Lite</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Total Spent Today:</span>
              <span className="font-mono tabular-nums text-emerald-400">
                ${state.totalSpentUsd.toFixed(4)}
              </span>
            </div>
          </div>
        </aside>

        {/* CENTER PANE: CONVERSATIONAL BOT CHAT */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0B0F19]">
          {/* Active Room Header */}
          <div className="border-b border-slate-800 bg-[#111827]/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
            {activeChannel === 'team-room' ? (
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-slate-50">
                    Marketing Team War Room
                  </h1>
                  <span className="text-xs text-slate-400">
                    · Alex (Coordinator) + Maya + Leo + Chloe + Sam
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Type a topic below and click <strong className="text-slate-200">&ldquo;Assign to Full Team&rdquo;</strong> to watch all 4 marketing agents build your campaign step-by-step, or just chat normally!
                </p>
              </div>
            ) : currentEmployee ? (
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-slate-50">
                    Chat with {currentEmployee.name} ({currentEmployee.role})
                  </h1>
                  <span className="text-xs text-slate-400">
                    · {currentEmployee.stepLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {currentEmployee.description}
                </p>
              </div>
            ) : null}

            {/* Mobile Channel Switcher */}
            <div className="flex md:hidden items-center gap-1">
              <select
                value={activeChannel}
                onChange={(e) => setActiveChannel(e.target.value as ChannelId)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="team-room">Team War Room (All)</option>
                {state.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.stepLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Chat Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {channelMessages.length === 0 ? (
              <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-[#111827]/60 p-6 text-center space-y-3 my-8">
                <MessageSquare className="mx-auto h-7 w-7 text-blue-400" />
                <h2 className="text-base font-semibold text-slate-100">
                  Start chatting with {currentEmployee?.name || 'your Marketing Team'}
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {currentEmployee?.tagline ||
                    'Ask any question or click one of the starter prompts below to get an instant response.'}
                </p>
              </div>
            ) : (
              channelMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                const agentColor =
                  !isUser && AGENT_COLORS[msg.sender as AgentId]
                    ? AGENT_COLORS[msg.sender as AgentId]
                    : AGENT_COLORS.coordinator;

                const relatedTask = msg.attachment
                  ? state.tasks.find((t) => t.id === msg.attachment?.taskId)
                  : null;
                const isTaskApproved = relatedTask?.status === 'approved';

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white ${agentColor.badgeBg}`}
                      >
                        {msg.senderName[0]}
                      </div>
                    )}

                    <div
                      className={`max-w-2xl space-y-2.5 ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      {/* Sender Name & Speed */}
                      <div
                        className={`flex items-center gap-2 text-xs text-slate-400 ${
                          isUser ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <strong className="text-slate-200">{msg.senderName}</strong>
                        <span aria-hidden="true">·</span>
                        <span>{msg.senderRole}</span>
                        {msg.speedMs && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-emerald-400">
                              {(msg.speedMs / 1000).toFixed(2)}s
                            </span>
                          </>
                        )}
                      </div>

                      {/* Message Bubble */}
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-800 bg-[#111827] text-slate-100'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Deliverable Work Card Attached to Message */}
                      {msg.attachment && (
                        <div className="w-full rounded-xl border border-slate-700/80 bg-[#0E1525] p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                              {msg.attachment.stepType === 'research' && (
                                <Search className="h-3.5 w-3.5 text-purple-400" />
                              )}
                              {msg.attachment.stepType === 'script' && (
                                <FileText className="h-3.5 w-3.5 text-amber-400" />
                              )}
                              {msg.attachment.stepType === 'video' && (
                                <Film className="h-3.5 w-3.5 text-pink-400" />
                              )}
                              {msg.attachment.stepType === 'post' && (
                                <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                              <span>{msg.attachment.title}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  msg.id,
                                  editedPostMap[msg.attachment!.taskId] ??
                                    msg.attachment!.content
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  Copied!
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy Text
                                </>
                              )}
                            </button>
                          </div>

                          {/* If this is Sam's Final Step 4 Post, let the user edit & approve right here! */}
                          {msg.attachment.requiresApproval ? (
                            <div className="space-y-3">
                              <textarea
                                rows={8}
                                value={
                                  editedPostMap[msg.attachment.taskId] ??
                                  relatedTask?.finalPost ??
                                  msg.attachment.content
                                }
                                onChange={(e) =>
                                  setEditedPostMap((prev) => ({
                                    ...prev,
                                    [msg.attachment!.taskId]: e.target.value,
                                  }))
                                }
                                disabled={isTaskApproved}
                                className="w-full rounded-lg border border-slate-800 bg-[#070A12] p-3 font-sans text-xs leading-relaxed text-slate-100 focus:border-blue-500 focus:outline-none disabled:opacity-75"
                              />

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                {isTaskApproved ? (
                                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                                    <CheckCircle2 className="h-4 w-4" />
                                    Approved & Saved to Your Ready Posts!
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleApproveTask(
                                        msg.attachment!.taskId,
                                        msg.attachment!.content
                                      )
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
                                  >
                                    <UserCheck className="h-4 w-4" />
                                    Approve & Save Final Post
                                  </button>
                                )}

                                {relatedTask && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTaskModal(relatedTask)}
                                    className="text-xs font-medium text-blue-400 hover:text-blue-300"
                                  >
                                    View Full Campaign (Research + Script + Video + Post) →
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap rounded-lg bg-[#070A12] p-3 text-xs leading-relaxed text-slate-200">
                              {msg.attachment.content}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Live Typing Indicator When Team is Working */}
            {(activeWorkerStatus || isSendingChat) && (
              <div className="flex items-center gap-3 rounded-xl border border-blue-500/40 bg-blue-950/20 px-4 py-3 text-xs text-blue-200 max-w-xl">
                <Sparkles className="h-4 w-4 animate-spin text-blue-400 shrink-0" />
                <span>
                  {activeWorkerStatus ||
                    `${currentEmployee?.name || 'Alex'} is typing a reply...`}
                </span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Bottom Composer & 1-Click Starter Prompts */}
          <div className="border-t border-slate-800 bg-[#111827]/90 p-4 space-y-3 shrink-0">
            {/* Quick Starter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-[11px] font-medium text-slate-400 shrink-0">
                Try clicking:
              </span>
              {quickSuggestions.map((promptText, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(activeWorkerStatus) || isSendingChat}
                  onClick={() => {
                    if (activeChannel === 'team-room') {
                      runMarketingTeamCampaign(promptText);
                    } else {
                      setInputText(promptText);
                    }
                  }}
                  className="rounded-lg border border-slate-700/80 bg-[#0B0F19] px-3 py-1.5 text-xs text-slate-300 hover:border-blue-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {activeChannel === 'team-room' ? `Run Team: "${promptText}"` : promptText}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={Boolean(activeWorkerStatus)}
                placeholder={
                  activeChannel === 'team-room'
                    ? 'Tell your Marketing Team what topic to make content about, or ask Alex a question...'
                    : `Message ${currentEmployee?.name} (${currentEmployee?.role})...`
                }
                className="flex-1 rounded-xl border border-slate-700 bg-[#0B0F19] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={!inputText.trim() || isSendingChat || Boolean(activeWorkerStatus)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  Chat Reply
                </button>

                <button
                  type="button"
                  disabled={!inputText.trim() || Boolean(activeWorkerStatus)}
                  onClick={() => runMarketingTeamCampaign(inputText)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-3 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  Assign to Full Team (4 Steps)
                </button>
              </div>
            </form>
          </div>
        </main>

        {/* RIGHT SIDEBAR: SIMPLE MARKETING BOARD & READY POSTS */}
        <aside className="hidden xl:flex w-80 shrink-0 flex-col border-l border-slate-800 bg-[#0E1320] p-4 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Your Marketing Board
              </h2>
              <p className="text-xs text-slate-400">
                {needsApprovalCount} waiting for approval · {state.tasks.length} total
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3 flex-1">
            {state.tasks.map((task) => {
              const isApproved = task.status === 'approved';
              const isWaiting = task.status === 'needs_approval';

              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskModal(task)}
                  className="cursor-pointer rounded-xl border border-slate-800 bg-[#111827] p-3.5 space-y-2.5 transition-colors hover:border-slate-600"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        isApproved
                          ? 'text-emerald-400'
                          : isWaiting
                          ? 'text-amber-400'
                          : 'text-blue-400'
                      }`}
                    >
                      {isApproved
                        ? 'Approved & Ready'
                        : isWaiting
                        ? 'Needs Your Approval'
                        : `Working (Step ${task.currentStep}/4)`}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {task.currentStep}/4 steps
                    </span>
                  </div>

                  <h3 className="text-xs font-semibold text-slate-100 leading-snug">
                    {task.topic}
                  </h3>

                  {/* 4-Step Visual Progress Bar */}
                  <div className="grid grid-cols-4 gap-1 pt-1">
                    {['Research', 'Script', 'Video', 'Post'].map((label, idx) => (
                      <div key={label} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-sm ${
                            task.currentStep > idx
                              ? isApproved
                                ? 'bg-emerald-500'
                                : 'bg-blue-500'
                              : 'bg-slate-800'
                          }`}
                        />
                        <div className="text-[10px] text-slate-400 truncate">
                          {label}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-blue-400 font-medium">
                    <span>Click to view full campaign →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* FULL CAMPAIGN MODAL (View Research, Script, Video Plan & Final Post in One Clean Sheet) */}
      {selectedTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B0F19] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div>
                <div className="text-xs text-slate-400">
                  Complete 4-Step Marketing Campaign Package
                </div>
                <h2 className="text-base font-bold text-slate-50 mt-0.5">
                  {selectedTaskModal.topic}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskModal(null)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Step 1: Maya's Research */}
              <div className="rounded-xl border border-slate-800 bg-[#111827]/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-purple-400">
                    1. Maya (Researcher) — Audience & Viral Hooks
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('modal-res', selectedTaskModal.researchNotes)
                    }
                    className="text-slate-400 hover:text-slate-200"
                  >
                    {copiedId === 'modal-res' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                  {selectedTaskModal.researchNotes || 'Not generated yet.'}
                </div>
              </div>

              {/* Step 2: Leo's Script */}
              <div className="rounded-xl border border-slate-800 bg-[#111827]/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-amber-400">
                    2. Leo (Scriptwriter) — 45-Second Video Script
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('modal-script', selectedTaskModal.scriptText)
                    }
                    className="text-slate-400 hover:text-slate-200"
                  >
                    {copiedId === 'modal-script' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                  {selectedTaskModal.scriptText || 'Not generated yet.'}
                </div>
              </div>

              {/* Step 3: Chloe's Video Plan */}
              <div className="rounded-xl border border-slate-800 bg-[#111827]/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-pink-400">
                    3. Chloe (Video Director) — Camera Shots & AI Video Prompt
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('modal-video', selectedTaskModal.videoPlan)
                    }
                    className="text-slate-400 hover:text-slate-200"
                  >
                    {copiedId === 'modal-video' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                  {selectedTaskModal.videoPlan || 'Not generated yet.'}
                </div>
              </div>

              {/* Step 4: Sam's Final Social Posts */}
              <div className="rounded-xl border border-emerald-500/40 bg-[#111827] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-emerald-400">
                    4. Sam (Social Media Manager) — Final LinkedIn & Social Post
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('modal-post', selectedTaskModal.finalPost)
                    }
                    className="text-slate-300 hover:text-white"
                  >
                    {copiedId === 'modal-post' ? 'Copied!' : 'Copy Post'}
                  </button>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-100 bg-[#070A12] p-3.5 rounded-lg border border-slate-800">
                  {selectedTaskModal.finalPost || 'Not generated yet.'}
                </div>

                {selectedTaskModal.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleApproveTask(
                        selectedTaskModal.id,
                        selectedTaskModal.finalPost
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <UserCheck className="h-4 w-4" />
                    Approve & Mark Ready to Publish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
