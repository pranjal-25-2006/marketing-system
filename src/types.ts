export type AgentId =
  | 'coordinator'
  | 'researcher'
  | 'scriptwriter'
  | 'video'
  | 'poster';

export type ChannelId = 'team-room' | AgentId;

export interface MarketingEmployee {
  id: AgentId;
  name: string;
  role: string;
  stepLabel: string;
  tagline: string;
  description: string;
  quickPrompts: string[];
}

export interface DeliverableAttachment {
  taskId: string;
  stepType: 'plan' | 'research' | 'script' | 'video' | 'post';
  title: string;
  content: string;
  requiresApproval?: boolean;
}

export interface ChatMessage {
  id: string;
  channelId: ChannelId;
  sender: 'user' | AgentId;
  senderName: string;
  senderRole: string;
  text: string;
  attachment?: DeliverableAttachment;
  timestamp: string;
  speedMs?: number;
}

export interface MarketingTask {
  id: string;
  topic: string;
  status: 'working' | 'needs_approval' | 'approved';
  currentStep: number; // 0: coordinator, 1: research, 2: script, 3: video, 4: post ready
  researchNotes: string;
  scriptText: string;
  videoPlan: string;
  finalPost: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingWorkspaceState {
  employees: MarketingEmployee[];
  messages: ChatMessage[];
  tasks: MarketingTask[];
  totalSpentUsd: number;
}
