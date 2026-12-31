import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  ArrowUpFromLine,
  BookOpen,
  Bookmark,
  Braces,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  FolderOpen,
  GitFork as Github,
  Heart,
  LayoutGrid,
  List,
  Menu,
  MessageSquareQuote,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  defaultSourceText,
  revisions,
  sourceRecords,
  starterPrompts,
} from "./prompts";
import {
  emptyLibraryState,
  fillVariables,
  filterPrompts,
  getVariables,
  loadLibraryState,
  mergeLibraryState,
  isPrompt,
  parseLibraryImport,
  saveLibraryState,
} from "./library";
import type { Category, LibraryState, Prompt } from "./types";
import { theoSourceNote } from "./theo-prompts";

const categories: {
  id: Category;
  title: string;
  icon: LucideIcon;
  tone: string;
}[] = [
  { id: "writing", title: "文字与创作", icon: SquarePen, tone: "rose" },
  { id: "work", title: "工作与效率", icon: FolderOpen, tone: "amber" },
  { id: "study", title: "学习与思考", icon: BookOpen, tone: "blue" },
  { id: "coding", title: "编程与产品", icon: Code2, tone: "green" },
  { id: "life", title: "日常与生活", icon: Heart, tone: "violet" },
  { id: "custom", title: "我的创作", icon: FileText, tone: "gray" },
];
const categoryOf = (id: Category) =>
  categories.find((item) => item.id === id) ?? categories[5];

function IconButton({
  label,
  children,
  active,
  className = "",
  ...props
}: {
  label: string;
  children: ReactNode;
  active?: boolean;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button
      type="button"
      className={`icon-button ${active ? "is-active" : ""} ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}

function Modal({
  children,
  title,
  onClose,
  className = "",
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onClose={onClose}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-surface">{children}</div>
    </dialog>
  );
}

function PromptCard({
  prompt,
  favorite,
  edited,
  list,
  onFavorite,
  onCopy,
  onOpen,
}: {
  prompt: Prompt;
  favorite: boolean;
  edited: boolean;
  list: boolean;
  onFavorite: () => void;
  onCopy: () => void;
  onOpen: () => void;
}) {
  const category = categoryOf(prompt.category);
  const Icon = category.icon;
  return (
    <article className={`prompt-card ${list ? "is-list" : ""}`}>
      <div className="card-top">
        <span className={`prompt-icon ${category.tone}`}>
          <Icon size={20} strokeWidth={1.7} />
        </span>
        <span className="card-category">{category.title}</span>
        <IconButton
          label={favorite ? `取消收藏 ${prompt.title}` : `收藏 ${prompt.title}`}
          active={favorite}
          onClick={onFavorite}
          aria-pressed={favorite}
        >
          <Bookmark size={17} fill={favorite ? "currentColor" : "none"} />
        </IconButton>
      </div>
      <button className="card-content" onClick={onOpen}>
        <h3>
          {prompt.title}
          {edited && <span className="edited-dot" title="有本地修改" />}
        </h3>
        <p>{prompt.description}</p>
        <div className="prompt-preview">{prompt.text}</div>
      </button>
      <div className="card-tags">
        {prompt.tags.slice(0, 3).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <div className="card-bottom">
        <span className="card-source">
          {prompt.sourceHref ? (
            <img
              src={`./assets/${prompt.sourceName === "Fabric" ? "fabric" : "prompts"}.png`}
              alt=""
            />
          ) : (
            <SquarePen size={14} />
          )}
          {prompt.sourceName}
        </span>
        <IconButton label={`复制 ${prompt.title}`} onClick={onCopy}>
          <Copy size={15} />
        </IconButton>
        <button className="use-button" onClick={onOpen}>
          使用 <ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  );
}

function Editor({
  prompt,
  savedText,
  favorite,
  onChange,
  onClose,
  onFavorite,
  onCopy,
  onDuplicate,
  onDelete,
}: {
  prompt: Prompt;
  savedText: string;
  favorite: boolean;
  onChange: (text: string) => void;
  onClose: () => void;
  onFavorite: () => void;
  onCopy: (text: string) => void;
  onDuplicate: (text: string) => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<"edit" | "fill" | "source">("edit");
  const [language, setLanguage] = useState<"adapted" | "original">("adapted");
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const variables = getVariables(savedText);
  const filled = fillVariables(savedText, values);
  const isOriginal = language === "original";
  const visibleText = isOriginal ? defaultSourceText(prompt) : savedText;
  const category = categoryOf(prompt.category);
  const Icon = category.icon;
  return (
    <Modal title={prompt.title} onClose={onClose} className="editor-dialog">
      <header className="editor-header">
        <span className={`prompt-icon ${category.tone}`}>
          <Icon size={23} />
        </span>
        <div>
          <span className="eyebrow">{category.title}</span>
          <h2>{prompt.title}</h2>
        </div>
        <IconButton label="关闭编辑器" onClick={onClose}>
          <X size={20} />
        </IconButton>
      </header>
      <div className="editor-description">{prompt.description}</div>
      <div className="editor-tabs" role="tablist" aria-label="提示词内容">
        <button
          role="tab"
          aria-selected={tab === "edit"}
          className={tab === "edit" ? "selected" : ""}
          onClick={() => setTab("edit")}
        >
          <SquarePen size={15} />
          提示词
        </button>
        <button
          role="tab"
          aria-selected={tab === "fill"}
          className={tab === "fill" ? "selected" : ""}
          onClick={() => setTab("fill")}
        >
          <Braces size={16} />
          填写变量 <span>{variables.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "source"}
          className={tab === "source" ? "selected" : ""}
          onClick={() => setTab("source")}
        >
          <Github size={15} />
          来源
        </button>
      </div>
      <div className="editor-body">
        {tab === "edit" && (
          <>
            <div className="editor-toolbar">
              <div className="segmented">
                <button
                  className={!isOriginal ? "selected" : ""}
                  onClick={() => setLanguage("adapted")}
                >
                  {prompt.sourceHref ? "中文改编" : "提示词正文"}
                </button>
                {prompt.sourceHref && (
                  <button
                    className={isOriginal ? "selected" : ""}
                    onClick={() => setLanguage("original")}
                  >
                    来源原文
                  </button>
                )}
              </div>
              {!isOriginal && (
                <IconButton
                  label="还原初始提示词"
                  disabled={savedText === prompt.text}
                  onClick={() => onChange(prompt.text)}
                >
                  <Undo2 size={16} />
                </IconButton>
              )}
            </div>
            <textarea
              className="prompt-editor"
              aria-label={isOriginal ? "来源原文" : "编辑提示词"}
              value={visibleText}
              readOnly={isOriginal}
              maxLength={200_000}
              onChange={(event) => onChange(event.target.value)}
              spellCheck={false}
            />
            <div className="editor-meta">
              <span>{visibleText.length} 字符</span>
              <span>
                {isOriginal ? (
                  "原始来源快照"
                ) : (
                  <>
                    <CheckCheck size={14} />
                    本地版本
                  </>
                )}
              </span>
            </div>
          </>
        )}
        {tab === "fill" && (
          <div className="variable-panel">
            {variables.length === 0 ? (
              <div className="inline-empty">
                <Braces size={24} />
                <p>这条提示词没有变量</p>
              </div>
            ) : (
              variables.map((variable) => (
                <label key={variable} className="field-label">
                  {variable}
                  <textarea
                    value={
                      Object.hasOwn(values, variable) ? values[variable] : ""
                    }
                    rows={2}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [variable]: event.target.value,
                      }))
                    }
                    placeholder={`输入${variable}`}
                  />
                </label>
              ))
            )}
            <div className="preview-label">
              完整提示词
              <span>
                {
                  variables.filter(
                    (name) =>
                      Object.hasOwn(values, name) && values[name].trim(),
                  ).length
                }{" "}
                / {variables.length} 已填写
              </span>
            </div>
            <pre className="filled-preview">{filled}</pre>
          </div>
        )}
        {tab === "source" && (
          <div className="source-detail">
            {prompt.sourceHref ? (
              <Github size={28} strokeWidth={1.4} />
            ) : (
              <SquarePen size={28} strokeWidth={1.4} />
            )}
            <h3>{prompt.sourceName}</h3>
            <dl>
              <div>
                <dt>原始条目</dt>
                <dd>{prompt.sourceKey || "个人创建"}</dd>
              </div>
              <div>
                <dt>贡献者</dt>
                <dd>
                  {prompt.sourceAttribution ??
                    sourceRecords[prompt.sourceKey]?.contributor ??
                    (prompt.category === "custom" ? "你" : "站内用户")}
                </dd>
              </div>
              <div>
                <dt>内容许可</dt>
                <dd>{prompt.license}</dd>
              </div>
              <div>
                <dt>当前版本</dt>
                <dd>
                  {prompt.category === "custom"
                    ? "个人版本"
                    : prompt.sourceHref
                      ? "中文改编，含场景约束调整"
                      : prompt.sourceNote
                        ? "据图片整理，含变量与执行约束"
                        : "中文原创，含变量占位"}
                </dd>
              </div>
            </dl>
            {prompt.sourceNote && <p>{prompt.sourceNote}</p>}
            {prompt.sourceHref && (
              <>
                <a
                  className="primary-button source-link"
                  href={prompt.sourceHref}
                  target="_blank"
                  rel="noreferrer"
                >
                  查看 GitHub 原文 <ExternalLink size={15} />
                </a>
                <a
                  className="text-link"
                  href="./THIRD-PARTY-NOTICES.txt"
                  target="_blank"
                  rel="noreferrer"
                >
                  第三方内容许可 <ArrowUpRight size={14} />
                </a>
              </>
            )}
          </div>
        )}
      </div>
      <footer className="editor-footer">
        <IconButton
          label={favorite ? "取消收藏" : "收藏提示词"}
          active={favorite}
          onClick={onFavorite}
        >
          <Bookmark size={18} fill={favorite ? "currentColor" : "none"} />
        </IconButton>
        {prompt.category === "custom" && (
          <IconButton
            label="删除提示词"
            onClick={() => setConfirmDelete(!confirmDelete)}
          >
            <Trash2 size={17} />
          </IconButton>
        )}
        {confirmDelete ? (
          <>
            <span className="delete-question">删除这条提示词？</span>
            <button className="danger-button" onClick={onDelete}>
              确认删除
            </button>
            <button
              className="secondary-button"
              onClick={() => setConfirmDelete(false)}
            >
              取消
            </button>
          </>
        ) : (
          <>
            <button
              className="secondary-button"
              onClick={() => onDuplicate(tab === "fill" ? filled : visibleText)}
            >
              <Plus size={15} />
              保存副本
            </button>
            <button
              className="primary-button"
              aria-label="复制提示词"
              onClick={() => onCopy(tab === "fill" ? filled : visibleText)}
            >
              <Copy size={16} />
              复制提示词
            </button>
          </>
        )}
      </footer>
    </Modal>
  );
}

function CreatePrompt({
  onCreate,
  onClose,
}: {
  onCreate: (prompt: Prompt) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!String(form.get("title")).trim() || !String(form.get("text")).trim()) {
      setError("请填写名称和提示词正文，不能只输入空格。");
      return;
    }
    onCreate({
      id: `custom-${crypto.randomUUID()}`,
      title: String(form.get("title")).trim(),
      description: String(form.get("description")).trim(),
      text: String(form.get("text")).trim(),
      category: "custom",
      tags: String(form.get("tags"))
        .split(/[,，]/)
        .map((tag) => tag.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 5),
      sourceName: "个人创建",
      sourceKey: "",
      sourceHref: null,
      license: "个人内容",
    });
  }
  return (
    <Modal title="新建提示词" onClose={onClose} className="create-dialog">
      <form onSubmit={submit}>
        <header className="modal-header">
          <div>
            <span className="eyebrow">MY COLLECTION</span>
            <h2>新建提示词</h2>
          </div>
          <IconButton label="关闭新建窗口" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </header>
        <div className="create-fields">
          <label className="field-label">
            名称
            <input
              name="title"
              required
              maxLength={60}
              placeholder="给提示词起个名字"
            />
          </label>
          <label className="field-label">
            简介
            <input
              name="description"
              maxLength={140}
              placeholder="适用的任务或场景"
            />
          </label>
          <label className="field-label">
            提示词
            <textarea
              name="text"
              required
              rows={8}
              maxLength={200_000}
              placeholder="写下你的提示词..."
            />
          </label>
          <label className="field-label">
            标签
            <input name="tags" placeholder="写作，效率，灵感" maxLength={100} />
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="editor-footer">
          <button type="button" className="secondary-button" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="primary-button">
            <Check size={16} />
            保存提示词
          </button>
        </footer>
      </form>
    </Modal>
  );
}

/** Searchable prompt workspace. User changes are stored only in this browser. */
export function App() {
  const [initialLoad] = useState(() => {
    try {
      return { state: loadLibraryState(window.localStorage), error: false };
    } catch {
      return { state: emptyLibraryState, error: true };
    }
  });
  const [state, setState] = useState<LibraryState>(initialLoad.state);
  const [recoveryMode, setRecoveryMode] = useState(initialLoad.error);
  const [view, setView] = useState("all");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState("curated");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [storageFailed, setStorageFailed] = useState(initialLoad.error);
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const prompts = useMemo(
    () => [...starterPrompts, ...state.customPrompts],
    [state.customPrompts],
  );
  const selected = prompts.find((prompt) => prompt.id === selectedId);

  useEffect(() => {
    if (recoveryMode) return;
    try {
      saveLibraryState(window.localStorage, state);
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }, [state, recoveryMode]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
  const filtered = useMemo(() => {
    const result = filterPrompts(
      prompts.map((prompt) => ({
        ...prompt,
        text: state.overrides[prompt.id] ?? prompt.text,
      })),
      query,
      view === "sources" ? "all" : view,
      state.favorites,
    ).filter((prompt) => source === "all" || prompt.sourceName === source);
    return sort === "title"
      ? [...result].sort((a, b) => a.title.localeCompare(b.title, "zh-CN"))
      : result;
  }, [prompts, query, view, state.favorites, state.overrides, source, sort]);

  function navigate(next: string) {
    setView(next);
    setMenuOpen(false);
    setSource("all");
    setQuery("");
  }
  function toggleFavorite(id: string) {
    setState((current) => ({
      ...current,
      favorites: current.favorites.includes(id)
        ? current.favorites.filter((value) => value !== id)
        : [...current.favorites, id],
    }));
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast("已复制到剪贴板");
    } catch {
      setToast("未能写入剪贴板，请打开提示词后手动选择复制");
    }
  }
  function saveCustom(prompt: Prompt) {
    if (!isPrompt(prompt)) {
      setToast("名称、正文或标签不符合要求，请检查后再保存。");
      return;
    }
    if (state.customPrompts.length >= 500) {
      setToast("个人提示词已达 500 条，请先导出备份并整理条目。");
      return;
    }
    setState((current) => ({
      ...current,
      customPrompts: [...current.customPrompts, prompt],
    }));
    setCreating(false);
    setSelectedId(prompt.id);
    setToast("已加入我的提示词");
  }
  function exportBackup() {
    let contents = JSON.stringify({ version: 1, ...state }, null, 2);
    let message = "备份文件已导出";
    if (recoveryMode) {
      try {
        contents = window.localStorage.getItem("yanji-library-v1") ?? contents;
      } catch {
        message = "浏览器禁止访问旧数据，已导出当前会话内容";
      }
    }
    const blob = new Blob([contents], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `yanji-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast(message);
  }
  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5_000_000)
        throw new Error("备份文件过大，请选择 5 MB 以内的文件");
      const imported = parseLibraryImport(await file.text());
      setState(mergeLibraryState(state, imported));
      setRecoveryMode(false);
      setToast("备份已导入");
    } catch (error) {
      setToast(
        error instanceof SyntaxError
          ? "无法读取备份文件，请确认它来自言集提示词库。"
          : error instanceof Error
            ? error.message
            : "无法读取备份文件",
      );
    }
    event.target.value = "";
  }
  const title =
    view === "all"
      ? "提示词广场"
      : view === "favorites"
        ? "我的收藏"
        : view === "sources"
          ? "收录来源"
          : categoryOf(view as Category).title;
  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-scrim"
          aria-label="关闭导航"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            navigate("all");
          }}
        >
          <span className="brand-mark">
            <MessageSquareQuote size={24} strokeWidth={1.7} />
          </span>
          <span>
            言集<span className="brand-english">PROMPT LIBRARY</span>
          </span>
        </a>
        <div className="workspace-label">
          <span className="workspace-avatar">Y</span>
          <div>
            个人工作空间<small>Personal workspace</small>
          </div>
        </div>
        <nav aria-label="主导航">
          <span className="nav-heading">提示词库</span>
          <button
            className={`nav-item ${view === "all" ? "active" : ""}`}
            onClick={() => navigate("all")}
          >
            <LayoutGrid size={18} />
            全部提示词<span>{prompts.length}</span>
          </button>
          <button
            className={`nav-item ${view === "favorites" ? "active" : ""}`}
            onClick={() => navigate("favorites")}
          >
            <Bookmark size={18} />
            我的收藏
            <span>
              {
                state.favorites.filter((id) =>
                  prompts.some((prompt) => prompt.id === id),
                ).length
              }
            </span>
          </button>
          <button
            className={`nav-item ${view === "custom" ? "active" : ""}`}
            onClick={() => navigate("custom")}
          >
            <SquarePen size={18} />
            我的提示词<span>{state.customPrompts.length}</span>
          </button>
          <span className="nav-heading category-heading">按场景浏览</span>
          {categories
            .filter((item) => item.id !== "custom")
            .map(({ id, title: name, icon: Icon }) => (
              <button
                key={id}
                className={`nav-item ${view === id ? "active" : ""}`}
                onClick={() => navigate(id)}
              >
                <Icon size={17} />
                {name}
                <span>
                  {prompts.filter((prompt) => prompt.category === id).length}
                </span>
              </button>
            ))}
          <span className="nav-heading category-heading">发现</span>
          <button
            className={`nav-item ${view === "sources" ? "active" : ""}`}
            onClick={() => navigate("sources")}
          >
            <Github size={18} />
            收录来源
            <ArrowUpRight size={14} />
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-status">
            <ShieldCheck size={17} />
            <div>
              {storageFailed ? "本地保存失败" : "属于你的提示词空间"}
              <small>
                {storageFailed
                  ? "请导出备份，避免内容丢失"
                  : "仅存于当前浏览器"}
              </small>
            </div>
          </div>
          <div className="sidebar-tools">
            <IconButton
              label="导入备份"
              onClick={() => importRef.current?.click()}
            >
              <ArrowUpFromLine size={17} />
            </IconButton>
            <IconButton label="导出备份" onClick={exportBackup}>
              <ArrowDownToLine size={17} />
            </IconButton>
            <span>言集 · 2026</span>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <IconButton
            label="打开导航"
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </IconButton>
          <div className="breadcrumb">
            <span>个人空间</span>
            <ChevronRight size={13} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="save-state">
              <span
                className={storageFailed ? "status-dot error" : "status-dot"}
              />
              {storageFailed ? "保存失败" : "本地存储"}
            </span>
            <span className="profile-avatar">Y</span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <span className="eyebrow">PROMPT LIBRARY</span>
              <h1>
                {view === "all" ? "言集提示词库" : title}
                <span className="heading-dot">.</span>
              </h1>
              <p>
                {view === "favorites"
                  ? "值得再用一次的好想法。"
                  : view === "custom"
                    ? "让每一次灵感，都有自己的版本。"
                    : view === "sources"
                      ? "每一条灵感，都有迹可循。"
                      : "写作、思考、创造，从一句好问题开始。"}
              </p>
            </div>
            <button
              className="primary-button new-prompt"
              onClick={() => setCreating(true)}
            >
              <Plus size={17} />
              新建提示词
            </button>
          </div>
          {storageFailed && (
            <div className="storage-warning" role="alert">
              {recoveryMode
                ? "旧数据无法读取，原始数据未被覆盖。请导出原始备份，再导入有效备份。"
                : "浏览器未能保存改动。请导出备份后检查浏览器存储设置。"}
              <button onClick={exportBackup}>导出备份</button>
            </div>
          )}
          {view === "sources" ? (
            <section className="sources-page">
              <div className="section-label">
                <Github size={16} />
                收录来源<span>2 个开源项目 · 原创与图片整理</span>
              </div>
              {[
                {
                  key: "prompts",
                  title: "prompts.chat",
                  owner: "f / prompts.chat",
                  license: "CC0 1.0 Universal",
                  text: "日常角色与任务提示词，保留原文及贡献者信息。",
                  url: "https://github.com/f/prompts.chat",
                  count: starterPrompts.filter(
                    (prompt) => prompt.sourceName === "prompts.chat",
                  ).length,
                  revision: revisions.prompts,
                },
                {
                  key: "fabric",
                  title: "Fabric",
                  owner: "danielmiessler / fabric",
                  license: "MIT License",
                  text: "面向具体任务的结构化模式，收录摘要、写作、洞见和代码解释。",
                  url: "https://github.com/danielmiessler/fabric",
                  count: starterPrompts.filter(
                    (prompt) => prompt.sourceName === "Fabric",
                  ).length,
                  revision: revisions.fabric,
                },
              ].map((item) => (
                <article className="source-row" key={item.key}>
                  <img
                    src={`./assets/${item.key}.png`}
                    alt={`${item.title} 作者头像`}
                  />
                  <div>
                    <h2>
                      {item.title}
                      <span>{item.count} 条</span>
                    </h2>
                    <p>{item.text}</p>
                    <div className="source-facts">
                      <span>{item.owner}</span>
                      <span>{item.license}</span>
                      <code>{item.revision.slice(0, 8)}</code>
                    </div>
                  </div>
                  <a
                    href={item.url}
                    className="icon-button"
                    title={`打开 ${item.title} 仓库`}
                    aria-label={`打开 ${item.title} 仓库`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ArrowUpRight size={20} />
                  </a>
                </article>
              ))}
              <article className="source-row">
                <span className="source-badge" aria-hidden="true">
                  <SquarePen size={19} strokeWidth={1.7} />
                </span>
                <div>
                  <h2>
                    用户提供
                    <span>
                      {
                        starterPrompts.filter(
                          (prompt) => prompt.sourceName === "用户提供",
                        ).length
                      }{" "}
                      条
                    </span>
                  </h2>
                  <p>
                    由站内用户提供的中文原创提示词，保留原文意图并补充可复用变量。
                  </p>
                  <div className="source-facts">
                    <span>站内收录</span>
                    <span>站内原创</span>
                    <span>中文原创</span>
                  </div>
                </div>
                <IconButton
                  label="查看用户提供的提示词"
                  onClick={() => {
                    setView("all");
                    setQuery("");
                    setSource("用户提供");
                  }}
                >
                  <ArrowUpRight size={20} />
                </IconButton>
              </article>
              <article className="source-row">
                <span className="source-badge" aria-hidden="true">
                  <FileText size={19} strokeWidth={1.7} />
                </span>
                <div>
                  <h2>
                    Theo 代码库提速手册<span>11 条</span>
                  </h2>
                  <p>{theoSourceNote}</p>
                  <div className="source-facts">
                    <span>用户提供图片</span>
                    <span>Theo · @0xJackk</span>
                    <span>1 条总指南 + 10 条分步提示词</span>
                  </div>
                </div>
                <IconButton
                  label="查看图片整理的提示词"
                  onClick={() => {
                    setView("all");
                    setQuery("");
                    setSource("图片整理");
                  }}
                >
                  <ArrowUpRight size={20} />
                </IconButton>
              </article>
              <a
                className="text-link notices-link"
                href="./THIRD-PARTY-NOTICES.txt"
                target="_blank"
                rel="noreferrer"
              >
                <FileText size={15} />
                完整第三方许可 <ExternalLink size={13} />
              </a>
            </section>
          ) : (
            <>
              {view === "all" && !query && (
                <section className="collections" aria-label="场景选集">
                  <button
                    className="collection collection-work"
                    onClick={() => navigate("work")}
                  >
                    <span className="collection-caption">GET THINGS DONE</span>
                    <span className="collection-title">
                      把工作，做得从容 <ArrowUpRight size={18} />
                    </span>
                    <span className="collection-note">
                      工作与效率{" "}
                      <span>
                        ·{" "}
                        {
                          starterPrompts.filter(
                            (item) => item.category === "work",
                          ).length
                        }{" "}
                        条精选
                      </span>
                    </span>
                    <FolderOpen
                      className="collection-art"
                      size={58}
                      strokeWidth={1}
                    />
                  </button>
                  <button
                    className="collection collection-writing"
                    onClick={() => navigate("writing")}
                  >
                    <span className="collection-caption">FIND YOUR WORDS</span>
                    <span className="collection-title">
                      好文字，不止一种写法 <ArrowUpRight size={18} />
                    </span>
                    <span className="collection-note">
                      文字与创作 <span>· 6 条精选</span>
                    </span>
                    <SquarePen
                      className="collection-art"
                      size={56}
                      strokeWidth={1}
                    />
                  </button>
                  <button
                    className="collection collection-study"
                    onClick={() => navigate("study")}
                  >
                    <span className="collection-caption">STAY CURIOUS</span>
                    <span className="collection-title">
                      把知识，读得更深 <ArrowUpRight size={18} />
                    </span>
                    <span className="collection-note">
                      学习与思考 <span>· 5 条精选</span>
                    </span>
                    <BookOpen
                      className="collection-art"
                      size={58}
                      strokeWidth={1}
                    />
                  </button>
                </section>
              )}
              <section className="library-section" aria-label="提示词列表">
                <div className="library-title">
                  <h2>
                    {view === "all" ? "全部提示词" : title}
                    <span>{filtered.length}</span>
                  </h2>
                  <span className="curation-note">
                    <ShieldCheck size={14} />
                    开源与原创精选
                  </span>
                </div>
                <div className="filter-toolbar">
                  <label className="search-box">
                    <Search size={18} />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="搜索提示词、场景或关键词..."
                      aria-label="搜索提示词"
                    />
                    {query ? (
                      <IconButton label="清空搜索" onClick={() => setQuery("")}>
                        <X size={15} />
                      </IconButton>
                    ) : (
                      <kbd>Ctrl K</kbd>
                    )}
                  </label>
                  <div className="toolbar-filters">
                    <div className="select-wrap">
                      <SlidersHorizontal size={15} />
                      <select
                        aria-label="筛选来源"
                        value={source}
                        onChange={(event) => setSource(event.target.value)}
                      >
                        <option value="all">全部来源</option>
                        <option value="prompts.chat">prompts.chat</option>
                        <option value="Fabric">Fabric</option>
                        <option value="用户提供">用户提供</option>
                        <option value="图片整理">图片整理</option>
                        {state.customPrompts.length > 0 && (
                          <option value="个人创建">个人创建</option>
                        )}
                      </select>
                      <ChevronDown size={12} />
                    </div>
                    <div className="select-wrap sort-select">
                      <select
                        aria-label="排序方式"
                        value={sort}
                        onChange={(event) => setSort(event.target.value)}
                      >
                        <option value="curated">精选顺序</option>
                        <option value="title">标题顺序</option>
                      </select>
                      <ChevronDown size={12} />
                    </div>
                    <div className="view-switch">
                      <IconButton
                        label="网格视图"
                        active={layout === "grid"}
                        onClick={() => setLayout("grid")}
                        aria-pressed={layout === "grid"}
                      >
                        <LayoutGrid size={16} />
                      </IconButton>
                      <IconButton
                        label="列表视图"
                        active={layout === "list"}
                        onClick={() => setLayout("list")}
                        aria-pressed={layout === "list"}
                      >
                        <List size={18} />
                      </IconButton>
                    </div>
                  </div>
                </div>
                {view === "all" && (
                  <div
                    className="category-tabs"
                    role="tablist"
                    aria-label="场景分类"
                  >
                    <button
                      role="tab"
                      aria-selected
                      className="selected"
                      onClick={() => navigate("all")}
                    >
                      全部场景
                    </button>
                    {categories
                      .filter((category) => category.id !== "custom")
                      .map((category) => (
                        <button
                          role="tab"
                          aria-selected={false}
                          onClick={() => navigate(category.id)}
                          key={category.id}
                        >
                          {category.title}
                        </button>
                      ))}
                  </div>
                )}
                {filtered.length ? (
                  <div
                    className={`prompt-grid ${layout === "list" ? "list-layout" : ""}`}
                  >
                    {filtered.map((prompt) => (
                      <PromptCard
                        key={prompt.id}
                        prompt={{
                          ...prompt,
                          text: state.overrides[prompt.id] ?? prompt.text,
                        }}
                        favorite={state.favorites.includes(prompt.id)}
                        edited={Boolean(
                          state.overrides[prompt.id] &&
                          state.overrides[prompt.id] !== prompt.text,
                        )}
                        list={layout === "list"}
                        onFavorite={() => toggleFavorite(prompt.id)}
                        onCopy={() =>
                          void copy(state.overrides[prompt.id] ?? prompt.text)
                        }
                        onOpen={() => setSelectedId(prompt.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span>
                      <Search size={29} strokeWidth={1.4} />
                    </span>
                    <h3>
                      {query
                        ? "没有找到相关提示词"
                        : view === "favorites"
                          ? "收藏夹还是空的"
                          : "这里还没有提示词"}
                    </h3>
                    <p>
                      {query
                        ? `“${query}”`
                        : view === "favorites"
                          ? "留给下一条值得收藏的灵感。"
                          : "你的第一条灵感，值得被记下来。"}
                    </p>
                    <button
                      className="secondary-button"
                      onClick={() =>
                        query || source !== "all"
                          ? (setQuery(""), setSource("all"))
                          : view === "custom"
                            ? setCreating(true)
                            : navigate("all")
                      }
                    >
                      {query || source !== "all"
                        ? "清除筛选"
                        : view === "custom"
                          ? "新建提示词"
                          : "浏览提示词"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}
                <footer className="library-footer">
                  <span>
                    {filtered.length} 条提示词 <span>·</span>{" "}
                    有出处的灵感，才值得收藏
                  </span>
                  <button onClick={() => navigate("sources")}>
                    <Github size={14} />
                    收录来源 <ArrowUpRight size={13} />
                  </button>
                </footer>
              </section>
            </>
          )}
        </main>
      </div>
      <input
        ref={importRef}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        aria-label="导入提示词备份文件"
        onChange={(event) => void importBackup(event)}
      />
      {selected && (
        <Editor
          key={selected.id}
          prompt={selected}
          savedText={state.overrides[selected.id] ?? selected.text}
          favorite={state.favorites.includes(selected.id)}
          onClose={() => setSelectedId(null)}
          onFavorite={() => toggleFavorite(selected.id)}
          onCopy={(text) => void copy(text)}
          onChange={(text) =>
            setState((current) => ({
              ...current,
              overrides: { ...current.overrides, [selected.id]: text },
            }))
          }
          onDuplicate={(text) =>
            saveCustom({
              ...selected,
              id: `custom-${crypto.randomUUID()}`,
              title: `${selected.title.slice(0, 100)} · 我的版本`,
              category: "custom",
              text,
            })
          }
          onDelete={() => {
            setState((current) => ({
              ...current,
              customPrompts: current.customPrompts.filter(
                (prompt) => prompt.id !== selected.id,
              ),
              favorites: current.favorites.filter((id) => id !== selected.id),
              overrides: Object.fromEntries(
                Object.entries(current.overrides).filter(
                  ([id]) => id !== selected.id,
                ),
              ),
            }));
            setSelectedId(null);
            setToast("提示词已删除");
          }}
        />
      )}
      {creating && (
        <CreatePrompt
          onCreate={saveCustom}
          onClose={() => setCreating(false)}
        />
      )}
      <div
        className={`toast ${toast ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        <Check size={16} />
        {toast}
      </div>
    </div>
  );
}
