// Core data model types based on the specification

export interface User {
  userId: string;
  farcasterProfileId: string;
  createdAt: string;
  lastActiveAt: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
}

export interface Contact {
  contactId: string;
  userId: string;
  farcasterUserId: string;
  displayName: string;
  priorityScore: number;
  tags: string[];
  avatar?: string;
  bio?: string;
  lastInteraction?: string;
  relationshipType?: 'close_friend' | 'colleague' | 'acquaintance' | 'other';
  createdAt: string;
  updatedAt: string;
}

export interface ContactGroup {
  groupId: string;
  userId: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  contactIds: string[];
  color?: string;
  isDefault?: boolean;
}

// API Response types
export interface FarcasterProfile {
  fid: number;
  username: string;
  displayName: string;
  bio: string;
  pfpUrl: string;
  followerCount: number;
  followingCount: number;
}

export interface FarcasterConnection {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  bio: string;
  isFollowing: boolean;
  isFollower: boolean;
  mutualConnections: number;
}

// AI Analysis types
export interface ContactAnalysis {
  contactId: string;
  priorityScore: number;
  reasoning: string;
  suggestedTags: string[];
  relationshipInsights: string;
  recommendedActions: string[];
}

export interface PrioritizationRequest {
  userId: string;
  contactIds: string[];
  analysisType: 'communication_patterns' | 'engagement_frequency' | 'mutual_connections' | 'custom';
  customCriteria?: string;
}

// Payment types
export interface PaymentTransaction {
  transactionId: string;
  userId: string;
  amount: number; // in cents
  type: 'contact_prioritization' | 'group_creation';
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  metadata?: Record<string, any>;
}

// UI Component types
export interface ContactRowProps {
  contact: Contact;
  variant?: 'default' | 'prioritized';
  onSelect?: (contact: Contact) => void;
  onMessage?: (contact: Contact) => void;
  isSelected?: boolean;
}

export interface GroupTagProps {
  group: ContactGroup;
  variant?: 'default' | 'interactive';
  onClick?: (group: ContactGroup) => void;
  onRemove?: (group: ContactGroup) => void;
}

export interface ActionButtonProps {
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

// Frame types for Farcaster integration
export interface FrameMetadata {
  title: string;
  image: string;
  buttons: FrameButton[];
  postUrl: string;
  inputText?: string;
}

export interface FrameButton {
  label: string;
  action: 'post' | 'post_redirect' | 'link';
  target?: string;
}

export interface FrameRequest {
  untrustedData: {
    fid: number;
    url: string;
    messageHash: string;
    timestamp: number;
    network: number;
    buttonIndex: number;
    inputText?: string;
    castId?: {
      fid: number;
      hash: string;
    };
  };
  trustedData: {
    messageBytes: string;
  };
}

// Error types
export interface AppError {
  code: string;
  message: string;
  details?: any;
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: AppError;
  message?: string;
}

// Hook return types
export interface UseContactsReturn {
  contacts: Contact[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  createContact: (contact: Omit<Contact, 'contactId' | 'createdAt' | 'updatedAt'>) => Promise<Contact>;
  updateContact: (contactId: string, updates: Partial<Contact>) => Promise<Contact>;
  deleteContact: (contactId: string) => Promise<void>;
}

export interface UseGroupsReturn {
  groups: ContactGroup[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  createGroup: (group: Omit<ContactGroup, 'groupId' | 'createdAt' | 'updatedAt'>) => Promise<ContactGroup>;
  updateGroup: (groupId: string, updates: Partial<ContactGroup>) => Promise<ContactGroup>;
  deleteGroup: (groupId: string) => Promise<void>;
  addContactToGroup: (groupId: string, contactId: string) => Promise<void>;
  removeContactFromGroup: (groupId: string, contactId: string) => Promise<void>;
}

// Search and filter types
export interface ContactFilters {
  search?: string;
  tags?: string[];
  relationshipType?: Contact['relationshipType'];
  groupId?: string;
  priorityRange?: [number, number];
  sortBy?: 'displayName' | 'priorityScore' | 'lastInteraction' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
