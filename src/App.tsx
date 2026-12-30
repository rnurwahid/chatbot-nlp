import { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  FileCode2,
  FileJson,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { ChatbotTab } from './components/ChatbotTab';
import { GuideTab } from './components/GuideTab';
import { IntentsEditorTab } from './components/IntentsEditorTab';
import { ModelDrawer } from './components/ModelDrawer';
import { NotebookTab } from './components/NotebookTab';
import { DEFAULT_RESEARCH_INTENTS, validateIntentsJson } from './data/intents';
import type { ChatMessage, IntentsDataset, ModelConfig, TrainedMlpModel } from './types/nlp';
import { DEFAULT_MODEL_CONFIG, predictIntent, trainMlpModel } from './utils/nlpEngine';
import { generateColabNotebook, triggerFileDownload } from './utils/notebookGenerator';

type ActiveTab = 'chatbot' | 'intents' | 'notebook' | 'guide';

interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

const STORAGE_DATASET_KEY = 'kampusnlp_penelitian_v6';
const STORAGE_CONFIG_KEY = 'kampusnlp_config_v6';
const STORAGE_THREADS_KEY = 'kampusnlp_threads_v3';

function createEmptyThread(): ChatThread {
  return {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Obrolan Baru',
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadInitialDataset(): IntentsDataset {
  try {
    const saved = localStorage.getItem(STORAGE_DATASET_KEY);
    if (!saved) return DEFAULT_RESEARCH_INTENTS;
    const check = validateIntentsJson(saved);
    return check.valid && check.dataset ? check.dataset : DEFAULT_RESEARCH_INTENTS;
  } catch {
    return DEFAULT_RESEARCH_INTENTS;
  }
}

function loadInitialConfig(): ModelConfig {
  try {
    const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!saved) return DEFAULT_MODEL_CONFIG;
    const parsed = JSON.parse(saved) as Partial<ModelConfig>;
    return {
      ...DEFAULT_MODEL_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_MODEL_CONFIG;
  }
}

function loadInitialThreads(): ChatThread[] {
  try {
    const saved = localStorage.getItem(STORAGE_THREADS_KEY);
    if (!saved) return [createEmptyThread()];
    const parsed = JSON.parse(saved) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const valid = parsed.filter(
        (item): item is ChatThread =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as ChatThread).id === 'string' &&
          typeof (item as ChatThread).title === 'string' &&
          Array.isArray((item as ChatThread).messages)
      );
      if (valid.length > 0) return valid;
    }
    return [createEmptyThread()];
  } catch {
    return [createEmptyThread()];
  }
}

function makeThreadTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 34 ? `${clean.slice(0, 34).trimEnd()}…` : clean;
}

const WORKSPACE_NAV: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: 'chatbot', label: 'Chat Agen', icon: MessageSquare },
  { id: 'intents', label: 'Intents JSON', icon: FileJson },
  { id: 'notebook', label: 'Notebook Colab', icon: FileCode2 },
  { id: 'guide', label: 'Panduan', icon: BookOpen },
];

const VIEW_TITLES: Record<ActiveTab, string> = {
  chatbot: 'KampusNLP',
  intents: 'Intents JSON',
  notebook: 'Notebook Colab',
  guide: 'Panduan',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chatbot');
  const [dataset, setDataset] = useState<IntentsDataset>(loadInitialDataset);
  const [config, setConfig] = useState<ModelConfig>(loadInitialConfig);
  const [model, setModel] = useState<TrainedMlpModel>(() =>
    trainMlpModel(loadInitialDataset(), loadInitialConfig())
  );
  const [isTraining, setIsTraining] = useState(false);
  const [datasetDirty, setDatasetDirty] = useState(false);
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false);

  const [threads, setThreads] = useState<ChatThread[]>(loadInitialThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => {
    const initial = loadInitialThreads();
    return initial[0].id;
  });
  const [msgCounter, setMsgCounter] = useState(1);

  const [sidebarOpenDesktop, setSidebarOpenDesktop] = useState(true);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DATASET_KEY, JSON.stringify(dataset));
    } catch {
      // Ignore storage quota errors
    }
  }, [dataset]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads));
    } catch {
      // Ignore storage quota errors
    }
  }, [threads]);

  const handleRetrain = (nextDataset: IntentsDataset = dataset, nextConfig: ModelConfig = config) => {
    setIsTraining(true);
    window.setTimeout(() => {
      const trained = trainMlpModel(nextDataset, nextConfig);
      setModel(trained);
      setDatasetDirty(false);
      setIsTraining(false);
    }, 30);
  };

  const handleConfigChange = (next: ModelConfig) => {
    setConfig(next);
    if (
      next.featureMode === config.featureMode &&
      next.epochs === config.epochs &&
      next.hiddenUnits1 === config.hiddenUnits1 &&
      next.learningRate === config.learningRate
    ) {
      setModel((prev) => ({
        ...prev,
        config: { ...prev.config, confidenceThreshold: next.confidenceThreshold },
      }));
    }
  };

  const handleUpdateDataset = (next: IntentsDataset) => {
    setDataset(next);
    setDatasetDirty(true);
  };

  const handleResetDataset = () => {
    setDataset(DEFAULT_RESEARCH_INTENTS);
    setDatasetDirty(true);
  };

  const handleNewChat = () => {
    const emptyExisting = threads.find((t) => t.messages.length === 0);
    if (emptyExisting) {
      setActiveThreadId(emptyExisting.id);
    } else {
      const fresh = createEmptyThread();
      setThreads((prev) => [fresh, ...prev]);
      setActiveThreadId(fresh.id);
    }
    setActiveTab('chatbot');
    setSidebarOpenMobile(false);
  };

  const handleSelectThread = (id: string) => {
    setActiveThreadId(id);
    setActiveTab('chatbot');
    setSidebarOpenMobile(false);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSendMessage = (text: string) => {
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const lastContentBot = [...activeThread.messages]
      .reverse()
      .find(
        (m) =>
          m.role === 'bot' &&
          m.prediction &&
          !m.prediction.isFallback &&
          m.prediction.predictedTag !== 'sapaan' &&
          m.prediction.predictedTag !== 'terima_kasih_pamit'
      );
    const previousTag = lastContentBot?.prediction?.predictedTag;
    const prediction = predictIntent(model, text, msgCounter, previousTag);
    const userMsg: ChatMessage = {
      id: `u-${msgCounter}-${Date.now()}`,
      role: 'user',
      text,
      timestamp: now,
    };
    const botMsg: ChatMessage = {
      id: `b-${msgCounter}-${Date.now()}`,
      role: 'bot',
      text: prediction.response,
      timestamp: now,
      prediction,
    };

    setMsgCounter((c) => c + 1);
    setThreads((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== activeThread.id) return t;
        const isFirst = t.messages.length === 0;
        return {
          ...t,
          title: isFirst ? makeThreadTitle(text) : t.title,
          messages: [...t.messages, userMsg, botMsg],
          updatedAt: Date.now(),
        };
      });
      return [...updated].sort((a, b) => b.updatedAt - a.updatedAt);
    });
    setActiveTab('chatbot');
  };

  const handleDownloadNotebook = () => {
    const notebook = generateColabNotebook(dataset, config);
    triggerFileDownload(
      'agentic_campus_penelitian_dl.ipynb',
      JSON.stringify(notebook, null, 2),
      'application/x-ipynb+json;charset=utf-8'
    );
  };

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpenMobile((v) => !v);
    } else {
      setSidebarOpenDesktop((v) => !v);
    }
  };

  const historyThreads = threads.filter((t) => t.messages.length > 0);

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col">
      {/* Brand Row */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            setActiveTab('chatbot');
            setSidebarOpenMobile(false);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className="h-7 w-7 rounded-full bg-gradient-to-br from-orange-500 via-sky-500 to-emerald-500 ring-1 ring-white/25 shadow-sm shrink-0"
          />
          <span className="text-[15px] font-bold tracking-tight text-white">KampusNLP</span>
        </button>

        <button
          type="button"
          onClick={() => (isMobile ? setSidebarOpenMobile(false) : setSidebarOpenDesktop(false))}
          aria-label="Tutup bilah samping"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Primary Action: New Chat */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/14 hover:border-orange-400/40 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-orange-400 shrink-0" aria-hidden="true" />
          Obrolan Baru
        </button>
      </div>

      {/* Scrollable Middle: Workspace Nav + History */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        <nav aria-label="Ruang kerja" className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            Ruang Kerja
          </p>
          {WORKSPACE_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpenMobile(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/35'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-sky-300' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            Riwayat Obrolan
          </p>
          {historyThreads.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-slate-400 leading-relaxed">
              Belum ada percakapan tersimpan.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {historyThreads.map((thread) => {
                const isActive = activeTab === 'chatbot' && thread.id === activeThread.id;
                return (
                  <li key={thread.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSelectThread(thread.id)}
                      className={`flex-1 min-w-0 rounded-xl px-2.5 py-2 text-left text-[13px] truncate transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white/12 font-medium text-white ring-1 ring-white/20'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {thread.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteThread(thread.id)}
                      aria-label={`Hapus obrolan ${thread.title}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-300 focus:opacity-100 transition-all cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Sidebar Footer: Compact Notebook Download */}
      <div className="shrink-0 border-t border-white/10 p-3 space-y-2">
        <button
          type="button"
          onClick={handleDownloadNotebook}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 via-sky-600 to-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-slate-950/35 ring-1 ring-white/15 hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          Unduh .ipynb Colab
        </button>
        <p className="text-center text-[11px] text-slate-400 tabular-nums">
          Penelitian · {dataset.intents.length} intent
        </p>
      </div>
    </div>
  );

  return (
    <div className="h-dvh flex overflow-hidden text-slate-100">
      {/* Desktop Collapsible Frosted Sidebar */}
      {sidebarOpenDesktop && (
        <aside
          aria-label="Bilah samping navigasi"
          className="hidden lg:flex w-[268px] shrink-0 flex-col glass-sidebar"
        >
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpenMobile && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setSidebarOpenMobile(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[3px] cursor-pointer"
          />
          <aside className="relative z-10 flex w-[280px] max-w-[85vw] flex-col glass-sidebar shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Full-Height Stage */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        {/* Minimal Frosted Top Header */}
        <header className="h-14 shrink-0 flex items-center justify-between gap-3 px-3 sm:px-5 border-b border-white/10 bg-slate-950/35 backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleToggleSidebar}
              aria-label={sidebarOpenDesktop ? 'Buka atau tutup bilah samping' : 'Buka bilah samping'}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer ${
                sidebarOpenDesktop ? 'lg:hidden' : ''
              }`}
            >
              <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            {activeTab === 'chatbot' ? (
              <span className="text-[15px] sm:text-base font-semibold tracking-tight text-white truncate">
                {VIEW_TITLES[activeTab]}
              </span>
            ) : (
              <h1 className="text-[15px] sm:text-base font-semibold tracking-tight text-white truncate">
                {VIEW_TITLES[activeTab]}
              </h1>
            )}
            {activeTab === 'chatbot' && (
              <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
                Agentic Campus · Penelitian
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setModelDrawerOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs sm:text-[13px] font-medium text-slate-100 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span>Model ML</span>
              {datasetDirty && (
                <span
                  title="Dataset berubah, latih ulang model"
                  className="ml-0.5 text-[11px] font-semibold text-orange-400"
                >
                  •
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadNotebook}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-sky-600/90 border border-sky-400/30 px-3 py-1.5 text-xs sm:text-[13px] font-medium text-white shadow-sm hover:bg-sky-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Unduh .ipynb
            </button>
          </div>
        </header>

        {/* Main View Area */}
        {activeTab === 'chatbot' ? (
          <main className="flex flex-1 flex-col min-h-0">
            <ChatbotTab
              model={model}
              messages={activeThread.messages}
              isTraining={isTraining}
              datasetDirty={datasetDirty}
              onRetrain={() => handleRetrain(dataset, config)}
              onSendMessage={handleSendMessage}
            />
          </main>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
            <div className="mx-auto w-full max-w-[1160px] pb-8">
              {activeTab === 'intents' && (
                <IntentsEditorTab
                  dataset={dataset}
                  onUpdateDataset={handleUpdateDataset}
                  onResetDataset={handleResetDataset}
                />
              )}
              {activeTab === 'notebook' && (
                <NotebookTab dataset={dataset} config={config} />
              )}
              {activeTab === 'guide' && (
                <GuideTab dataset={dataset} config={config} />
              )}
            </div>
          </main>
        )}
      </div>

      {/* Slide-Over Model Controls & Metrics Drawer */}
      <ModelDrawer
        open={modelDrawerOpen}
        model={model}
        config={config}
        isTraining={isTraining}
        datasetDirty={datasetDirty}
        onClose={() => setModelDrawerOpen(false)}
        onConfigChange={handleConfigChange}
        onRetrain={() => handleRetrain(dataset, config)}
      />
    </div>
  );
}
