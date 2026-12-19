'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { useSession } from '@/lib/auth-client';
import {
  ALLOWED_FILE_ACCEPT,
  validateSelectedFile,
} from '@/lib/file-validation';
import {
  deleteDirectMessage,
  editDirectMessage,
  fetchConversationMessages,
  fetchMentorChatContacts,
  forwardDirectMessage,
  getMentorChatStreamUrl,
  openOrCreateMentorConversation,
  resolveMentorAttachmentUrl,
  sendChatPresenceHeartbeat,
  sendChatTypingIndicator,
  sendDirectMessage,
  uploadChatAttachment,
} from '../api/mentor.api';
import type {
  ChatContactConversation,
  ChatUploadedAttachment,
  DirectMessage,
} from '../types/mentor.types';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function MentorMessagesView() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id ?? '';
  const searchParams = useSearchParams();

  const [contacts, setContacts] = useState<ChatContactConversation[]>([]);
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'SUPERVISOR' | 'STUDENT'>('ALL');
  const [contactSearch, setContactSearch] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [typingByConv, setTypingByConv] = useState<Record<string, boolean>>({});

  const [isLoadingContacts, setIsLoadingContacts] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Composer state
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<DirectMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<DirectMessage | null>(null);
  const [pendingAttachment, setPendingAttachment] =
    useState<ChatUploadedAttachment | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Forward & right-click context menu state
  const [forwardingMsg, setForwardingMsg] = useState<DirectMessage | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    msg: DirectMessage;
    x: number;
    y: number;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoOpenedRef = useRef(false);

  const loadContacts = useCallback(async () => {
    try {
      const data = await fetchMentorChatContacts();
      setContacts(data);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load chat contacts.');
    } finally {
      setIsLoadingContacts(false);
    }
  }, []);

  const selectContact = useCallback(async (contact: ChatContactConversation) => {
    setSelectedPeerId(contact.peerId);
    setReplyTo(null);
    setEditingMsg(null);
    setContextMenu(null);
    setIsLoadingMessages(true);
    try {
      if (contact.conversationId) {
        setActiveConversationId(contact.conversationId);
        const msgs = await fetchConversationMessages(contact.conversationId);
        setMessages(msgs);
      } else {
        const opened = await openOrCreateMentorConversation({
          peerId: contact.peerId,
          placementId: contact.placementId,
        });
        setActiveConversationId(opened.conversationId);
        setMessages(opened.messages);
        setContacts((prev) =>
          prev.map((c) =>
            c.peerId === contact.peerId
              ? { ...c, conversationId: opened.conversationId, unreadCount: 0 }
              : c
          )
        );
      }
      setContacts((prev) =>
        prev.map((c) => (c.peerId === contact.peerId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to open conversation.');
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    if (autoOpenedRef.current || contacts.length === 0) return;
    const targetPeerId =
      searchParams.get('supervisorId') || searchParams.get('studentId');
    if (!targetPeerId) return;

    const match = contacts.find((c) => c.peerId === targetPeerId);
    if (match) {
      autoOpenedRef.current = true;
      void selectContact(match);
    }
  }, [contacts, searchParams, selectContact]);

  useEffect(() => {
    const interval = setInterval(() => {
      void sendChatPresenceHeartbeat().catch(() => undefined);
    }, 25_000);
    return () => clearInterval(interval);
  }, []);

  // Silent live sync so messages from Supervisor/Student appear without refresh
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void loadContacts();
      if (activeConversationId) {
        void fetchConversationMessages(activeConversationId)
          .then((msgs) => {
            setMessages((prev) => {
              if (
                prev.length === msgs.length &&
                prev[prev.length - 1]?.id === msgs[msgs.length - 1]?.id &&
                prev[prev.length - 1]?.editedAt === msgs[msgs.length - 1]?.editedAt &&
                prev[prev.length - 1]?.deletedForAllAt ===
                  msgs[msgs.length - 1]?.deletedForAllAt &&
                prev[prev.length - 1]?.isRead === msgs[msgs.length - 1]?.isRead
              ) {
                return prev;
              }
              return msgs;
            });
          })
          .catch(() => undefined);
      }
    }, 4_000);
    return () => clearInterval(interval);
  }, [activeConversationId, loadContacts]);

  useEffect(() => {
    const es = new EventSource(getMentorChatStreamUrl(), { withCredentials: true });

    es.addEventListener('message:new', (ev) => {
      const msg = JSON.parse((ev as MessageEvent).data) as DirectMessage;
      setMessages((prev) => {
        if (msg.conversationId !== activeConversationId) return prev;
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      void loadContacts();
    });

    es.addEventListener('message:updated', (ev) => {
      const updated = JSON.parse((ev as MessageEvent).data) as DirectMessage;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      void loadContacts();
    });

    es.addEventListener('message:deleted', (ev) => {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        id: string;
        mode: 'FOR_ME' | 'FOR_BOTH';
      };
      if (payload.mode === 'FOR_ME') {
        setMessages((prev) => prev.filter((m) => m.id !== payload.id));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === payload.id
              ? {
                  ...m,
                  content: '',
                  deletedForAllAt: new Date().toISOString(),
                  attachmentName: null,
                  attachmentUrl: null,
                  attachmentType: null,
                  attachmentSize: null,
                }
              : m
          )
        );
      }
      void loadContacts();
    });

    es.addEventListener('typing', (ev) => {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        conversationId: string;
        isTyping: boolean;
      };
      setTypingByConv((prev) => ({
        ...prev,
        [payload.conversationId]: payload.isTyping,
      }));
    });

    es.addEventListener('read', (ev) => {
      const payload = JSON.parse((ev as MessageEvent).data) as {
        conversationId: string;
      };
      if (payload.conversationId === activeConversationId) {
        setMessages((prev) =>
          prev.map((m) => (m.senderId === currentUserId ? { ...m, isRead: true } : m))
        );
      }
    });

    return () => {
      es.close();
    };
  }, [activeConversationId, currentUserId, loadContacts]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  const activeContact = useMemo(
    () => contacts.find((c) => c.peerId === selectedPeerId) ?? null,
    [contacts, selectedPeerId]
  );

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      const matchesRole = roleFilter === 'ALL' || c.peerRole === roleFilter;
      const matchesSearch =
        !q ||
        c.peerName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.studentNames.some((s) => s.toLowerCase().includes(q));
      return matchesRole && matchesSearch;
    });
  }, [contacts, contactSearch, roleFilter]);

  function handleDraftChange(value: string) {
    setDraft(value);
    if (!activeConversationId) return;
    void sendChatTypingIndicator(activeConversationId, true).catch(() => undefined);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      void sendChatTypingIndicator(activeConversationId, false).catch(() => undefined);
    }, 1500);
  }

  async function handleFileUpload(file: File) {
    const validationError = validateSelectedFile(file, 5 * 1024 * 1024);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      const uploaded = await uploadChatAttachment(file);
      setPendingAttachment(uploaded);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setIsUploading(false);
    }
  }

  async function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = Array.from(e.clipboardData.items);
    const fileItem = items.find((item) => item.kind === 'file');
    if (fileItem) {
      const file = fileItem.getAsFile();
      if (file) {
        e.preventDefault();
        await handleFileUpload(file);
      }
    }
  }

  async function handleSendOrSave(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConversationId) return;

    if (editingMsg) {
      const trimmed = draft.trim();
      if (!trimmed) return;
      setIsSending(true);
      try {
        const updated = await editDirectMessage(editingMsg.id, trimmed);
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setEditingMsg(null);
        setDraft('');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to edit message.');
      } finally {
        setIsSending(false);
      }
      return;
    }

    if (!draft.trim() && !pendingAttachment) return;
    setIsSending(true);
    try {
      const sent = await sendDirectMessage(activeConversationId, {
        content: draft.trim(),
        replyToId: replyTo?.id,
        attachment: pendingAttachment ?? undefined,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
      setDraft('');
      setReplyTo(null);
      setPendingAttachment(null);
      void sendChatTypingIndicator(activeConversationId, false).catch(() => undefined);
      void loadContacts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setIsSending(false);
    }
  }

  async function handleDelete(messageId: string, mode: 'FOR_ME' | 'FOR_BOTH') {
    setContextMenu(null);
    try {
      await deleteDirectMessage(messageId, mode);
      if (mode === 'FOR_ME') {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  content: '',
                  deletedForAllAt: new Date().toISOString(),
                  attachmentName: null,
                  attachmentUrl: null,
                  attachmentType: null,
                  attachmentSize: null,
                }
              : m
          )
        );
      }
      void loadContacts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    }
  }

  function handleMessageContextMenu(
    e: React.MouseEvent,
    msg: DirectMessage
  ) {
    if (msg.deletedForAllAt !== null) return;
    e.preventDefault();
    const x = Math.min(e.clientX, window.innerWidth - 208);
    const y = Math.min(e.clientY, window.innerHeight - 260);
    setContextMenu({ msg, x, y });
  }

  async function handleCopy(msg: DirectMessage) {
    if (!msg.content) return;
    await navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleForwardToPeer(targetPeerId: string) {
    if (!forwardingMsg) return;
    try {
      await forwardDirectMessage(forwardingMsg.id, targetPeerId);
      setForwardingMsg(null);
      void loadContacts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to forward message.');
    }
  }

  const isPeerTyping = activeConversationId
    ? Boolean(typingByConv[activeConversationId])
    : false;

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="flex h-[calc(100vh-8.5rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {/* Left Telegram-Style Contacts Sidebar */}
        <aside className="flex w-80 shrink-0 flex-col border-r border-border bg-card">
          <div className="space-y-3 border-b border-border p-3.5">
            <div className="relative">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Search chats..."
                className="h-9 w-full rounded-full bg-muted/60 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-3 rounded-lg bg-muted/70 p-0.5">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'SUPERVISOR', label: 'Supervisors' },
                  { id: 'STUDENT', label: 'Students' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-md py-1 text-xs font-medium transition ${
                    roleFilter === tab.id
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/40">
            {isLoadingContacts && (
              <p className="p-4 text-xs text-muted-foreground">Loading contacts...</p>
            )}
            {!isLoadingContacts && filteredContacts.length === 0 && (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No contacts found.
              </p>
            )}
            {filteredContacts.map((c) => {
              const selected = c.peerId === selectedPeerId;
              return (
                <button
                  key={c.peerId}
                  type="button"
                  onClick={() => void selectContact(c)}
                  className={`flex w-full items-center gap-3 border-l-4 px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-l-primary bg-primary/10'
                      : 'border-l-transparent hover:bg-muted/50'
                  }`}
                >
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {c.peerName.charAt(0).toUpperCase()}
                    <span
                      title={c.isOnline ? 'Online' : 'Offline'}
                      className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card ${
                        c.isOnline ? 'bg-green-500' : 'bg-muted-foreground/40'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {c.peerName}
                      </p>
                      {c.lastMessageAt && (
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {formatTime(c.lastMessageAt)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {c.peerRole === 'SUPERVISOR' ? 'Supervisor' : 'Student'} &middot;{' '}
                      {c.companyName}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-foreground/70">
                        {c.lastMessageText ?? `Intern: ${c.studentNames.join(', ')}`}
                      </p>
                      {c.unreadCount > 0 && (
                        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Telegram/WhatsApp-Style Chat Thread */}
        <section className="flex min-w-0 flex-1 flex-col">
          {!activeContact ? (
            <div className="flex flex-1 items-center justify-center bg-[#eef2f6] p-8 text-center">
              <div className="rounded-full bg-card/90 px-5 py-2.5 text-xs font-medium text-muted-foreground shadow-xs">
                Select a chat to start messaging
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-border bg-card px-5 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {activeContact.peerName.charAt(0).toUpperCase()}
                    <span
                      title={activeContact.isOnline ? 'Online' : 'Offline'}
                      className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card ${
                        activeContact.isOnline ? 'bg-green-500' : 'bg-muted-foreground/40'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-foreground">
                        {activeContact.peerName}
                      </h2>
                      <Badge variant="outline">
                        {activeContact.peerRole === 'SUPERVISOR'
                          ? 'Supervisor'
                          : 'Student'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isPeerTyping ? (
                        <span className="font-medium text-primary">typing...</span>
                      ) : activeContact.isOnline ? (
                        <span className="font-medium text-green-600">online</span>
                      ) : activeContact.lastSeenAt ? (
                        <span>offline · last seen {formatTime(activeContact.lastSeenAt)}</span>
                      ) : (
                        <span>offline</span>
                      )}
                      {' · '}
                      {activeContact.companyName} · {activeContact.studentNames.join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              {/* Subtle Tinted Wallpaper Canvas */}
              <div
                className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6"
                style={{
                  backgroundColor: '#eef2f6',
                  backgroundImage:
                    'radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                {isLoadingMessages && (
                  <p className="text-center text-xs text-muted-foreground">
                    Loading messages...
                  </p>
                )}
                {!isLoadingMessages && messages.length === 0 && (
                  <div className="flex justify-center py-8">
                    <span className="rounded-full bg-card/90 px-4 py-1.5 text-xs text-muted-foreground shadow-xs">
                      No messages yet
                    </span>
                  </div>
                )}

                {messages.map((msg, idx) => {
                  const isMine = msg.senderId === currentUserId;
                  const isDeleted = msg.deletedForAllAt !== null;
                  const isImage =
                    msg.attachmentType?.startsWith('image/') && msg.attachmentUrl;
                  const isPureImage = Boolean(isImage && !msg.content && !msg.replyToPreview);

                  const prevMsg = idx > 0 ? messages[idx - 1] : null;
                  const showDateDivider =
                    !prevMsg ||
                    formatDateLabel(prevMsg.createdAt) !==
                      formatDateLabel(msg.createdAt);

                  return (
                    <div key={msg.id} className="space-y-2.5">
                      {showDateDivider && (
                        <div className="flex justify-center py-1">
                          <span className="rounded-full bg-card/90 px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-xs">
                            {formatDateLabel(msg.createdAt)}
                          </span>
                        </div>
                      )}

                      <div
                        className={`flex flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          onContextMenu={(e) => handleMessageContextMenu(e, msg)}
                          className={`relative max-w-[78%] overflow-hidden shadow-xs ${
                            isDeleted
                              ? 'rounded-2xl border border-border bg-card/90 px-3.5 py-2 italic text-muted-foreground'
                              : isPureImage
                                ? `cursor-context-menu rounded-2xl p-1 ${
                                    isMine
                                      ? 'rounded-br-sm bg-primary'
                                      : 'rounded-bl-sm bg-card'
                                  }`
                                : `cursor-context-menu rounded-2xl px-3.5 py-2 text-sm ${
                                    isMine
                                      ? 'rounded-br-sm bg-primary text-primary-foreground'
                                      : 'rounded-bl-sm bg-card text-foreground'
                                  }`
                          }`}
                        >
                            {msg.forwardedFromId && !isDeleted && (
                              <p
                                className={`mb-1 text-[10px] font-medium ${
                                  isMine
                                    ? 'text-primary-foreground/80'
                                    : 'text-primary'
                                }`}
                              >
                                Forwarded
                              </p>
                            )}

                            {msg.replyToPreview && !isDeleted && (
                              <div
                                className={`mb-1.5 rounded-lg border-l-2 px-2.5 py-1 text-xs ${
                                  isMine
                                    ? 'border-primary-foreground/70 bg-black/15 text-primary-foreground/95'
                                    : 'border-primary bg-muted/70 text-muted-foreground'
                                }`}
                              >
                                <p className="font-semibold">
                                  {msg.replyToPreview.senderName}
                                </p>
                                <p className="truncate">{msg.replyToPreview.content}</p>
                              </div>
                            )}

                            {isDeleted ? (
                              <p className="text-xs">This message was deleted</p>
                            ) : (
                              <>
                                {isImage && (
                                  <a
                                    href={resolveMentorAttachmentUrl(msg.attachmentUrl!)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="relative block overflow-hidden rounded-xl"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={resolveMentorAttachmentUrl(msg.attachmentUrl!)}
                                      alt={msg.attachmentName ?? 'Attachment'}
                                      className="max-h-64 w-auto rounded-xl object-cover"
                                    />
                                    {isPureImage && (
                                      <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white backdrop-blur-xs">
                                        {formatTime(msg.createdAt)}{' '}
                                        {isMine ? (msg.isRead ? '✓✓' : '✓') : ''}
                                      </span>
                                    )}
                                  </a>
                                )}

                                {!isImage && msg.attachmentUrl && (
                                  <a
                                    href={resolveMentorAttachmentUrl(msg.attachmentUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`mb-1 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs underline ${
                                      isMine
                                        ? 'bg-black/15 text-primary-foreground'
                                        : 'bg-muted text-foreground'
                                    }`}
                                  >
                                    {msg.attachmentName ?? 'Download file'}
                                  </a>
                                )}

                                {msg.content && (
                                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                                    {msg.content}
                                  </p>
                                )}
                              </>
                            )}

                            {!isPureImage && (
                              <div
                                className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                                  isMine && !isDeleted
                                    ? 'text-primary-foreground/75'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {msg.editedAt && !isDeleted && <span>edited</span>}
                                <span>{formatTime(msg.createdAt)}</span>
                                {isMine && !isDeleted && (
                                  <span>{msg.isRead ? '✓✓' : '✓'}</span>
                                )}
                              </div>
                            )}
                          </div>
                        {copiedId === msg.id && (
                          <span className="mt-0.5 text-[10px] text-muted-foreground">
                            Copied
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Modern Pill Composer */}
              <form
                onSubmit={(e) => void handleSendOrSave(e)}
                className="border-t border-border bg-card px-4 py-2.5"
              >
                {(replyTo || editingMsg || pendingAttachment) && (
                  <div className="mb-2 flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs">
                    <div className="min-w-0">
                      {editingMsg && (
                        <span className="font-semibold text-primary">
                          Editing: {editingMsg.content}
                        </span>
                      )}
                      {replyTo && (
                        <span className="text-foreground">
                          Replying to <strong>{replyTo.senderName}</strong>:{' '}
                          {replyTo.content || replyTo.attachmentName}
                        </span>
                      )}
                      {pendingAttachment && (
                        <span className="text-foreground">
                          Attached: <strong>{pendingAttachment.attachmentName}</strong>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(null);
                        setEditingMsg(null);
                        setPendingAttachment(null);
                        if (editingMsg) setDraft('');
                      }}
                      className="ml-2 text-muted-foreground hover:text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_FILE_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    title="Attach file or image"
                    disabled={isUploading || Boolean(editingMsg)}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
                  >
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                  </button>

                  <textarea
                    rows={1}
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    onPaste={(e) => void handlePaste(e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendOrSave(e);
                      }
                    }}
                    placeholder={
                      isUploading ? 'Uploading file...' : 'Message or paste image...'
                    }
                    className="max-h-28 flex-1 resize-none rounded-full bg-muted/60 px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />

                  <button
                    type="submit"
                    disabled={isSending || isUploading}
                    title={editingMsg ? 'Save edit' : 'Send message'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs transition hover:bg-primary/90 disabled:opacity-50"
                  >
                    {editingMsg ? (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                      </svg>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Telegram-Style Right-Click Context Menu */}
        {contextMenu && (
          <div
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 w-48 rounded-xl border border-border bg-card py-1.5 shadow-xl"
          >
            <button
              type="button"
              onClick={() => {
                setReplyTo(contextMenu.msg);
                setEditingMsg(null);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 17 4 12 9 7" />
                <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
              </svg>
              Reply
            </button>

            {contextMenu.msg.content && (
              <button
                type="button"
                onClick={() => {
                  void handleCopy(contextMenu.msg);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Copy Text
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setForwardingMsg(contextMenu.msg);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 17 20 12 15 7" />
                <path d="M4 18v-2a4 4 0 0 1 4-4h12" />
              </svg>
              Forward
            </button>

            {contextMenu.msg.senderId === currentUserId && contextMenu.msg.content && (
              <button
                type="button"
                onClick={() => {
                  setEditingMsg(contextMenu.msg);
                  setDraft(contextMenu.msg.content);
                  setReplyTo(null);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                Edit
              </button>
            )}

            <div className="my-1 border-t border-border" />

            <button
              type="button"
              onClick={() => void handleDelete(contextMenu.msg.id, 'FOR_ME')}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              </svg>
              Delete for me
            </button>

            {contextMenu.msg.senderId === currentUserId && (
              <button
                type="button"
                onClick={() => void handleDelete(contextMenu.msg.id, 'FOR_BOTH')}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-destructive hover:bg-destructive/10"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
                Delete for both
              </button>
            )}
          </div>
        )}

        {/* Forward Modal */}
        {forwardingMsg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-lg">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Forward Message To
                </h3>
                <button
                  type="button"
                  onClick={() => setForwardingMsg(null)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
                {contacts.map((c) => (
                  <button
                    key={c.peerId}
                    type="button"
                    onClick={() => void handleForwardToPeer(c.peerId)}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs hover:bg-muted"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{c.peerName}</p>
                      <p className="text-muted-foreground">{c.companyName}</p>
                    </div>
                    <Badge variant="outline">{c.peerRole}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
