'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface StudentChatContact {
  peerId: string;
  peerName: string;
  peerEmail: string;
  peerRole: 'MENTOR' | 'SUPERVISOR';
  companyName: string;
  placementId: string;
  conversationId: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

interface StudentChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  isRead: boolean;
  attachmentName: string | null;
  attachmentUrl: string | null;
  createdAt: string;
}

export default function StudentMessagesPage() {
  const [contacts, setContacts] = useState<StudentChatContact[]>([]);
  const [activeContact, setActiveContact] = useState<StudentChatContact | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StudentChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);

  const loadContacts = useCallback(async () => {
    const res = await apiClient<StudentChatContact[]>('/student/messages/contacts');
    setContacts(res.data);
  }, []);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  const openChat = useCallback(async (contact: StudentChatContact) => {
    setActiveContact(contact);
    const convRes = await apiClient<{ conversationId: string }>(
      '/student/messages/conversations',
      {
        method: 'POST',
        body: JSON.stringify({
          peerId: contact.peerId,
          placementId: contact.placementId,
        }),
      }
    );
    const cid = convRes.data.conversationId;
    setConversationId(cid);
    const msgRes = await apiClient<StudentChatMessage[]>(
      `/student/messages/conversations/${encodeURIComponent(cid)}/messages`
    );
    setMessages(msgRes.data);
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    if (!conversationId) return;
    const id = setInterval(async () => {
      try {
        const msgRes = await apiClient<StudentChatMessage[]>(
          `/student/messages/conversations/${encodeURIComponent(conversationId)}/messages`
        );
        setMessages(msgRes.data);
      } catch {
        // ignore transient poll errors
      }
    }, 4000);
    return () => clearInterval(id);
  }, [conversationId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId || !draft.trim()) return;
    setIsSending(true);
    try {
      const res = await apiClient<StudentChatMessage>(
        `/student/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: draft.trim() }),
        }
      );
      setMessages((prev) => [...prev, res.data]);
      setDraft('');
      void loadContacts();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="text-sm font-semibold text-foreground">Messages</h2>
          <p className="text-xs text-muted-foreground">
            Chat with your Academic Mentor &amp; Supervisor
          </p>
        </div>
        <div className="flex-1 divide-y divide-border/50 overflow-y-auto">
          {contacts.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground">
              No assigned mentor or supervisor yet.
            </p>
          ) : (
            contacts.map((c) => (
              <button
                key={c.peerId}
                type="button"
                onClick={() => void openChat(c)}
                className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition hover:bg-muted/50 ${
                  activeContact?.peerId === c.peerId ? 'bg-primary/10' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {c.peerName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {c.peerRole === 'MENTOR' ? 'Academic Mentor' : 'Supervisor'} &middot;{' '}
                    {c.companyName}
                  </p>
                  {c.lastMessagePreview && (
                    <p className="mt-0.5 truncate text-xs text-foreground/70">
                      {c.lastMessagePreview}
                    </p>
                  )}
                </div>
                {c.unreadCount > 0 && (
                  <Badge variant="primary">{c.unreadCount}</Badge>
                )}
              </button>
            ))
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        {!activeContact ? (
          <div className="flex flex-1 items-center justify-center bg-muted/20 p-6 text-xs text-muted-foreground">
            Select your Academic Mentor or Supervisor to start chatting.
          </div>
        ) : (
          <>
            <div className="border-b border-border bg-card px-5 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {activeContact.peerName}
                </h3>
                <Badge variant="outline">
                  {activeContact.peerRole === 'MENTOR' ? 'Mentor' : 'Supervisor'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {activeContact.companyName}
              </p>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto bg-muted/15 p-4">
              {messages.map((m) => {
                const isMine = m.senderRole === 'STUDENT';
                return (
                  <div
                    key={m.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <Card
                      className={`max-w-md px-3.5 py-2 text-xs ${
                        isMine
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card text-foreground'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      <p
                        className={`mt-1 text-[10px] ${
                          isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        }`}
                      >
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </Card>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-border bg-card p-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground"
              />
              <Button type="submit" size="sm" isLoading={isSending}>
                Send
              </Button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
