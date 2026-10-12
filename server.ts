import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AgentId,
  ChannelId,
  ChatMessage,
  MarketingEmployee,
  MarketingTask,
  MarketingWorkspaceState,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATE_FILE = path.join(__dirname, 'marketing-workspace.json');

function getAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const MARKETING_EMPLOYEES: MarketingEmployee[] = [
  {
    id: 'coordinator',
    name: 'Alex',
    role: 'CEO & Team Coordinator',
    stepLabel: 'Manager',
    tagline: 'Assigns your ideas to the team, tracks progress, and gives your daily brief.',
    description:
      'Tell Alex what you want to promote in plain English. Alex will organize Maya, Leo, Chloe, and Sam to research, script, plan the video, and draft your posts.',
    quickPrompts: [
      'Make a viral Reel & LinkedIn post on how AI saves dentists 10 hours a week',
      'Create a campaign showing how we automate invoice entry for logistics companies',
      'Give me my daily marketing brief and what needs my approval today',
    ],
  },
  {
    id: 'researcher',
    name: 'Maya',
    role: 'Market & Trend Researcher',
    stepLabel: 'Step 1 · Research',
    tagline: 'Finds viral hooks, customer pain points, and trending topics.',
    description:
      'Chat with Maya anytime you need content ideas, competitor research, or catchy hook angles for your AI agency.',
    quickPrompts: [
      'Give me 5 viral video ideas for our AI automation agency',
      'What are the biggest complaints small businesses have about missed phone calls?',
      'Write 5 scroll-stopping hooks about replacing manual spreadsheets with AI',
    ],
  },
  {
    id: 'scriptwriter',
    name: 'Leo',
    role: 'Video & Story Scriptwriter',
    stepLabel: 'Step 2 · Script',
    tagline: 'Writes punchy 45–60 second Reels, TikToks, and YouTube Shorts scripts.',
    description:
      'Leo turns research into conversational word-for-word scripts that sound like a real human founder—never like a robot.',
    quickPrompts: [
      'Write a 45-second Reel script about an AI voice receptionist that books appointments',
      'Rewrite my hook so it sounds more casual and punchy',
      'Write a short case-study script showing before and after AI automation',
    ],
  },
  {
    id: 'video',
    name: 'Chloe',
    role: 'Video & Visual Director',
    stepLabel: 'Step 3 · Video',
    tagline: 'Plans simple camera shots, screen recordings, and AI video prompts.',
    description:
      'Chloe tells you exactly what to show on screen for every second of your video and gives you copy-paste AI video prompts.',
    quickPrompts: [
      'What should I show on screen for a 45-second video about AI lead follow-up?',
      'Write 3 copy-paste AI B-roll video prompts for a busy office vs calm automated office',
      'Give me a simple CapCut editing checklist for a talking-head founder Reel',
    ],
  },
  {
    id: 'poster',
    name: 'Sam',
    role: 'Social Media & Post Manager',
    stepLabel: 'Step 4 · Post',
    tagline: 'Writes ready-to-publish LinkedIn posts, X threads, and captions.',
    description:
      'Sam packages everything into ready-to-copy posts for LinkedIn, X/Twitter, and Instagram, and waits for your final approval.',
    quickPrompts: [
      'Write a LinkedIn post about how we built an AI workflow that runs for $0.05/day',
      'Turn this idea into a 4-part X/Twitter thread that gets DMs',
      'Write an Instagram Reel caption with a "Comment AI" call to action',
    ],
  },
];

function getInitialState(): MarketingWorkspaceState {
  const sampleTaskId = 'task-sample-1';
  return {
    employees: MARKETING_EMPLOYEES,
    totalSpentUsd: 0.0008,
    tasks: [
      {
        id: sampleTaskId,
        topic: '24/7 AI Receptionist for Local Clinics & MedSpas',
        status: 'needs_approval',
        currentStep: 4,
        researchNotes: `• Target Audience: Clinic & MedSpa owners losing $10k+/mo from missed after-hours calls.\n• Top Viral Hook: "We called 20 MedSpas after 6 PM—17 went straight to voicemail. Here is how a $0.10 AI receptionist books those patients automatically."`,
        scriptText: `[0:00–0:05 HOOK]: "I called 20 local clinics after 6 PM yesterday. 17 of them sent me straight to voicemail."\n\n[0:05–0:20 PROBLEM]: "When someone wants to book a $500 treatment after work and hits voicemail, they don't leave a message—they call the next clinic on Google."\n\n[0:20–0:40 SOLUTION]: "Watch what happens when you text or call our AI Receptionist instead. Within 8 seconds, it answers questions naturally, checks the clinic calendar, and locks in the appointment."\n\n[0:40–0:50 CTA]: "Comment 'CLINIC' below and I'll send you a live phone number so you can test the AI receptionist yourself."`,
        videoPlan: `Scene 1 (0–5s): Hold up your phone showing 17 missed-call voicemails.\nScene 2 (5–20s): Split-screen showing a patient texting at 7:30 PM and getting an instant reply.\nScene 3 (20–40s): Screen recording of Google Calendar automatically filling up with new appointments.\nCopy-Paste AI Video Prompt: "Clean modern dental clinic reception desk at night, warm ambient lighting, smartphone screen glowing with an incoming appointment confirmation, cinematic 9:16"`,
        finalPost: `LINKEDIN POST:\nYesterday we mystery-called 20 MedSpas and dental clinics after 6:00 PM.\n\n17 of them went straight to voicemail.\n\nMost clinic owners spend thousands on Google and Instagram ads, only to lose half their leads because nobody answers the phone after 5:30 PM.\n\nSo we built an AI Receptionist that:\n1. Replies to missed calls & web inquiries via text/voice in 8 seconds\n2. Answers pricing & treatment questions naturally\n3. Books the patient directly into the clinic's calendar\n\nCost to run? Less than $0.15 a day.\n\nWant to test it on your own phone? Comment "CLINIC" or DM me and I'll send you the live demo link.\n\n---\nINSTAGRAM / YOUTUBE SHORT CAPTION:\nStop losing after-hours leads to voicemail. Comment "CLINIC" and I'll DM you the live demo! #AIAutomation #MedSpaMarketing #SmallBusinessAI`,
        createdAt: '2026-10-12T05:00:00Z',
        updatedAt: '2026-10-12T05:01:00Z',
      },
    ],
    messages: [
      {
        id: 'msg-welcome-1',
        channelId: 'team-room',
        sender: 'coordinator',
        senderName: 'Alex',
        senderRole: 'CEO & Team Coordinator',
        text: "Hey Boss! Welcome to your Marketing War Room. You don't need any complicated menus—just tell me what topic or offer you want to promote below, and I'll have Maya (Research), Leo (Script), Chloe (Video), and Sam (Posts) build the whole campaign for you right here in chat.",
        timestamp: '2026-10-12T05:00:00Z',
        speedMs: 310,
      },
      {
        id: 'msg-welcome-2',
        channelId: 'team-room',
        sender: 'poster',
        senderName: 'Sam',
        senderRole: 'Social Media & Post Manager',
        text: 'We also just finished your campaign on "24/7 AI Receptionist for Local Clinics & MedSpas". Check out the final post below—click Approve whenever you are happy with it, or tell me in chat what you want changed!',
        attachment: {
          taskId: sampleTaskId,
          stepType: 'post',
          title: 'Ready Post: 24/7 AI Receptionist for Local Clinics & MedSpas',
          content: `LINKEDIN POST:\nYesterday we mystery-called 20 MedSpas and dental clinics after 6:00 PM.\n\n17 of them went straight to voicemail.\n\nMost clinic owners spend thousands on Google and Instagram ads, only to lose half their leads because nobody answers the phone after 5:30 PM.\n\nSo we built an AI Receptionist that:\n1. Replies to missed calls & web inquiries via text/voice in 8 seconds\n2. Answers pricing & treatment questions naturally\n3. Books the patient directly into the clinic's calendar\n\nCost to run? Less than $0.15 a day.\n\nWant to test it on your own phone? Comment "CLINIC" or DM me and I'll send you the live demo link.`,
          requiresApproval: true,
        },
        timestamp: '2026-10-12T05:01:00Z',
        speedMs: 420,
      },
    ],
  };
}

function loadState(): MarketingWorkspaceState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as MarketingWorkspaceState;
      parsed.employees = MARKETING_EMPLOYEES;
      return parsed;
    }
  } catch (e) {
    console.error('Error reading marketing state, using initial seed:', e);
  }
  const initial = getInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: MarketingWorkspaceState): void {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving marketing state:', e);
  }
}

async function generateFastReply(
  systemPrompt: string,
  userPrompt: string,
  fallbackText: string
): Promise<{ text: string; costUsd: number; speedMs: number }> {
  const start = Date.now();
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      throw new Error('NO_KEY');
    }
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      },
    });
    const inTokens = response.usageMetadata?.promptTokenCount || 150;
    const outTokens = response.usageMetadata?.candidatesTokenCount || 220;
    const costUsd = Number(((inTokens / 1_000_000) * 0.075 + (outTokens / 1_000_000) * 0.3).toFixed(6));
    return {
      text: response.text || fallbackText,
      costUsd,
      speedMs: Date.now() - start,
    };
  } catch (_err) {
    return {
      text: fallbackText,
      costUsd: 0.00009,
      speedMs: Math.max(280, Date.now() - start),
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. GET state
  app.get('/api/marketing/state', (_req: Request, res: Response) => {
    const state = loadState();
    res.json(state);
  });

  // 2. POST direct chat message (either in a 1-on-1 employee chat or general conversation)
  app.post('/api/marketing/chat', async (req: Request, res: Response) => {
    const state = loadState();
    const { channelId, message } = req.body as { channelId: ChannelId; message: string };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      channelId,
      sender: 'user',
      senderName: 'You (Founder)',
      senderRole: 'Founder',
      text: message.trim(),
      timestamp: new Date().toISOString(),
    };
    state.messages.push(userMsg);

    // Determine which employee should answer
    let targetAgentId: AgentId = channelId === 'team-room' ? 'coordinator' : channelId;
    const lower = message.toLowerCase();
    if (channelId === 'team-room') {
      if (lower.includes('maya') || lower.includes('research') || lower.includes('idea')) {
        targetAgentId = 'researcher';
      } else if (lower.includes('leo') || lower.includes('script')) {
        targetAgentId = 'scriptwriter';
      } else if (lower.includes('chloe') || lower.includes('video') || lower.includes('scene')) {
        targetAgentId = 'video';
      } else if (lower.includes('sam') || lower.includes('linkedin') || lower.includes('post') || lower.includes('twitter')) {
        targetAgentId = 'poster';
      }
    }

    const employee =
      MARKETING_EMPLOYEES.find((e) => e.id === targetAgentId) || MARKETING_EMPLOYEES[0];

    const recentHistory = state.messages
      .filter((m) => m.channelId === channelId)
      .slice(-6)
      .map((m) => `${m.senderName}: ${m.text}`)
      .join('\n');

    const systemPrompt = `You are ${employee.name}, the ${employee.role} at the user's solo AI Automation Agency.
Speak like a fast, friendly, super-helpful human teammate on Slack/Telegram (like a Groq bot).
NEVER use confusing technical jargon. Keep your answer clear, actionable, and easy to read with simple bullet points.
Your specialty: ${employee.description}`;

    const fallbackReply = `Got it! Here is what I put together for you on "${message.trim()}":\n\n• **Angle 1**: Show a 30-second before/after comparison of how much time a business owner saves.\n• **Angle 2**: Focus on a real dollar number (e.g., saving 12 hours a week or recovering 5 missed leads).\n• **Call to Action**: Tell viewers to comment a single keyword so we can DM them a live demo.\n\nWant me to run the full 4-step Marketing Team (Research → Script → Video → Post) on this topic? Just click "Assign to Full Team" below!`;

    const result = await generateFastReply(
      systemPrompt,
      `Recent chat:\n${recentHistory}\n\nFounder says: ${message.trim()}`,
      fallbackReply
    );

    const botMsg: ChatMessage = {
      id: `msg-${Date.now()}-b`,
      channelId,
      sender: employee.id,
      senderName: employee.name,
      senderRole: employee.role,
      text: result.text,
      timestamp: new Date().toISOString(),
      speedMs: result.speedMs,
    };

    state.messages.push(botMsg);
    state.totalSpentUsd = Number((state.totalSpentUsd + result.costUsd).toFixed(6));
    saveState(state);

    res.json({ userMsg, botMsg, state });
  });

  // 3. POST start a full 4-step Marketing Team assignment in the Team War Room
  app.post('/api/marketing/start-campaign', (req: Request, res: Response) => {
    const state = loadState();
    const { topic } = req.body as { topic: string };

    if (!topic || !topic.trim()) {
      res.status(400).json({ error: 'Topic is required' });
      return;
    }

    const cleanTopic = topic.trim();

    // 1. Add user's assignment message in the Team Room
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      channelId: 'team-room',
      sender: 'user',
      senderName: 'You (Founder)',
      senderRole: 'Founder',
      text: `Team Assignment: ${cleanTopic}`,
      timestamp: new Date().toISOString(),
    };
    state.messages.push(userMsg);

    // 2. Create the task on the Marketing Task Board
    const newTask: MarketingTask = {
      id: `task-${Date.now()}`,
      topic: cleanTopic,
      status: 'working',
      currentStep: 0,
      researchNotes: '',
      scriptText: '',
      videoPlan: '',
      finalPost: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.tasks.unshift(newTask);

    // 3. Alex (CEO Coordinator) replies immediately to kick off the chain
    const alexMsg: ChatMessage = {
      id: `msg-${Date.now()}-alex`,
      channelId: 'team-room',
      sender: 'coordinator',
      senderName: 'Alex',
      senderRole: 'CEO & Team Coordinator',
      text: `On it, Boss! I added "${cleanTopic}" to our Marketing Board and briefed the team.\n\n1. Maya will find the best audience hooks\n2. Leo will write the 45-second video script\n3. Chloe will plan the video scenes & prompts\n4. Sam will draft the final LinkedIn & social posts for your approval.\n\n@Maya — kick us off with the research!`,
      timestamp: new Date().toISOString(),
      speedMs: 190,
    };
    state.messages.push(alexMsg);

    saveState(state);
    res.json({ task: newTask, state });
  });

  // 4. POST run a specific step (1: Maya Research, 2: Leo Script, 3: Chloe Video, 4: Sam Post)
  app.post('/api/marketing/run-step', async (req: Request, res: Response) => {
    const state = loadState();
    const { taskId, stepNumber } = req.body as { taskId: string; stepNumber: number };
    const task = state.tasks.find((t) => t.id === taskId);

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    if (stepNumber === 1) {
      // STEP 1: MAYA (RESEARCHER)
      const fallbackResearch = `• **Who We Are Talking To**: Busy business owners who are tired of doing repetitive manual work every day.\n• **Why They Care**: They are losing leads and wasting 10+ hours every week on tasks an AI automation can do in 5 seconds.\n• **Viral Hook #1**: "Stop hiring more admin staff to copy-paste data—here is how a $0.10 AI workflow does it automatically."\n• **Viral Hook #2**: "I audited how small businesses handle "${task.topic}" and found why 60% of leads slip through the cracks."`;

      const resGen = await generateFastReply(
        'You are Maya, the Market Researcher for an AI Automation Agency. Write in plain, simple, zero-jargon English. Give 1 target audience pain point and 3 punchy viral video hooks. Keep it under 130 words.',
        `Campaign Topic: "${task.topic}". Write the quick research brief and 3 catchy hooks so Leo can write the script next.`,
        fallbackResearch
      );

      task.researchNotes = resGen.text;
      task.currentStep = 1;
      task.updatedAt = new Date().toISOString();

      const mayaMsg: ChatMessage = {
        id: `msg-${Date.now()}-maya`,
        channelId: 'team-room',
        sender: 'researcher',
        senderName: 'Maya',
        senderRole: 'Market & Trend Researcher',
        text: `I just finished the research and hooks for "${task.topic}"! Passing this over to @Leo to write the video script.`,
        attachment: {
          taskId: task.id,
          stepType: 'research',
          title: `Step 1 · Research & Hooks (${task.topic})`,
          content: resGen.text,
        },
        timestamp: new Date().toISOString(),
        speedMs: resGen.speedMs,
      };
      state.messages.push(mayaMsg);
      state.totalSpentUsd = Number((state.totalSpentUsd + resGen.costUsd).toFixed(6));
    } else if (stepNumber === 2) {
      // STEP 2: LEO (SCRIPTWRITER)
      const fallbackScript = `[0:00–0:05 | HOOK]\n"If you're still handling ${task.topic} manually, you're leaving thousands of dollars on the table every single month."\n\n[0:05–0:20 | THE PROBLEM]\n"Most businesses take hours to respond or spend all afternoon copying details between apps. By the time you follow up, the customer has already moved on."\n\n[0:20–0:40 | THE AI SOLUTION]\n"Look at this workflow we just built. The second a request comes in, our AI reads the details, updates your system, and replies to the customer in under 10 seconds."\n\n[0:40–0:50 | CALL TO ACTION]\n"Comment 'DEMO' below and I'll send you the exact blueprint so you can try it yourself."`;

      const resGen = await generateFastReply(
        'You are Leo, the Video Scriptwriter for an AI Automation Agency. Write a conversational, human-sounding 45-second Reel/TikTok/Short script broken into [HOOK], [PROBLEM], [SOLUTION], and [CALL TO ACTION]. Zero technical jargon. Under 160 words.',
        `Topic: "${task.topic}"\nMaya's Research:\n${task.researchNotes}\n\nWrite the word-for-word spoken script.`,
        fallbackScript
      );

      task.scriptText = resGen.text;
      task.currentStep = 2;
      task.updatedAt = new Date().toISOString();

      const leoMsg: ChatMessage = {
        id: `msg-${Date.now()}-leo`,
        channelId: 'team-room',
        sender: 'scriptwriter',
        senderName: 'Leo',
        senderRole: 'Video & Story Scriptwriter',
        text: `Here is the 45-second script based on Maya's hooks! @Chloe — over to you for the camera shots and AI video prompts.`,
        attachment: {
          taskId: task.id,
          stepType: 'script',
          title: `Step 2 · 45-Second Video Script`,
          content: resGen.text,
        },
        timestamp: new Date().toISOString(),
        speedMs: resGen.speedMs,
      };
      state.messages.push(leoMsg);
      state.totalSpentUsd = Number((state.totalSpentUsd + resGen.costUsd).toFixed(6));
    } else if (stepNumber === 3) {
      // STEP 3: CHLOE (VIDEO DIRECTOR)
      const fallbackVideo = `• **Scene 1 (0–5s)**: Talking to camera holding your phone or pointing at a messy spreadsheet.\n• **Scene 2 (5–20s)**: Quick screen recording showing a real message coming in and the AI replying automatically.\n• **Scene 3 (20–45s)**: Show the booked calendar slot or clean dashboard result.\n• **Copy-Paste AI B-Roll Prompt**: "Cinematic close-up of a modern laptop on a clean wooden desk showing an automated calendar booking notification, warm morning light, vertical 9:16 video."`;

      const resGen = await generateFastReply(
        'You are Chloe, the Video Director. Give 3 super simple visual scene instructions (what to show on screen) plus 1 copy-paste AI video generator prompt. Plain English only, under 130 words.',
        `Topic: "${task.topic}"\nLeo's Script:\n${task.scriptText}\n\nCreate the simple visual shot list and AI video prompt.`,
        fallbackVideo
      );

      task.videoPlan = resGen.text;
      task.currentStep = 3;
      task.updatedAt = new Date().toISOString();

      const chloeMsg: ChatMessage = {
        id: `msg-${Date.now()}-chloe`,
        channelId: 'team-room',
        sender: 'video',
        senderName: 'Chloe',
        senderRole: 'Video & Visual Director',
        text: `Visual shot list and copy-paste AI video prompt are ready! @Sam — wrap this up into ready-to-post social copy for the Boss.`,
        attachment: {
          taskId: task.id,
          stepType: 'video',
          title: `Step 3 · Visual Scenes & AI Video Prompt`,
          content: resGen.text,
        },
        timestamp: new Date().toISOString(),
        speedMs: resGen.speedMs,
      };
      state.messages.push(chloeMsg);
      state.totalSpentUsd = Number((state.totalSpentUsd + resGen.costUsd).toFixed(6));
    } else if (stepNumber === 4) {
      // STEP 4: SAM (POST MANAGER)
      const fallbackPost = `LINKEDIN POST:\nMost business owners don't have a lead problem—they have a speed and follow-up problem.\n\nWhen it comes to ${task.topic}, doing it by hand means hours of wasted time and missed opportunities.\n\nHere is how our AI automation fixes it in 3 steps:\n1. Instant response the second a lead or request comes in\n2. Automatic data entry and scheduling with zero human error\n3. Runs 24/7 for pennies a day\n\nWant to see this running live for your business? Comment "AUTO" below or DM me and I'll send you a 2-minute walkthrough.\n\n---\nINSTAGRAM / YOUTUBE CAPTION:\nStop doing this by hand! Comment "AUTO" and I'll DM you the exact workflow. #AIAutomation #BusinessGrowth #TimeSaver`;

      const resGen = await generateFastReply(
        'You are Sam, the Social Media Manager. Write a ready-to-copy LinkedIn post and a short Instagram/YouTube Reel caption based on the team campaign. Keep it punchy, clear, and conversational. Under 180 words.',
        `Topic: "${task.topic}"\nResearch: ${task.researchNotes}\nScript: ${task.scriptText}\n\nWrite the final LinkedIn post and short video caption ready for the founder to approve.`,
        fallbackPost
      );

      task.finalPost = resGen.text;
      task.currentStep = 4;
      task.status = 'needs_approval';
      task.updatedAt = new Date().toISOString();

      const samMsg: ChatMessage = {
        id: `msg-${Date.now()}-sam`,
        channelId: 'team-room',
        sender: 'poster',
        senderName: 'Sam',
        senderRole: 'Social Media & Post Manager',
        text: `All done, Boss! Your LinkedIn post and video caption for "${task.topic}" are ready below. You can edit the text or click **Approve & Save Post** right here!`,
        attachment: {
          taskId: task.id,
          stepType: 'post',
          title: `Step 4 · Final Post Package (${task.topic})`,
          content: resGen.text,
          requiresApproval: true,
        },
        timestamp: new Date().toISOString(),
        speedMs: resGen.speedMs,
      };
      state.messages.push(samMsg);
      state.totalSpentUsd = Number((state.totalSpentUsd + resGen.costUsd).toFixed(6));
    }

    saveState(state);
    res.json({ task, state });
  });

  // 5. POST approve final post
  app.post('/api/marketing/approve-task', (req: Request, res: Response) => {
    const state = loadState();
    const { taskId, editedPost } = req.body as { taskId: string; editedPost?: string };
    const task = state.tasks.find((t) => t.id === taskId);

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    if (editedPost && editedPost.trim()) {
      task.finalPost = editedPost.trim();
    }
    task.status = 'approved';
    task.updatedAt = new Date().toISOString();

    const confirmMsg: ChatMessage = {
      id: `msg-${Date.now()}-approve`,
      channelId: 'team-room',
      sender: 'coordinator',
      senderName: 'Alex',
      senderRole: 'CEO & Team Coordinator',
      text: `Awesome! You approved "${task.topic}". I've saved the final script, video plan, and social posts to your Approved Posts list on the right so you can copy them anytime.`,
      timestamp: new Date().toISOString(),
      speedMs: 140,
    };
    state.messages.push(confirmMsg);

    saveState(state);
    res.json({ task, state });
  });

  // 6. POST reset workspace
  app.post('/api/marketing/reset', (_req: Request, res: Response) => {
    const initial = getInitialState();
    saveState(initial);
    res.json(initial);
  });

  // Serve Vite in dev or static files in prod
  const isProd =
    process.env.NODE_ENV === 'production' ||
    fs.existsSync(path.join(__dirname, 'dist', 'index.html'));
  if (!isProd || process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Marketing AI Team Bot server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
