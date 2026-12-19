export interface ChatContactStudentDTO {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
}

export interface ChatContactDTO {
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  students: ChatContactStudentDTO[];
  conversationId: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  isOnline: boolean;
  lastSeenAt: string | null;
}

export interface ChatMessageReplyDTO {
  id: string;
  senderName: string;
  content: string;
  attachmentName: string | null;
  isDeletedForAll: boolean;
}

export interface DirectMessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  isRead: boolean;
  readAt: string | null;
  editedAt: string | null;
  deletedForAllAt: string | null;
  forwardedFromId: string | null;
  replyToId: string | null;
  replyTo: ChatMessageReplyDTO | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  createdAt: string;
}

export interface OpenConversationResultDTO {
  conversationId: string;
  peerId: string;
  peerName: string;
  peerEmail: string;
  placementId: string | null;
  lastMessageAt: string | null;
}

export interface ChatUploadedAttachmentDTO {
  attachmentName: string;
  attachmentUrl: string;
  attachmentType: string;
  attachmentSize: number;
}

export interface SendMessageInput {
  content: string;
  replyToId?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

export interface EditMessageInput {
  content: string;
}

export interface DeleteMessageInput {
  scope: 'FOR_ME' | 'FOR_BOTH';
}

export interface ForwardMessageInput {
  targetPeerId: string;
}

export interface OpenConversationInput {
  peerId: string;
  placementId?: string;
}

export interface ListMessagesQueryInput {
  limit: number;
  before?: string;
}
