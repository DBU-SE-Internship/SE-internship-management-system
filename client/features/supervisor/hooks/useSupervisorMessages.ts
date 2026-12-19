'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteSupervisorChatMessage,
  editSupervisorChatMessage,
  fetchSupervisorChatContacts,
  fetchSupervisorConversationMessages,
  forwardSupervisorChatMessage,
  getSupervisorErrorMessage,
  getSupervisorMessagesStreamUrl,
  openSupervisorConversation,
  sendSupervisorChatMessage,
  sendSupervisorPresenceHeartbeat,
  sendSupervisorTypingStatus,
  uploadSupervisorChatAttachment,
} from '../api/supervisor.api';
import type {
  ChatContactItem,
  ChatUploadedAttachment,
  DirectChatMessage,
  SendChatMessagePayload,
} from '../types/supervisor.types';

function mergeUniqueMessages(
  current: DirectChatMessage[],
  incoming: DirectChatMessage
): DirectChatMessage[] {
  const index = current.findIndex((item) => item.id === incoming.id);
  if (index >= 0) {
    return current.map((item) => (item.id === incoming.id ? incoming : item));
  }
  return [...current, incoming];
}

export function useSupervisorMessages(initialAdvisorId = '') {
  const [contacts, setContacts] = useState<ChatContactItem[]>([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(true);
  const [contactsError, setContactsError] = useState<string | null>(null);

  const [selectedAdvisorId, setSelectedAdvisorId] = useState<string>('');
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null
  );
  const [messages, setMessages] = useState<DirectChatMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);

  const activeConversationRef = useRef<string | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoOpenedRef = useRef(false);

  useEffect(() => {
    activeConversationRef.current = activeConversationId;
  }, [activeConversationId]);

  const refreshContacts = useCallback(async () => {
    try {
      const data = await fetchSupervisorChatContacts();
      setContacts(data);
      setContactsError(null);
      return data;
    } catch (err: unknown) {
      setContactsError(
        getSupervisorErrorMessage(err, 'Failed to load advisor contacts.')
      );
      return [];
    }
  }, []);

  const selectAdvisor = useCallback(
    async (advisorId: string) => {
      setSelectedAdvisorId(advisorId);
      setIsLoadingMessages(true);
      setMessagesError(null);
      setPeerTyping(false);

      try {
        const contact = contacts.find((c) => c.advisorId === advisorId);
        const primaryPlacementId = contact?.students[0]?.placementId;
        const conv = await openSupervisorConversation(
          advisorId,
          primaryPlacementId
        );
        setActiveConversationId(conv.conversationId);
        activeConversationRef.current = conv.conversationId;

        const loadedMessages = await fetchSupervisorConversationMessages(
          conv.conversationId
        );
        setMessages(loadedMessages);
        await refreshContacts();
        window.dispatchEvent(new Event('supervisor:notifications-updated'));
      } catch (err: unknown) {
        setMessagesError(
          getSupervisorErrorMessage(err, 'Failed to open conversation.')
        );
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [contacts, refreshContacts]
  );

  useEffect(() => {
    let active = true;

    fetchSupervisorChatContacts()
      .then((data) => {
        if (!active) return;
        setContacts(data);
        setContactsError(null);

        if (!hasAutoOpenedRef.current && data.length > 0) {
          hasAutoOpenedRef.current = true;
          const targetContact =
            (initialAdvisorId
              ? data.find((c) => c.advisorId === initialAdvisorId)
              : undefined) ??
            data.find((c) => c.conversationId !== null) ??
            data[0];

          if (targetContact) {
            setSelectedAdvisorId(targetContact.advisorId);
            setIsLoadingMessages(true);
            openSupervisorConversation(
              targetContact.advisorId,
              targetContact.students[0]?.placementId
            )
              .then((conv) => {
                if (!active) return;
                setActiveConversationId(conv.conversationId);
                activeConversationRef.current = conv.conversationId;
                return fetchSupervisorConversationMessages(conv.conversationId);
              })
              .then((loaded) => {
                if (active && loaded) {
                  setMessages(loaded);
                  window.dispatchEvent(
                    new Event('supervisor:notifications-updated')
                  );
                }
              })
              .catch((err: unknown) => {
                if (active) {
                  setMessagesError(
                    getSupervisorErrorMessage(
                      err,
                      'Failed to load conversation messages.'
                    )
                  );
                }
              })
              .finally(() => {
                if (active) {
                  setIsLoadingMessages(false);
                }
              });
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setContactsError(
            getSupervisorErrorMessage(err, 'Failed to load advisor contacts.')
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingContacts(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialAdvisorId]);

  useEffect(() => {
    const source = new EventSource(getSupervisorMessagesStreamUrl(), {
      withCredentials: true,
    });

    const handleNewMessage = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as DirectChatMessage;
        if (parsed.conversationId === activeConversationRef.current) {
          setMessages((prev) => mergeUniqueMessages(prev, parsed));
        }
        void refreshContacts();
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    const handleUpdatedMessage = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as DirectChatMessage;
        if (parsed.conversationId === activeConversationRef.current) {
          setMessages((prev) =>
            prev.map((item) => (item.id === parsed.id ? parsed : item))
          );
        }
        void refreshContacts();
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    const handleDeletedMessage = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as {
          conversationId?: string;
          messageId?: string;
          id?: string;
          scope?: 'FOR_ME' | 'FOR_BOTH';
          mode?: 'FOR_ME' | 'FOR_BOTH';
          message?: DirectChatMessage;
        };
        if (
          parsed.conversationId === activeConversationRef.current &&
          parsed.message
        ) {
          const updatedMsg = parsed.message;
          setMessages((prev) =>
            prev.map((item) => (item.id === updatedMsg.id ? updatedMsg : item))
          );
        } else if (parsed.messageId && parsed.scope === 'FOR_ME') {
          setMessages((prev) =>
            prev.filter((item) => item.id !== parsed.messageId)
          );
        }
        void refreshContacts();
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    const handleRead = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as {
          conversationId: string;
          messageIds: string[];
        };
        if (parsed.conversationId === activeConversationRef.current) {
          const readSet = new Set(parsed.messageIds);
          setMessages((prev) =>
            prev.map((item) =>
              readSet.has(item.id) ? { ...item, isRead: true } : item
            )
          );
        }
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    const handleTyping = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as {
          conversationId: string;
          isTyping: boolean;
        };
        if (parsed.conversationId !== activeConversationRef.current) return;
        setPeerTyping(parsed.isTyping);
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        if (parsed.isTyping) {
          typingTimeoutRef.current = setTimeout(() => {
            setPeerTyping(false);
          }, 3500);
        }
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    source.addEventListener('message:new', handleNewMessage as EventListener);
    source.addEventListener(
      'message:updated',
      handleUpdatedMessage as EventListener
    );
    source.addEventListener(
      'message:deleted',
      handleDeletedMessage as EventListener
    );
    source.addEventListener('read', handleRead as EventListener);
    source.addEventListener('typing', handleTyping as EventListener);

    const syncInterval = setInterval(() => {
      void refreshContacts();
      const convId = activeConversationRef.current;
      if (convId) {
        fetchSupervisorConversationMessages(convId)
          .then((fresh) => {
            if (activeConversationRef.current === convId) {
              setMessages(fresh);
            }
          })
          .catch(() => undefined);
      }
    }, 3000);

    const presenceInterval = setInterval(() => {
      sendSupervisorPresenceHeartbeat().catch(() => undefined);
    }, 25000);

    return () => {
      source.close();
      clearInterval(syncInterval);
      clearInterval(presenceInterval);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [refreshContacts]);

  const sendMessage = useCallback(
    async (
      payload: SendChatMessagePayload,
      pendingFile?: File | null
    ): Promise<DirectChatMessage> => {
      const convId = activeConversationRef.current;
      if (!convId) {
        throw new Error('Select an academic advisor conversation first.');
      }

      let uploaded: ChatUploadedAttachment | null = null;
      if (pendingFile) {
        uploaded = await uploadSupervisorChatAttachment(pendingFile);
      }

      const created = await sendSupervisorChatMessage(convId, {
        ...payload,
        ...(uploaded
          ? {
              attachmentName: uploaded.attachmentName,
              attachmentUrl: uploaded.attachmentUrl,
              attachmentType: uploaded.attachmentType,
              attachmentSize: uploaded.attachmentSize,
            }
          : {}),
      });

      setMessages((prev) => mergeUniqueMessages(prev, created));
      void refreshContacts();
      return created;
    },
    [refreshContacts]
  );

  const editMessage = useCallback(
    async (messageId: string, content: string): Promise<DirectChatMessage> => {
      const updated = await editSupervisorChatMessage(messageId, content);
      setMessages((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      void refreshContacts();
      return updated;
    },
    [refreshContacts]
  );

  const deleteMessage = useCallback(
    async (messageId: string, scope: 'FOR_ME' | 'FOR_BOTH'): Promise<void> => {
      await deleteSupervisorChatMessage(messageId, scope);
      if (scope === 'FOR_ME') {
        setMessages((prev) => prev.filter((item) => item.id !== messageId));
      } else if (activeConversationRef.current) {
        const refreshed = await fetchSupervisorConversationMessages(
          activeConversationRef.current
        );
        setMessages(refreshed);
      }
      void refreshContacts();
    },
    [refreshContacts]
  );

  const forwardMessage = useCallback(
    async (messageId: string, targetPeerId: string): Promise<void> => {
      const created = await forwardSupervisorChatMessage(
        messageId,
        targetPeerId
      );
      if (created.conversationId === activeConversationRef.current) {
        setMessages((prev) => mergeUniqueMessages(prev, created));
      }
      void refreshContacts();
    },
    [refreshContacts]
  );

  const notifyTyping = useCallback((isTyping: boolean) => {
    const convId = activeConversationRef.current;
    if (!convId) return;
    sendSupervisorTypingStatus(convId, isTyping).catch(() => undefined);
  }, []);

  return {
    contacts,
    isLoadingContacts,
    contactsError,
    selectedAdvisorId,
    activeConversationId,
    messages,
    isLoadingMessages,
    messagesError,
    peerTyping,
    selectAdvisor,
    sendMessage,
    editMessage,
    deleteMessage,
    forwardMessage,
    notifyTyping,
    uploadAttachment: uploadSupervisorChatAttachment,
    refreshContacts,
  };
}
