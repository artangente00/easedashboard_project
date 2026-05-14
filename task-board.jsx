import { useState, useEffect, useRef } from "react";

const PRIORITY_COLORS = {
  high: "bg-red-100 text-red-800 border-red-300",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-300",
  low: "bg-green-100 text-green-800 border-green-300",
};

const COLUMN_STYLES = {
  backlog: { bg: "bg-gray-50", border: "border-gray-200", dot: "bg-gray-400" },
  todo: { bg: "bg-blue-50", border: "border-blue-200", dot: "bg-blue-500" },
  in_progress: { bg: "bg-amber-50", border: "border-amber-200", dot: "bg-amber-500" },
  review: { bg: "bg-purple-50", border: "border-purple-200", dot: "bg-purple-500" },
  done: { bg: "bg-green-50", border: "border-green-200", dot: "bg-green-500" },
};

const COLUMN_NAMES = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  review: "Review",
  done: "Done",
};

const INITIAL_TASKS = [
  // === TALENT LMS INTEGRATION ===
  {
    id: "1",
    title: "TalentLMS - Core Sync (DONE)",
    description: "API client, backend service, cron job, branch-level filtering — all functional",
    priority: "high",
    column: "done",
    tags: ["integration", "lms"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Client: lib/talentlms/client.ts | Service: backend/app/services/talentlms_sync.py | Migration 015 complete",
  },
  {
    id: "1b",
    title: "TalentLMS - Phase 2 Rules & Alerts",
    description: "Advanced training rules, automated compliance enforcement, attendance-based alerts, role-based exemptions",
    priority: "high",
    column: "todo",
    tags: ["integration", "lms", "phase-2"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Need: alert triggers when training overdue, exemptions per role, advanced reporting",
  },

  // === STRIPE INTEGRATION ===
  {
    id: "2",
    title: "Stripe - Customer & Portal (DONE)",
    description: "Auto-create Stripe customer on client registration, portal sessions, subscription details — all working",
    priority: "high",
    column: "done",
    tags: ["integration", "payments", "stripe"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "5 utility functions in lib/stripe/. DB fields: stripe_customer_id, stripe_subscription_id, subscription_status, billing_email",
  },
  {
    id: "2b",
    title: "Stripe - Webhook Handler",
    description: "Implement full webhook handler for subscription lifecycle events (created, updated, deleted, payment_failed)",
    priority: "high",
    column: "todo",
    tags: ["integration", "payments", "stripe"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Skeleton at /api/webhooks/stripe exists. Needs: invoice.paid, customer.subscription.updated, etc.",
  },
  {
    id: "2c",
    title: "Stripe - Checkout & Pricing Plans",
    description: "Create checkout sessions, set up pricing plans in Stripe, subscription upgrade/downgrade flows",
    priority: "high",
    column: "todo",
    tags: ["integration", "payments", "stripe"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Ref: STRIPE_INTEGRATION_GUIDE.md Phase 2-4. Needs Stripe dashboard plan setup too.",
  },
  {
    id: "2d",
    title: "Stripe - Invoice & Metered Billing",
    description: "Invoice management endpoints, usage-based billing for add-on services (RA, training, etc.)",
    priority: "medium",
    column: "backlog",
    tags: ["integration", "payments", "stripe"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Mentioned in STRIPE_INTEGRATION_GUIDE.md but not yet started",
  },

  // === COMPLIANCE COMMAND CENTER ===
  {
    id: "3",
    title: "CCC - UI & License Matrix (DONE)",
    description: "State licensing map, license list, 8-tab interface, status indicators, date calculations — all live",
    priority: "high",
    column: "done",
    tags: ["compliance", "ccc"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "472-line page at /compliance-command-center. 20 licenses shown in prod. Notifications panel active.",
  },
  {
    id: "3b",
    title: "CCC - Playbook Rules Engine (Phase 2)",
    description: "Build rule evaluation engine: auto-generate obligations from playbooks, conditional rule execution on license status change",
    priority: "high",
    column: "todo",
    tags: ["compliance", "ccc", "phase-2"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Spec in prompt-ccc.txt. DB schema ready (Migration 006+007). Needs: cascade triggers to auto-seed obligations.",
  },
  {
    id: "3c",
    title: "CCC - Detail Panel & Edit Workflows",
    description: "Wire up slide-out license detail panel with data binding, enable edit/update workflows for licenses",
    priority: "medium",
    column: "todo",
    tags: ["compliance", "ccc"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "UI skeleton exists but no data binding yet",
  },

  // === CLAUDE REVIEW OF WEBSITE ===
  {
    id: "4",
    title: "Claude Review of Website",
    description: "AI-powered review of the Ease website — no separate marketing site found in repo. Clarify: review the dashboard app itself or an external site?",
    priority: "medium",
    column: "todo",
    tags: ["review", "website"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "No public marketing site in this repo. Client portal partially built (Migration 012). Dashboard app is the main product.",
  },

  // === EMAIL FUNCTION/SERVICES ===
  {
    id: "5",
    title: "Email - Resend & Mailgun (DONE)",
    description: "Resend for transactional email (welcome, reset, invites), Mailgun for inbound email-to-ticket — both working",
    priority: "medium",
    column: "done",
    tags: ["email", "services"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "lib/email.ts (Resend) + lib/tickets/integrations/mailgun-webhook-client.ts. Setup docs in repo.",
  },
  {
    id: "5b",
    title: "Email - Template Engine & Batch Sending",
    description: "Dynamic email templating, batch email for compliance alerts, HTML template builder (save/load), bounce tracking",
    priority: "medium",
    column: "todo",
    tags: ["email", "services"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Basic Tiptap editor exists in-app. Needs: template persistence, dynamic variables, batch sending for alerts.",
  },
  {
    id: "5c",
    title: "Email - User Notification Preferences",
    description: "Per-user notification settings: which emails they receive, frequency, channels",
    priority: "low",
    column: "backlog",
    tags: ["email", "services"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "",
  },

  // === REGISTERED AGENT WORKFLOW ===
  {
    id: "6",
    title: "RA - Core Module (DONE)",
    description: "Filing Services Queue, RA Annual Service, Filing Queue tabs live. Invoice gen, fee resolution, billing integration working.",
    priority: "medium",
    column: "done",
    tags: ["workflow", "agent", "ra"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "10 utility files in lib/elite-registered-agent/. 3 API routes. Billing-first flow: pay in Billing tab -> appears in Filing Queue.",
  },
  {
    id: "6b",
    title: "RA - Charging & Payment Flow",
    description: "Connect RA billing to Stripe. Ensure charging flow triggers task creation after payment confirmed.",
    priority: "high",
    column: "todo",
    tags: ["workflow", "agent", "ra", "stripe"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Depends on Stripe webhook completion. Filing Services Queue currently shows 'No active filing services' until payment.",
  },
  {
    id: "6c",
    title: "RA - Multi-State Coordination & Portal",
    description: "Advanced multi-state RA coordination, conflict checking, RA self-service portal for status updates",
    priority: "low",
    column: "backlog",
    tags: ["workflow", "agent", "ra"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Future enhancement",
  },

  // === BUGS / ISSUES DISCOVERED ===
  {
    id: "7",
    title: "BUG: Clients Page Shows 0 Clients",
    description: "Dashboard shows 49 active clients but /clients page shows 'No clients found' with All 0. Possible data loading or filter issue.",
    priority: "high",
    column: "todo",
    tags: ["bug", "clients"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Dashboard counter works (49 clients). Clients list page broken. Check API endpoint & filter logic.",
  },
  {
    id: "8",
    title: "4 States Missing Registered Agent",
    description: "CCC Notifications show IN, MI, OH, TX are missing registered agent assignments",
    priority: "medium",
    column: "todo",
    tags: ["compliance", "ra", "data"],
    createdAt: "2026-03-01",
    dueDate: "",
    notes: "Visible in CCC Notifications Center. Needs RA assignment for these 4 states.",
  },
];

const generateId = () => Math.random().toString(36).substr(2, 9);

export default function TaskBoard() {
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = window.__EASE_TASKS;
      return saved || INITIAL_TASKS;
    } catch {
      return INITIAL_TASKS;
    }
  });
  const [draggedTask, setDraggedTask] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [filterTag, setFilterTag] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium",
    column: "todo",
    tags: [],
    dueDate: "",
    notes: "",
  });
  const [tagInput, setTagInput] = useState("");
  const dragOverColumn = useRef(null);

  // Save to window for persistence across renders
  useEffect(() => {
    window.__EASE_TASKS = tasks;
  }, [tasks]);

  const allTags = [...new Set(tasks.flatMap((t) => t.tags))].sort();

  const filteredTasks = tasks.filter((t) => {
    if (filterTag && !t.tags.includes(filterTag)) return false;
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase()) && !t.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleDragStart = (task) => setDraggedTask(task);
  const handleDragOver = (e, column) => {
    e.preventDefault();
    dragOverColumn.current = column;
  };
  const handleDrop = (e, column) => {
    e.preventDefault();
    if (draggedTask) {
      setTasks((prev) =>
        prev.map((t) => (t.id === draggedTask.id ? { ...t, column } : t))
      );
      setDraggedTask(null);
    }
    dragOverColumn.current = null;
  };

  const moveTask = (taskId, direction) => {
    const cols = Object.keys(COLUMN_NAMES);
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const idx = cols.indexOf(t.column);
        const newIdx = idx + direction;
        if (newIdx < 0 || newIdx >= cols.length) return t;
        return { ...t, column: cols[newIdx] };
      })
    );
  };

  const addTask = () => {
    if (!newTask.title.trim()) return;
    const task = {
      ...newTask,
      id: generateId(),
      createdAt: new Date().toISOString().split("T")[0],
    };
    setTasks((prev) => [...prev, task]);
    setNewTask({ title: "", description: "", priority: "medium", column: "todo", tags: [], dueDate: "", notes: "" });
    setTagInput("");
    setShowNewTask(false);
  };

  const updateTask = (updated) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setEditingTask(null);
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setEditingTask(null);
  };

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.column === "done").length;
  const inProgressTasks = tasks.filter((t) => t.column === "in_progress").length;
  const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const addTagToTask = (taskSetter, currentTags) => {
    if (tagInput.trim() && !currentTags.includes(tagInput.trim().toLowerCase())) {
      taskSetter((prev) => ({ ...prev, tags: [...prev.tags, tagInput.trim().toLowerCase()] }));
      setTagInput("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      {/* Header */}
      <div className="max-w-full mx-auto mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Ease Task Board</h1>
            <p className="text-slate-500 text-sm mt-1">Track and organize your project tasks</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Stats */}
            <div className="flex items-center gap-4 bg-white rounded-lg px-4 py-2 shadow-sm border border-slate-200">
              <div className="text-center">
                <div className="text-lg font-bold text-slate-700">{totalTasks}</div>
                <div className="text-xs text-slate-400">Total</div>
              </div>
              <div className="w-px h-8 bg-slate-200" />
              <div className="text-center">
                <div className="text-lg font-bold text-amber-600">{inProgressTasks}</div>
                <div className="text-xs text-slate-400">Active</div>
              </div>
              <div className="w-px h-8 bg-slate-200" />
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{doneTasks}</div>
                <div className="text-xs text-slate-400">Done</div>
              </div>
              <div className="w-px h-8 bg-slate-200" />
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">{progressPct}%</div>
                <div className="text-xs text-slate-400">Progress</div>
              </div>
            </div>
            <button onClick={() => setShowNewTask(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium text-sm shadow-sm transition-colors">
              + New Task
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 bg-white rounded-lg p-3 shadow-sm border border-slate-200">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Overall Progress</span>
            <span>{doneTasks} of {totalTasks} tasks complete</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-500 to-green-500 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-300 w-48"
          />
          {allTags.length > 0 && (
            <select value={filterTag} onChange={(e) => setFilterTag(e.target.value)} className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-300">
              <option value="">All tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          )}
          {(searchQuery || filterTag) && (
            <button onClick={() => { setSearchQuery(""); setFilterTag(""); }} className="text-xs text-slate-500 hover:text-red-500 underline">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Board */}
      <div className="max-w-full mx-auto flex gap-4 overflow-x-auto pb-4" style={{ minHeight: "60vh" }}>
        {Object.entries(COLUMN_NAMES).map(([colKey, colName]) => {
          const colTasks = filteredTasks.filter((t) => t.column === colKey);
          const style = COLUMN_STYLES[colKey];
          const isOver = dragOverColumn.current === colKey && draggedTask;
          return (
            <div
              key={colKey}
              className={`flex-shrink-0 w-72 rounded-xl border ${style.border} ${style.bg} ${isOver ? "ring-2 ring-blue-400" : ""} flex flex-col`}
              onDragOver={(e) => handleDragOver(e, colKey)}
              onDrop={(e) => handleDrop(e, colKey)}
            >
              {/* Column Header */}
              <div className="p-3 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                  <h2 className="font-semibold text-slate-700 text-sm">{colName}</h2>
                </div>
                <span className="bg-white text-slate-500 text-xs font-medium px-2 py-0.5 rounded-full border border-slate-200">
                  {colTasks.length}
                </span>
              </div>

              {/* Cards */}
              <div className="p-2 flex-1 overflow-y-auto space-y-2">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task)}
                    onDragEnd={() => setDraggedTask(null)}
                    onClick={() => setEditingTask({ ...task })}
                    className={`bg-white rounded-lg p-3 shadow-sm border border-slate-200 cursor-grab hover:shadow-md transition-shadow ${draggedTask?.id === task.id ? "opacity-40" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-medium text-slate-800 text-sm leading-tight">{task.title}</h3>
                      <span className={`text-xs px-1.5 py-0.5 rounded border flex-shrink-0 ${PRIORITY_COLORS[task.priority]}`}>
                        {task.priority}
                      </span>
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-500 mb-2 line-clamp-2">{task.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        {task.tags.map((tag) => (
                          <span key={tag} className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-1">
                        {colKey !== "backlog" && (
                          <button onClick={(e) => { e.stopPropagation(); moveTask(task.id, -1); }} className="text-slate-400 hover:text-blue-500 text-xs" title="Move left">
                            ←
                          </button>
                        )}
                        {colKey !== "done" && (
                          <button onClick={(e) => { e.stopPropagation(); moveTask(task.id, 1); }} className="text-slate-400 hover:text-blue-500 text-xs" title="Move right">
                            →
                          </button>
                        )}
                      </div>
                    </div>
                    {task.dueDate && (
                      <div className="mt-2 text-xs text-slate-400">Due: {task.dueDate}</div>
                    )}
                  </div>
                ))}
                {colTasks.length === 0 && (
                  <div className="text-center text-slate-400 text-xs py-8">
                    Drag tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      {showNewTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">New Task</h2>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Task title *"
                value={newTask.title}
                onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <textarea
                placeholder="Description"
                value={newTask.description}
                onChange={(e) => setNewTask((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 h-20 resize-none"
              />
              <div className="flex gap-3">
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask((p) => ({ ...p, priority: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <select
                  value={newTask.column}
                  onChange={(e) => setNewTask((p) => ({ ...p, column: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  {Object.entries(COLUMN_NAMES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <input
                type="date"
                value={newTask.dueDate}
                onChange={(e) => setNewTask((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <div>
                <div className="flex gap-2 mb-1">
                  <input
                    type="text"
                    placeholder="Add tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTagToTask(setNewTask, newTask.tags)}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <button onClick={() => addTagToTask(setNewTask, newTask.tags)} className="px-3 py-2 bg-slate-100 rounded-lg text-sm hover:bg-slate-200">Add</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {newTask.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded flex items-center gap-1">
                      {tag}
                      <button onClick={() => setNewTask((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }))} className="hover:text-red-500">&times;</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => { setShowNewTask(false); setTagInput(""); }} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={addTask} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Create Task</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Edit Task</h2>
            <div className="space-y-3">
              <input
                type="text"
                value={editingTask.title}
                onChange={(e) => setEditingTask((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <textarea
                value={editingTask.description}
                onChange={(e) => setEditingTask((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 h-20 resize-none"
              />
              <div className="flex gap-3">
                <select
                  value={editingTask.priority}
                  onChange={(e) => setEditingTask((p) => ({ ...p, priority: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <select
                  value={editingTask.column}
                  onChange={(e) => setEditingTask((p) => ({ ...p, column: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  {Object.entries(COLUMN_NAMES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <input
                type="date"
                value={editingTask.dueDate}
                onChange={(e) => setEditingTask((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <textarea
                placeholder="Notes..."
                value={editingTask.notes}
                onChange={(e) => setEditingTask((p) => ({ ...p, notes: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 h-16 resize-none"
              />
              <div>
                <div className="flex gap-2 mb-1">
                  <input
                    type="text"
                    placeholder="Add tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTagToTask(setEditingTask, editingTask.tags)}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <button onClick={() => addTagToTask(setEditingTask, editingTask.tags)} className="px-3 py-2 bg-slate-100 rounded-lg text-sm hover:bg-slate-200">Add</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {editingTask.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded flex items-center gap-1">
                      {tag}
                      <button onClick={() => setEditingTask((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }))} className="hover:text-red-500">&times;</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-between mt-5">
              <button onClick={() => deleteTask(editingTask.id)} className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg">Delete</button>
              <div className="flex gap-2">
                <button onClick={() => { setEditingTask(null); setTagInput(""); }} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                <button onClick={() => updateTask(editingTask)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="max-w-full mx-auto mt-4 text-center text-xs text-slate-400">
        Ease Task Board &middot; Drag cards between columns or use arrow buttons &middot; Click any card to edit
      </div>
    </div>
  );
}