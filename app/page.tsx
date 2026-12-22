"use client";

import {
  ChangeEvent,
  ClipboardEvent,
  CSSProperties,
  FormEvent,
  MouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getEmailDomain, normalizeEmail, ShareRole } from "@/lib/validation";

type DocumentItem = {
  id: string;
  title: string;
  content: string;
  owner_email: string;
  owner_name: string;
  updated_at: string;
  updated_by_email: string;
  updated_by_name: string;
  access_role: "owner" | ShareRole;
  shared_with: { email: string; role: ShareRole }[];
};

type WorkspaceUser = { email: string; name: string; domain: string };
type WorkspaceMember = { email: string; name: string };
type Status = "loading" | "saving" | "saved" | "error";
type ShareNotification = {
  document_id: string;
  title: string;
  owner_name: string;
  role: ShareRole;
  granted_at: string;
};
type IconName =
  | "search"
  | "plus"
  | "upload"
  | "chevron"
  | "file"
  | "shared"
  | "more"
  | "share"
  | "bold"
  | "italic"
  | "underline"
  | "bullets"
  | "numbers"
  | "heading"
  | "undo"
  | "redo"
  | "close"
  | "trash"
  | "check"
  | "external"
  | "menu"
  | "table";

const iconPaths: Record<IconName, ReactNode> = {
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 20h16" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z" /><path d="M13 3v7h7" /><path d="M8 14h8M8 18h6" /></>,
  shared: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 8v6m3-3h-6" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  share: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>,
  bold: <><path d="M6 4h7a4 4 0 0 1 0 8H6z" /><path d="M6 12h8a4 4 0 0 1 0 8H6z" /></>,
  italic: <><path d="M19 4h-9" /><path d="M14 20H5" /><path d="M15 4 9 20" /></>,
  underline: <><path d="M6 4v6a6 6 0 0 0 12 0V4" /><path d="M4 20h16" /></>,
  bullets: <><circle cx="5" cy="6" r="1" /><circle cx="5" cy="12" r="1" /><circle cx="5" cy="18" r="1" /><path d="M9 6h11M9 12h11M9 18h11" /></>,
  numbers: <><path d="M10 6h11M10 12h11M10 18h11" /><path d="M4 6h1v3M4 12h2l-2 3h2M4 18h2" /></>,
  heading: <><path d="M5 4v16M19 4v16M5 12h14" /><path d="M19 4h2M19 20h2" /></>,
  undo: <><path d="M3 7v6h6" /><path d="M5 13a8 8 0 1 0 2-7L3 10" /></>,
  redo: <><path d="M21 7v6h-6" /><path d="M19 13a8 8 0 1 1-2-7l4 4" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  external: <><path d="M14 3h7v7" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  table: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16M15 4v16" /></>,
};

function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

function initialsFor(email: string): string {
  const parts = email.split("@")[0].split(/[._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "•";
}

function displayNameFor(email: string): string {
  return email.split("@")[0].split(/[._-]+/).filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function formatUpdated(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

async function requestJson<T>(url: string, init?: RequestInit, identityEmail?: string): Promise<T> {
  const headers = new Headers(init?.headers);
  if (identityEmail) headers.set("X-Folio-User-Email", identityEmail);
  if (init?.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, {
    ...init,
    headers,
  });
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("Could not reach the document service. Check the database setup and try again.");
  }
  if (!response.ok) {
    const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
      ? result.error
      : "Something went wrong.";
    throw new Error(message);
  }
  return result as T;
}

function Avatar({ email, large = false }: { email: string; large?: boolean }) {
  return <span className={`avatar ${large ? "avatar-large" : ""}`}>{initialsFor(email)}</span>;
}

export default function Home() {
  const [user, setUser] = useState<WorkspaceUser | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [current, setCurrent] = useState<DocumentItem | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "owned" | "shared">("all");
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [tableOpen, setTableOpen] = useState(false);
  const [tableRows, setTableRows] = useState("3");
  const [tableColumns, setTableColumns] = useState("3");
  const [tableSelected, setTableSelected] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareSuccess, setShareSuccess] = useState<{ name: string; role: ShareRole; count: number } | null>(null);
  const [shareNotifications, setShareNotifications] = useState<ShareNotification[]>([]);
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [notificationAction, setNotificationAction] = useState<"opening" | "dismissing" | "dismissing-all" | null>(null);
  const [shareDocumentIds, setShareDocumentIds] = useState<string[]>([]);
  const [shareSearch, setShareSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);
  const [shareError, setShareError] = useState("");
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState<ShareRole>("editor");
  const [sharing, setSharing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const tableSelection = useRef<Range | null>(null);
  const formattingSelection = useRef<Range | null>(null);
  const selectedTable = useRef<HTMLTableElement | null>(null);
  const lastSavedSnapshot = useRef("");
  const currentRef = useRef<DocumentItem | null>(null);
  const saveTimer = useRef<number | null>(null);
  const saveInFlight = useRef<Promise<void> | null>(null);
  const userEmail = user?.email ?? "";
  const userName = user?.name ?? "";
  const workspaceDomain = user?.domain ?? "";
  const isOwner = current?.owner_email === userEmail;
  const isEditing = current?.access_role === "owner"
    || (current?.access_role === "editor" && editingDocumentId === current.id);
  const canEdit = Boolean(isEditing);
  useLayoutEffect(() => {
    currentRef.current = current;
    const editor = editorRef.current;
    if (editor && current && editor.dataset.documentId !== current.id) {
      editor.innerHTML = current.content;
      editor.dataset.documentId = current.id;
    }
  }, [current]);
  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.querySelectorAll<HTMLTableCellElement>("td, th").forEach((cell) => {
      cell.contentEditable = String(canEdit);
    });
  }, [canEdit, current?.id]);
  useEffect(() => {
    const updateSelectedTable = () => {
      const editor = editorRef.current;
      const selection = window.getSelection();
      const node = selection?.anchorNode;
      const element = node instanceof Element ? node : node?.parentElement;
      const table = element?.closest("table");
      const nextTable = editor && table instanceof HTMLTableElement && editor.contains(table)
        ? table
        : null;
      selectedTable.current = nextTable;
      setTableSelected(Boolean(nextTable));
    };
    document.addEventListener("selectionchange", updateSelectedTable);
    return () => document.removeEventListener("selectionchange", updateSelectedTable);
  }, []);
  const visibleDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return documents.filter((document) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "owned" && document.owner_email === userEmail) ||
        (filter === "shared" && document.owner_email !== userEmail);
      return matchesFilter && document.title.toLowerCase().includes(normalizedQuery);
    });
  }, [documents, filter, query, userEmail]);
  const ownedShareDocuments = useMemo(
    () => documents.filter((document) => document.owner_email === userEmail),
    [documents, userEmail],
  );
  const matchingShareDocuments = useMemo(() => {
    const normalizedQuery = shareSearch.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return ownedShareDocuments.filter((document) => document.title.toLowerCase().includes(normalizedQuery));
  }, [ownedShareDocuments, shareSearch]);
  const selectedShareDocuments = useMemo(
    () => ownedShareDocuments.filter((document) => shareDocumentIds.includes(document.id)),
    [ownedShareDocuments, shareDocumentIds],
  );

  useEffect(() => {
    const savedEmail = window.localStorage.getItem("folio-user-email");
    if (!savedEmail) return;
    const timer = window.setTimeout(() => {
      const email = normalizeEmail(savedEmail);
      if (email) {
        setUser({
          email,
          name: displayNameFor(email),
          domain: getEmailDomain(email),
        });
      } else {
        window.localStorage.removeItem("folio-user-email");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const refreshDocuments = useCallback(async (preferredId?: string) => {
    setStatus("loading");
    setError("");
    try {
      const result = await requestJson<{ documents: DocumentItem[] }>(
        "/api/documents",
        undefined,
        userEmail,
      );
      setDocuments(result.documents);
      const next = result.documents.find((document) => document.id === preferredId)
        ?? result.documents[0]
        ?? null;
      lastSavedSnapshot.current = JSON.stringify([next?.id, next?.title, next?.content]);
      setCurrent(next);
      setStatus("saved");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not load documents.");
      setStatus("error");
    }
  }, [userEmail]);

  useEffect(() => {
    if (!userEmail) return;
    let active = true;
    const checkShareNotifications = () => {
      void requestJson<{ notifications: ShareNotification[] }>(
        "/api/share-notifications",
        undefined,
        userEmail,
      ).then((result) => {
        if (active) setShareNotifications(result.notifications);
      }).catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Could not load share notifications.");
      });
    };
    void requestJson<{ documents: DocumentItem[] }>(
      "/api/documents",
      undefined,
      userEmail,
    ).then((result) => {
      if (!active) return;
      setDocuments(result.documents);
      const next = result.documents[0] ?? null;
      lastSavedSnapshot.current = JSON.stringify([next?.id, next?.title, next?.content]);
      setCurrent(next);
      setStatus("saved");
    }).catch((issue: unknown) => {
      if (!active) return;
      setError(issue instanceof Error ? issue.message : "Could not load documents.");
      setStatus("error");
    });
    checkShareNotifications();
    const notificationTimer = window.setInterval(checkShareNotifications, 10_000);
    return () => {
      active = false;
      window.clearInterval(notificationTimer);
    };
  }, [userEmail]);

  useEffect(() => {
    if (!shareOpen || !userEmail || memberSearch.trim().length < 2) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void requestJson<{ users: WorkspaceMember[] }>(
        `/api/workspace-users?q=${encodeURIComponent(memberSearch.trim())}`,
        undefined,
        userEmail,
      ).then((result) => {
        if (active) setWorkspaceMembers(result.users);
      }).catch((issue: unknown) => {
        if (active) setShareError(issue instanceof Error ? issue.message : "Could not search this workspace.");
      });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [memberSearch, shareOpen, userEmail]);

  const updateCurrent = useCallback((updates: Partial<DocumentItem>) => {
    const id = current?.id;
    if (!id) return;
    setCurrent((existing) => existing?.id === id ? { ...existing, ...updates } : existing);
    setDocuments((items) => items.map((item) => item.id === id ? { ...item, ...updates } : item));
    setStatus("saving");
  }, [current?.id]);

  const flushCurrent = useCallback(async (): Promise<boolean> => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }

    while (true) {
      const draft = currentRef.current;
      if (!draft || (draft.access_role !== "owner" && draft.access_role !== "editor")) return true;

      const snapshot = JSON.stringify([draft.id, draft.title, draft.content]);
      if (snapshot === lastSavedSnapshot.current) return true;

      if (saveInFlight.current) {
        try {
          await saveInFlight.current;
        } catch {
          return false;
        }
        continue;
      }

      setStatus("saving");
      const pending = requestJson<{ document: Pick<DocumentItem, "updated_at" | "updated_by_email" | "updated_by_name"> }>(`/api/documents/${draft.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: draft.title, content: draft.content }),
      }, userEmail).then((result) => {
        lastSavedSnapshot.current = snapshot;
        setCurrent((existing) => existing?.id === draft.id
          ? {
            ...existing,
            updated_at: result.document.updated_at,
            updated_by_email: result.document.updated_by_email,
            updated_by_name: result.document.updated_by_name,
          }
          : existing);
        setDocuments((items) => items.map((item) => item.id === draft.id
          ? {
            ...item,
            updated_at: result.document.updated_at,
            updated_by_email: result.document.updated_by_email,
            updated_by_name: result.document.updated_by_name,
          }
          : item));

        const latest = currentRef.current;
        const latestSnapshot = JSON.stringify([latest?.id, latest?.title, latest?.content]);
        setStatus(latestSnapshot === snapshot ? "saved" : "saving");
      }).catch((issue: unknown) => {
        setError(issue instanceof Error ? issue.message : "Could not save your changes.");
        setStatus("error");
        throw issue;
      }).finally(() => {
        if (saveInFlight.current === pending) saveInFlight.current = null;
      });
      saveInFlight.current = pending;

      try {
        await pending;
      } catch {
        return false;
      }
    }
  }, [userEmail]);

  useEffect(() => {
    const id = current?.id;
    const title = current?.title;
    const content = current?.content;
    if (!id || title === undefined || content === undefined || !canEdit) return;
    const snapshot = JSON.stringify([id, title, content]);
    if (snapshot === lastSavedSnapshot.current) return;
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      void flushCurrent();
    }, 750);
    return () => {
      if (saveTimer.current !== null) {
        window.clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
    };
  }, [canEdit, current?.content, current?.id, current?.title, flushCurrent]);

  function openCreateDialog() {
    setCreateTitle("");
    setCreateError("");
    setCreateOpen(true);
  }

  async function createDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = createTitle.trim();
    if (!title) {
      setCreateError("Enter a name for your document.");
      return;
    }

    setCreateError("");
    setCreating(true);
    try {
      if (!(await flushCurrent())) {
        setCreateError("Your current document could not be saved. Try again before creating a new one.");
        return;
      }
      const result = await requestJson<{ document: Omit<DocumentItem, "owner_name" | "updated_by_name" | "access_role" | "shared_with"> }>("/api/documents", {
        method: "POST",
        body: JSON.stringify({ title, content: "" }),
      }, userEmail);
      const document: DocumentItem = {
        ...result.document,
        owner_name: userName,
        updated_by_name: userName,
        access_role: "owner",
        shared_with: [],
      };
      setDocuments((items) => [document, ...items]);
      lastSavedSnapshot.current = JSON.stringify([document.id, document.title, document.content]);
      setCurrent(document);
      setStatus("saved");
      setCreateOpen(false);
      setCreateTitle("");
    } catch (issue) {
      setCreateError(issue instanceof Error ? issue.message : "Could not create your document.");
    } finally {
      setCreating(false);
    }
  }

  async function chooseDocument(document: DocumentItem) {
    if (current?.id === document.id) return;
    if (!(await flushCurrent())) return;
    lastSavedSnapshot.current = JSON.stringify([document.id, document.title, document.content]);
    setEditingDocumentId(null);
    setCurrent(document);
    setStatus("saved");
    setError("");
  }

  function format(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) updateCurrent({ content: editorRef.current.innerHTML });
  }

  function captureFormattingSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      formattingSelection.current = range.cloneRange();
    }
  }

  function applyTextStyle(property: "font-family" | "font-size" | "color" | "background-color", value: string) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const savedRange = formattingSelection.current;
    if (selection && savedRange && editor.contains(savedRange.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !editor.contains(range.commonAncestorContainer)) return;

    const span = document.createElement("span");
    span.style.setProperty(property, value);
    span.append(range.extractContents());
    range.insertNode(span);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(span);
    nextRange.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(nextRange);
    formattingSelection.current = nextRange.cloneRange();
    updateCurrent({ content: editor.innerHTML });
  }

  function openTableDialog() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    tableSelection.current = editor && selection?.rangeCount
      ? (() => {
        const range = selection.getRangeAt(0);
        return editor.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
      })()
      : null;
    setTableRows("3");
    setTableColumns("3");
    setTableOpen(true);
  }

  function insertTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rows = Number(tableRows);
    const columns = Number(tableColumns);
    if (!Number.isInteger(rows) || rows < 1 || rows > 20) {
      setError("Choose between 1 and 20 rows.");
      return;
    }
    if (!Number.isInteger(columns) || columns < 1 || columns > 10) {
      setError("Choose between 1 and 10 columns.");
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const savedRange = tableSelection.current;
    if (selection) {
      selection.removeAllRanges();
      if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
        selection.addRange(savedRange);
      } else {
        const endRange = document.createRange();
        endRange.selectNodeContents(editor);
        endRange.collapse(false);
        selection.addRange(endRange);
      }
    }

    const tableHtml = `<table><tbody>${Array.from({ length: rows }, () => (
      `<tr>${Array.from({ length: columns }, () => "<td><br></td>").join("")}</tr>`
    )).join("")}</tbody></table><p><br></p>`;
    document.execCommand("insertHTML", false, tableHtml);
    handleEditorInput();
    tableSelection.current = null;
    setError("");
    setTableOpen(false);
  }

  function removeSelectedTable() {
    const editor = editorRef.current;
    const table = selectedTable.current;
    if (!isOwner || !editor || !table || !editor.contains(table)) return;

    const placeholder = document.createElement("p");
    placeholder.append(document.createElement("br"));
    table.replaceWith(placeholder);

    const range = document.createRange();
    range.selectNodeContents(placeholder);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    editor.focus();
    selectedTable.current = null;
    setTableSelected(false);
    handleEditorInput();
  }

  function handleEditorInput() {
    if (editorRef.current) updateCurrent({ content: editorRef.current.innerHTML });
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
  }

  async function importTextFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.(txt|md|docx)$/i.test(file.name)) {
      setError("Choose a .txt, .md, or .docx file.");
      return;
    }
    if (file.size > 1_000_000) {
      setError("Files must be smaller than 1 MB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      if (!(await flushCurrent())) return;
      const form = new FormData();
      form.append("file", file);
      const result = await requestJson<{ document: DocumentItem }>("/api/documents/import", {
        method: "POST",
        body: form,
      }, userEmail);
      await refreshDocuments(result.document.id);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not import that file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleShare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    if (shareDocumentIds.length === 0) {
      setShareError("Select at least one document to share.");
      return;
    }
    setSharing(true);
    setShareError("");
    try {
      if (!(await flushCurrent())) return;
      const result = await requestJson<{ shared_count: number }>("/api/document-shares", {
        method: "POST",
        body: JSON.stringify({
          email: shareEmail,
          role: shareRole,
          document_ids: shareDocumentIds,
        }),
      }, userEmail);
      const teammateName = displayNameFor(shareEmail);
      setShareEmail("");
      setMemberSearch("");
      setShareOpen(false);
      setShareDocumentIds([]);
      setShareSuccess({ name: teammateName, role: shareRole, count: result.shared_count });
      void refreshDocuments(current.id);
    } catch (issue) {
      setShareError(issue instanceof Error ? issue.message : "Could not share these documents.");
    } finally {
      setSharing(false);
    }
  }

  function openShareDialog() {
    if (!current || !isOwner) return;
    setShareDocumentIds([current.id]);
    setShareSearch("");
    setMemberSearch("");
    setWorkspaceMembers([]);
    setShareEmail("");
    setShareError("");
    setShareOpen(true);
  }

  async function removeShare(email: string) {
    if (!current) return;
    setError("");
    try {
      if (!(await flushCurrent())) return;
      await requestJson(
        `/api/documents/${current.id}/share?email=${encodeURIComponent(email)}`,
        { method: "DELETE" },
        userEmail,
      );
      await refreshDocuments(current.id);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not remove access.");
    }
  }

  async function deleteDocument() {
    if (!current || !isOwner) return;
    setDeleteError("");
    setDeleting(true);
    try {
      if (!(await flushCurrent())) {
        setDeleteError("Save your latest changes before deleting this document.");
        return;
      }
      const deletedId = current.id;
      await requestJson<{ success: boolean }>(`/api/documents/${deletedId}`, {
        method: "DELETE",
      }, userEmail);
      const remainingDocuments = documents.filter((document) => document.id !== deletedId);
      const next = remainingDocuments[0] ?? null;
      setDocuments(remainingDocuments);
      setCurrent(next);
      lastSavedSnapshot.current = JSON.stringify([next?.id, next?.title, next?.content]);
      setEditingDocumentId(null);
      setStatus("saved");
      setDeleteOpen(false);
      setDeleteError("");
    } catch (issue) {
      setDeleteError(issue instanceof Error ? issue.message : "Could not delete the document.");
    } finally {
      setDeleting(false);
    }
  }

  function onToolbarMouseDown(event: MouseEvent<HTMLButtonElement>) {
    captureFormattingSelection();
    event.preventDefault();
  }

  async function markShareNotificationRead(notification: ShareNotification) {
    await requestJson("/api/share-notifications", {
      method: "PATCH",
      body: JSON.stringify({ document_id: notification.document_id }),
    }, userEmail);
    setShareNotifications((items) => items.filter((item) => item.document_id !== notification.document_id));
  }

  async function viewSharedDocument(notification: ShareNotification) {
    if (notificationBusy) return;
    setNotificationBusy(true);
    setNotificationAction("opening");
    setError("");
    try {
      if (!(await flushCurrent())) return;
      const result = await requestJson<{ document: DocumentItem }>(
        `/api/documents/${notification.document_id}`,
        undefined,
        userEmail,
      );
      await markShareNotificationRead(notification);
      setCurrent(result.document);
      setDocuments((items) => [
        result.document,
        ...items.filter((item) => item.id !== result.document.id),
      ]);
      lastSavedSnapshot.current = JSON.stringify([
        result.document.id,
        result.document.title,
        result.document.content,
      ]);
      setEditingDocumentId(null);
      setFilter("all");
      setQuery("");
      setStatus("saved");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not open the shared document.");
    } finally {
      setNotificationBusy(false);
      setNotificationAction(null);
    }
  }

  async function dismissAllShareNotifications() {
    if (notificationBusy) return;
    setNotificationBusy(true);
    setNotificationAction("dismissing-all");
    setError("");
    try {
      await Promise.all(shareNotifications.map((notification) => requestJson("/api/share-notifications", {
        method: "PATCH",
        body: JSON.stringify({ document_id: notification.document_id }),
      }, userEmail)));
      setShareNotifications([]);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not dismiss share notifications.");
    } finally {
      setNotificationBusy(false);
      setNotificationAction(null);
    }
  }

  async function dismissShareNotification(notification: ShareNotification) {
    if (notificationBusy) return;
    setNotificationBusy(true);
    setNotificationAction("dismissing");
    try {
      await requestJson("/api/share-notifications", {
        method: "PATCH",
        body: JSON.stringify({ document_id: notification.document_id }),
      }, userEmail);
      setShareNotifications((items) => items.filter((item) => item.document_id !== notification.document_id));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not dismiss this share notification.");
    } finally {
      setNotificationBusy(false);
      setNotificationAction(null);
    }
  }

  async function leaveEditMode() {
    if (!(await flushCurrent())) return;
    setEditingDocumentId(null);
  }

  function enterEditMode() {
    const documentId = current?.id;
    if (!documentId) return;
    setEditingDocumentId(documentId);
    window.requestAnimationFrame(() => {
      if (currentRef.current?.id !== documentId) return;
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      const firstCell = editor.querySelector("td, th");
      if (!firstCell) return;
      const range = document.createRange();
      range.selectNodeContents(firstCell);
      range.collapse(false);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    });
  }

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const result = await requestJson<{ user: WorkspaceUser }>("/api/session", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail }),
      });
      window.localStorage.setItem("folio-user-email", result.user.email);
      setUser(result.user);
      setLoginEmail("");
    } catch (issue) {
      setLoginError(issue instanceof Error ? issue.message : "Could not open your workspace.");
    } finally {
      setLoggingIn(false);
    }
  }

  function logOut() {
    window.localStorage.removeItem("folio-user-email");
    setUser(null);
    setDocuments([]);
    setCurrent(null);
    setShareNotifications([]);
    setEditingDocumentId(null);
    setShareOpen(false);
    setShareEmail("");
    setMemberSearch("");
    setError("");
    setShareError("");
    setStatus("loading");
    setFilter("all");
  }

  const ownedCount = documents.filter((document) => document.owner_email === userEmail).length;
  const sharedCount = documents.length - ownedCount;

  if (!user) {
    return (
      <main className="signin-shell">
        <section className="signin-card" aria-labelledby="signin-heading">
          <div className="signin-brand">
            <span className="signin-brand-mark"><span /><span /><span /></span>
            <span>folio<span className="signin-brand-dot">.</span></span>
          </div>
          <span className="signin-eyebrow">YOUR COMPANY WORKSPACE</span>
          <h1 id="signin-heading">Good work starts together.</h1>
          <p className="signin-description">
            Enter your company email to open your team workspace. People with the same email domain share one private space.
          </p>
          <form className="signin-form" onSubmit={(event) => void logIn(event)}>
            <label htmlFor="company-email">Company email</label>
            <input
              id="company-email"
              type="email"
              value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
            <button className="signin-continue" type="submit" disabled={loggingIn}>
              {loggingIn ? "Opening workspace…" : "Continue with email"}
            </button>
            {loginError && <p className="signin-error" role="alert">{loginError}</p>}
          </form>
          <p className="signin-note">Email-only demo access. Your email is not verified.</p>
        </section>
      </main>
    );
  }

  return (
    <main
      className="app-shell"
      onKeyDown={(event) => {
        if (!(event.metaKey || event.ctrlKey)) return;
        if (event.key.toLowerCase() === "n") {
          event.preventDefault();
          openCreateDialog();
        }
        if (event.key.toLowerCase() === "k") {
          event.preventDefault();
          searchInput.current?.focus();
        }
      }}
    >
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /></div>
          <span className="brand-word">folio<span className="brand-dot">.</span></span>
        </div>

        <div className="sidebar-actions">
          <button className="new-doc-button" onClick={openCreateDialog}>
            <Icon name="plus" size={17} />
            <span>New document</span>
            <span className="shortcut">⌘ N</span>
          </button>
          <button className="import-button" title="Supported files: .txt, .md, .docx (max 1 MB)" onClick={() => fileInput.current?.click()} disabled={uploading}>
            <Icon name="upload" size={17} />
            <span>{uploading ? "Importing…" : "Import file (.txt/.md/.docx)"}</span>
          </button>
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => void importTextFile(event)}
          />
        </div>

        <div className="nav-section">
          <p className="section-eyebrow">YOUR SPACE</p>
          <button className={`nav-item ${filter === "all" ? "nav-active" : ""}`} onClick={() => setFilter("all")}>
            <span className="nav-icon"><Icon name="file" size={16} /></span>
            <span>All documents</span>
            <span className="nav-count">{documents.length}</span>
          </button>
          <button className={`nav-item ${filter === "owned" ? "nav-active" : ""}`} onClick={() => setFilter("owned")}>
            <span className="nav-icon"><span className="small-avatar">{initialsFor(userEmail).slice(0, 1)}</span></span>
            <span>Created by me</span>
            <span className="nav-count">{ownedCount}</span>
          </button>
          <button className={`nav-item ${filter === "shared" ? "nav-active" : ""}`} onClick={() => setFilter("shared")}>
            <span className="nav-icon"><Icon name="shared" size={16} /></span>
            <span>Shared with me</span>
            <span className="nav-count">{sharedCount}</span>
          </button>
        </div>

        <div className="document-list-section">
          <div className="list-heading">
            <p className="section-eyebrow">{filter === "shared" ? "SHARED WITH ME" : "RECENT DOCUMENTS"}</p>
            <button className="icon-button subtle-icon" aria-label="Create document" onClick={openCreateDialog}>
              <Icon name="plus" size={15} />
            </button>
          </div>
          <label className="search-field">
            <Icon name="search" size={15} />
            <input ref={searchInput} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a document" />
            <span className="search-shortcut">⌘ K</span>
          </label>
          <div className="document-list">
            {visibleDocuments.map((document) => (
              <button
                key={document.id}
                className={`document-row ${current?.id === document.id ? "document-row-active" : ""}`}
                onClick={() => chooseDocument(document)}
              >
                <Icon name="file" size={15} className="row-file-icon" />
                <span className="document-row-title">{document.title || "Untitled document"}</span>
                <span
                  className={`ownership-label ${document.owner_email === userEmail ? "ownership-owned" : "ownership-shared"}`}
                  aria-label={document.owner_email === userEmail ? "You own this document" : `Shared by ${document.owner_name}`}
                >
                  {document.owner_email === userEmail ? "Owned" : "Shared"}
                </span>
              </button>
            ))}
            {status !== "loading" && visibleDocuments.length === 0 && (
              <p className="empty-sidebar">{query ? "No matching documents" : "Nothing here yet — make a new doc."}</p>
            )}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="storage-note">
            <span className="storage-mark">✳</span>
            <span>Good ideas live here.</span>
          </div>
          <div className="account-switcher">
            <Avatar email={userEmail} />
            <span className="account-copy">
              <strong>{userName}</strong>
              <span>{userEmail}</span>
            </span>
            <button className="account-signout" onClick={logOut}>Sign out</button>
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <span>My workspace</span>
            <Icon name="chevron" size={14} className="breadcrumb-chevron" />
            <span className="breadcrumb-current">{current?.title || "Your documents"}</span>
          </div>
          <div className="topbar-actions">
            <span className={`save-status save-${status}`} aria-live="polite">
              <span className="status-dot" />
              {status === "loading" ? "Loading" : status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "All changes saved"}
            </span>
            {current && (
              <>
                <div className="collaborator-stack" aria-label="Document collaborators">
                  <Avatar email={current.owner_email} />
                  {current.shared_with.slice(0, 2).map((share) => <Avatar key={share.email} email={share.email} />)}
                  {current.shared_with.length > 2 && <span className="collaborator-more">+{current.shared_with.length - 2}</span>}
                </div>
                {isOwner && (
                  <>
                    <button className="share-button" onClick={openShareDialog}>
                      <Icon name="share" size={15} />
                      <span>Share</span>
                    </button>
                    <button
                      className="delete-document-button"
                      onClick={() => {
                        setDeleteError("");
                        setDeleteOpen(true);
                      }}
                    >
                      <Icon name="trash" size={15} />
                      <span>Delete</span>
                    </button>
                  </>
                )}
                {current.access_role === "editor" && (
                  <button
                    className="share-button edit-mode-button"
                    onClick={() => {
                      if (isEditing) void leaveEditMode();
                      else enterEditMode();
                    }}
                  >
                    {isEditing ? "Done" : "Edit"}
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        <div className="workspace-scroll">
          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button className="icon-button" aria-label="Dismiss error" onClick={() => setError("")}><Icon name="close" size={16} /></button>
            </div>
          )}
          {current ? (
            <div className="editor-workspace">
              <div className="document-toolbar">
                <div className="toolbar-left">
                  <select
                    className="toolbar-format-select"
                    aria-label="Font style"
                    defaultValue="Georgia"
                    disabled={!canEdit}
                    onMouseDown={captureFormattingSelection}
                    onChange={(event) => applyTextStyle("font-family", event.target.value)}
                  >
                    <option value="Georgia">Georgia</option>
                    <option value="Arial">Arial</option>
                    <option value="Verdana">Verdana</option>
                    <option value="Tahoma">Tahoma</option>
                    <option value="Courier New">Courier New</option>
                  </select>
                  <select
                    className="toolbar-format-select toolbar-size-select"
                    aria-label="Font size"
                    defaultValue="18px"
                    disabled={!canEdit}
                    onMouseDown={captureFormattingSelection}
                    onChange={(event) => applyTextStyle("font-size", event.target.value)}
                  >
                    <option value="12px">12</option>
                    <option value="14px">14</option>
                    <option value="16px">16</option>
                    <option value="18px">18</option>
                    <option value="24px">24</option>
                    <option value="32px">32</option>
                  </select>
                  <span className="toolbar-divider" />
                  <button className="toolbar-button" title="Bold" aria-label="Bold" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("bold")}><Icon name="bold" size={16} /></button>
                  <button className="toolbar-button" title="Italic" aria-label="Italic" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("italic")}><Icon name="italic" size={16} /></button>
                  <button className="toolbar-button" title="Underline" aria-label="Underline" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("underline")}><Icon name="underline" size={16} /></button>
                  <span className="toolbar-divider" />
                  <div className="toolbar-palette" role="group" aria-label="Text color palette">
                    <span className="palette-label">A</span>
                    {["#344e41", "#df6c52", "#e7a83e", "#4285a8", "#8d62a6", "#202320"].map((color) => (
                      <button
                        key={color}
                        className="palette-swatch"
                        type="button"
                        title={`Text color ${color}`}
                        aria-label={`Set text color ${color}`}
                        style={{ "--swatch-color": color } as CSSProperties}
                        disabled={!canEdit}
                        onMouseDown={onToolbarMouseDown}
                        onClick={() => applyTextStyle("color", color)}
                      />
                    ))}
                    <span className="palette-label palette-highlight-label">✦</span>
                    {["#fff0a8", "#d9f1d8", "#d8effa", "#f4dff0"].map((color) => (
                      <button
                        key={color}
                        className="palette-swatch palette-highlight"
                        type="button"
                        title={`Highlight ${color}`}
                        aria-label={`Highlight text ${color}`}
                        style={{ "--swatch-color": color } as CSSProperties}
                        disabled={!canEdit}
                        onMouseDown={onToolbarMouseDown}
                        onClick={() => applyTextStyle("background-color", color)}
                      />
                    ))}
                  </div>
                  <span className="toolbar-divider" />
                  <button className="toolbar-button" title="Heading 1" aria-label="Heading 1" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("formatBlock", "h1")}><span className="heading-tool">H1</span></button>
                  <button className="toolbar-button" title="Heading 2" aria-label="Heading 2" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("formatBlock", "h2")}><span className="heading-tool">H2</span></button>
                  <span className="toolbar-divider" />
                  <button className="toolbar-button" title="Bulleted list" aria-label="Bulleted list" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("insertUnorderedList")}><Icon name="bullets" size={16} /></button>
                  <button className="toolbar-button" title="Numbered list" aria-label="Numbered list" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("insertOrderedList")}><Icon name="numbers" size={16} /></button>
                  <span className="toolbar-divider" />
                  <button className="toolbar-table-button" title="Insert table" aria-label="Insert table" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={openTableDialog}>
                    <Icon name="table" size={16} />
                    <span>Table</span>
                  </button>
                  {isOwner && (
                    <button className="toolbar-table-button toolbar-remove-table" title="Place the cursor inside a table to remove it" aria-label="Remove table" disabled={!tableSelected} onMouseDown={onToolbarMouseDown} onClick={removeSelectedTable}>
                      <Icon name="trash" size={15} />
                      <span>Remove table</span>
                    </button>
                  )}
                  <span className="toolbar-divider" />
                  <button className="toolbar-button history-button" title="Undo" aria-label="Undo" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("undo")}><Icon name="undo" size={16} /></button>
                  <button className="toolbar-button history-button" title="Redo" aria-label="Redo" disabled={!canEdit} onMouseDown={onToolbarMouseDown} onClick={() => format("redo")}><Icon name="redo" size={16} /></button>
                </div>
                <span className="toolbar-page-label">DOC</span>
              </div>

              <article className="paper">
                <div className="paper-meta">
                  <span className="paper-kind"><Icon name="file" size={14} /> DOCUMENT</span>
                  <span className="paper-edited">
                    Last edited by {current.updated_by_name} · {formatUpdated(current.updated_at)}
                  </span>
                </div>
                <input
                  className="document-title-input"
                  aria-label="Document title"
                  value={current.title}
                  maxLength={120}
                  readOnly={!canEdit}
                  onChange={(event) => updateCurrent({ title: event.target.value })}
                  onBlur={() => {
                    if (!canEdit) return;
                    if (current.title.trim()) updateCurrent({ title: current.title.trim() });
                    else updateCurrent({ title: "Untitled document" });
                  }}
                  placeholder="Untitled document"
                />
                <div className="document-author-line">
                  <Avatar email={current.owner_email} />
                  <span>{isOwner ? "You" : current.owner_name}</span>
                  <span className="author-separator">·</span>
                  <span>{isOwner ? "Owner" : current.access_role === "editor" ? "Can edit" : "Can view"}</span>
                  {current.access_role === "viewer" && <span className="view-only-pill">View only</span>}
                </div>
                <div
                  key={current.id}
                  ref={editorRef}
                  className={`rich-editor ${canEdit ? "" : "rich-editor-readonly"}`}
                  contentEditable={canEdit}
                  suppressContentEditableWarning
                  role="textbox"
                  aria-label="Document content"
                  aria-multiline="true"
                  data-placeholder="Start writing something good…"
                  onInput={handleEditorInput}
                  onPaste={handlePaste}
                />
                <footer className="paper-footer">
                  <span>Made for shared work</span>
                  <span className="footer-spark">✳</span>
                </footer>
              </article>
              <div className="editor-footnote">
                <span>Changes save automatically</span>
                <span className="footnote-divider" />
                <span>⌘ + B for bold</span>
              </div>
            </div>
          ) : status === "loading" ? (
            <div className="empty-state loading-state"><div className="loading-mark" /><p>Opening your workspace…</p></div>
          ) : (
            <div className="empty-state">
              <div className="empty-illustration">
                <div className="empty-sheet"><span /><span /><span /></div>
                <span className="empty-sparkle sparkle-one">✳</span>
                <span className="empty-sparkle sparkle-two">✦</span>
              </div>
              <p className="empty-kicker">A little room to think</p>
              <h1>{filter === "shared" ? "Nothing shared yet." : "Your next good idea starts here."}</h1>
              <p className="empty-description">
                {filter === "shared"
                  ? "When someone shares a document with you, you’ll find it here."
                  : "Make a space for the thoughts, plans, and work you want to move forward."}
              </p>
              {filter !== "shared" && <button className="primary-button" onClick={openCreateDialog}><Icon name="plus" size={17} />Start a document</button>}
              <button className="empty-import" onClick={() => fileInput.current?.click()}><Icon name="upload" size={16} />Or import .txt, .md, or .docx</button>
            </div>
          )}
        </div>
      </section>

      {createOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !creating) setCreateOpen(false);
        }}>
          <section
            className="share-modal create-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-heading"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !creating) setCreateOpen(false);
            }}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">A FRESH PAGE</span>
                <h2 id="create-heading">Create a document</h2>
                <p>Give it a name to get started. You can add your content next.</p>
              </div>
              <button
                className="icon-button modal-close"
                aria-label="Close dialog"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <form className="create-form" onSubmit={(event) => void createDocument(event)}>
              <label className="share-input-label" htmlFor="document-name">Document name</label>
              <input
                id="document-name"
                className="create-title-input"
                value={createTitle}
                onChange={(event) => setCreateTitle(event.target.value)}
                maxLength={120}
                placeholder="e.g. Project brief"
                autoFocus
                required
                aria-describedby={createError ? "create-error" : undefined}
                disabled={creating}
              />
              {createError && <p className="create-error" id="create-error" role="alert">{createError}</p>}
              <div className="create-actions">
                <button className="create-cancel" type="button" onClick={() => setCreateOpen(false)} disabled={creating}>Cancel</button>
                <button className="share-submit" type="submit" disabled={creating || !createTitle.trim()}>
                  {creating ? "Creating…" : "Create document"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteOpen && current && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !deleting) setDeleteOpen(false);
        }}>
          <section
            className="share-modal create-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">THIS CAN’T BE UNDONE</span>
                <h2 id="delete-heading">Delete this document?</h2>
                <p><strong>{current.title}</strong> and its shared access will be permanently removed.</p>
              </div>
            </div>
            {deleteError && <p className="delete-error" role="alert">{deleteError}</p>}
            <div className="create-actions">
              <button
                className="create-cancel"
                type="button"
                onClick={() => setDeleteOpen(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="delete-confirm-button"
                type="button"
                onClick={() => void deleteDocument()}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Delete document"}
              </button>
            </div>
          </section>
        </div>
      )}

      {shareNotifications.length > 0 && (
        <div className="modal-backdrop">
          <section className="share-modal notification-modal" role="dialog" aria-modal="true" aria-labelledby="notification-heading">
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">SHARED WITH YOU</span>
                <h2 id="notification-heading">{shareNotifications.length === 1 ? "A document for you" : "Documents shared with you"}</h2>
                <p>{shareNotifications.length === 1 ? "This document was shared with you." : `${shareNotifications.length} documents were shared with you.`}</p>
              </div>
            </div>
            <div className="notification-list">
              {shareNotifications.map((notification) => (
                <div className="notification-document" key={notification.document_id}>
                  <Icon name="file" size={17} />
                  <span className="notification-document-copy">
                    <strong>{notification.title}</strong>
                    <small>Shared by {notification.owner_name}</small>
                  </span>
                  <span className="notification-role">{notification.role === "editor" ? "Can edit" : "View only"}</span>
                  <button
                    className="share-submit notification-view"
                    onClick={() => void viewSharedDocument(notification)}
                    disabled={notificationBusy}
                  >
                    {notificationBusy && notificationAction === "opening" ? "Opening…" : "View"}
                  </button>
                  <button
                    className="notification-dismiss"
                    onClick={(event) => {
                      event.stopPropagation();
                      void dismissShareNotification(notification);
                    }}
                    disabled={notificationBusy}
                  >
                    {notificationBusy && notificationAction === "dismissing" ? "Dismissing…" : "Dismiss"}
                  </button>
                </div>
              ))}
            </div>
            <div className="create-actions">
              <button
                className="create-cancel"
                onClick={(event) => {
                  event.stopPropagation();
                  void dismissAllShareNotifications();
                }}
                disabled={notificationBusy}
              >
                {notificationBusy && notificationAction === "dismissing-all" ? "Dismissing…" : "Dismiss all"}
              </button>
            </div>
          </section>
        </div>
      )}

      {tableOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setTableOpen(false);
        }}>
          <section className="share-modal create-modal" role="dialog" aria-modal="true" aria-labelledby="table-heading">
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">STRUCTURE YOUR NOTES</span>
                <h2 id="table-heading">Insert a table</h2>
                <p>Choose how many rows and columns to add.</p>
              </div>
              <button className="icon-button modal-close" aria-label="Close dialog" onClick={() => setTableOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <form className="create-form" onSubmit={insertTable}>
              <div className="table-size-fields">
                <label>
                  <span className="share-input-label">Rows</span>
                  <input className="create-title-input" type="number" min="1" max="20" value={tableRows} onChange={(event) => setTableRows(event.target.value)} required />
                </label>
                <label>
                  <span className="share-input-label">Columns</span>
                  <input className="create-title-input" type="number" min="1" max="10" value={tableColumns} onChange={(event) => setTableColumns(event.target.value)} required />
                </label>
              </div>
              <div className="create-actions">
                <button className="create-cancel" type="button" onClick={() => setTableOpen(false)}>Cancel</button>
                <button className="share-submit" type="submit">Insert table</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {shareSuccess && (
        <div className="modal-backdrop">
          <section className="share-modal notification-modal" role="dialog" aria-modal="true" aria-labelledby="share-success-heading">
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">ALL SET</span>
                <h2 id="share-success-heading">Shared successfully</h2>
                <p>You shared {shareSuccess.count} {shareSuccess.count === 1 ? "document" : "documents"} with {shareSuccess.name} as {shareSuccess.role === "editor" ? "an editor" : "a viewer"}.</p>
              </div>
            </div>
            <div className="create-actions">
              <button className="share-submit" onClick={() => setShareSuccess(null)}>Done</button>
            </div>
          </section>
        </div>
      )}

      {shareOpen && current && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShareOpen(false);
        }}>
          <section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-heading">
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">WORK BETTER TOGETHER</span>
                <h2 id="share-heading">Share documents</h2>
                <p>Choose one or more documents and set access for your teammate.</p>
              </div>
              <button className="icon-button modal-close" aria-label="Close dialog" onClick={() => setShareOpen(false)}><Icon name="close" size={18} /></button>
            </div>
            <form className="share-form" onSubmit={(event) => void handleShare(event)}>
              <label className="share-input-label" htmlFor="share-document-search">
                Files to share <span className="share-count-label">{selectedShareDocuments.length} selected</span>
              </label>
              <div className="share-document-search-wrap">
                <input
                  id="share-document-search"
                  className="share-document-search"
                  type="search"
                  aria-label="Search files to share"
                  placeholder="Search your files…"
                  value={shareSearch}
                  onChange={(event) => setShareSearch(event.target.value)}
                  autoComplete="off"
                />
                {shareSearch.trim() && (
                  <div className="share-document-picker" role="listbox" aria-label="Search results" aria-multiselectable="true">
                    {matchingShareDocuments.length > 0 ? matchingShareDocuments.map((document) => {
                      const selected = shareDocumentIds.includes(document.id);
                      return (
                        <button
                          className={`share-document-option ${selected ? "share-document-selected" : ""}`}
                          key={document.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setShareDocumentIds((ids) => selected
                              ? ids.filter((id) => id !== document.id)
                              : [...ids, document.id]);
                            setShareSearch("");
                          }}
                          disabled={sharing}
                        >
                          <span className="share-file-icon"><Icon name="file" size={15} /></span>
                          <span className="share-file-name">{document.title}</span>
                          <span className="share-file-type">{selected ? "Added" : "Document"}</span>
                        </button>
                      );
                    }) : <p className="share-no-results">No matching files.</p>}
                  </div>
                )}
              </div>
              {selectedShareDocuments.length > 0 && (
                <div className="selected-share-files" aria-label="Selected files">
                  {selectedShareDocuments.map((document) => (
                    <span className="selected-share-file" key={document.id}>
                      <Icon name="file" size={13} />
                      <span>{document.title}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${document.title} from selection`}
                        onClick={() => setShareDocumentIds((ids) => ids.filter((id) => id !== document.id))}
                        disabled={sharing}
                      >
                        <Icon name="close" size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <label className="share-input-label" htmlFor="share-email">Search people in @{workspaceDomain}</label>
              <div className="share-controls">
                <input
                  id="share-email"
                  type="search"
                  value={memberSearch}
                  onChange={(event) => {
                    setMemberSearch(event.target.value);
                    setWorkspaceMembers([]);
                    setShareEmail("");
                    setShareError("");
                  }}
                  placeholder={`name@${workspaceDomain}`}
                  autoComplete="off"
                />
                <select aria-label="Access level" value={shareRole} onChange={(event) => setShareRole(event.target.value as ShareRole)}>
                  <option value="editor">Can edit</option>
                  <option value="viewer">Can view</option>
                </select>
                <button className="share-submit" type="submit" disabled={sharing || !shareEmail || shareDocumentIds.length === 0}>{sharing ? "Sharing…" : `Share ${shareDocumentIds.length || ""}`}</button>
              </div>
              {memberSearch.trim().length >= 2 && (
                <div className="workspace-member-picker" role="listbox" aria-label="People in your workspace">
                  {workspaceMembers.length ? workspaceMembers.map((member) => (
                    <button
                      className="workspace-member-option"
                      key={member.email}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setShareEmail(member.email);
                        setMemberSearch("");
                        setWorkspaceMembers([]);
                      }}
                    >
                      <Avatar email={member.email} />
                      <span><strong>{member.name}</strong><small>{member.email}</small></span>
                    </button>
                  )) : <p className="share-no-results">No matching people in @{workspaceDomain}.</p>}
                </div>
              )}
              {shareEmail && <p className="selected-teammate">Sharing with {shareEmail}</p>}
              {shareError && <p className="create-error" role="alert">{shareError}</p>}
            </form>
            {shareDocumentIds.length === 1 && shareDocumentIds[0] === current.id && <div className="people-list">
              <p className="share-input-label">People with access</p>
              <div className="person-row">
                <Avatar email={current.owner_email} />
                <div className="person-details"><strong>{current.owner_email === userEmail ? "You" : current.owner_name}</strong><span>{current.owner_email}</span></div>
                <span className="access-label">Owner</span>
              </div>
              {current.shared_with.map(({ email, role }) => {
                return (
                  <div className="person-row" key={email}>
                    <Avatar email={email} />
                    <div className="person-details"><strong>{displayNameFor(email)}</strong><span>{email}</span></div>
                    <span className="access-label">{role === "editor" ? "Can edit" : "Can view"}</span>
                    {isOwner && <button className="remove-share" aria-label={`Remove access for ${email}`} onClick={() => void removeShare(email)}><Icon name="close" size={15} /></button>}
                  </div>
                );
              })}
            </div>}
            <div className="modal-note"><Icon name="check" size={15} /><span>Each teammate gets their own view or edit access for all selected documents.</span></div>
          </section>
        </div>
      )}
    </main>
  );
}
