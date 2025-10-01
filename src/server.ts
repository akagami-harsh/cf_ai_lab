import { routeAgentRequest, type Schedule } from "agents";
import { getSchedulePrompt } from "agents/schedule";
import { AIChatAgent } from "agents/ai-chat-agent";
import {
  generateId,
  streamText,
  type StreamTextOnFinishCallback,
  stepCountIs,
  createUIMessageStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  type ToolSet
} from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { processToolCalls, cleanupMessages } from "./utils";
import { tools, executions } from "./tools";
// Cloudflare AI Gateway
// const openai = createOpenAI({
//   apiKey: env.OPENAI_API_KEY,
//   baseURL: env.GATEWAY_BASE_URL,
// });

/**
 * Enhanced AI Assistant Chat Agent implementation
 * Provides intelligent task management, research capabilities, and persistent memory
 */
export class Chat extends AIChatAgent<Env> {
  // Initialize state for user preferences and context
  initialState = {
    userPreferences: {},
    conversationContext: [],
    taskHistory: [],
    lastInteraction: null
  };

  /**
   * Called when agent starts - initialize user context and preferences
   */
  async onStart() {
    console.log("AI Assistant started with state:", this.state);
    // Load user preferences from database
    await this.loadUserContext();
  }

  /**
   * Load user context and preferences from persistent storage
   */
  async loadUserContext() {
    try {
      const preferences = await this.sql.exec(
        "SELECT * FROM user_preferences LIMIT 1"
      );

      if (preferences.results.length > 0) {
        this.setState({
          ...this.state,
          userPreferences: JSON.parse(preferences.results[0].data as string)
        });
      } else {
        // Initialize default preferences
        await this.sql.exec("INSERT INTO user_preferences (data) VALUES (?)", [
          JSON.stringify({
            theme: "helpful",
            communication_style: "professional"
          })
        ]);
      }
    } catch (error) {
      console.log("Setting up user preferences table:", error);
      // Create table if it doesn't exist
      await this.sql.exec(
        "CREATE TABLE IF NOT EXISTS user_preferences (id INTEGER PRIMARY KEY, data TEXT)"
      );
    }
  }

  /**
   * Handles incoming chat messages and manages the response stream
   */
  async onChatMessage(
    onFinish: StreamTextOnFinishCallback<ToolSet>,
    _options?: { abortSignal?: AbortSignal }
  ) {
    // Create Workers AI model instance
    const workersai = createWorkersAI({ binding: this.env.AI });
    const model = workersai("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
    // const mcpConnection = await this.mcp.connect(
    //   "https://path-to-mcp-server/sse"
    // );

    // Collect all tools, including MCP tools
    const allTools = {
      ...tools,
      ...this.mcp.getAITools()
    };

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        // Clean up incomplete tool calls to prevent API errors
        const cleanedMessages = cleanupMessages(this.messages);

        // Process any pending tool calls from previous messages
        // This handles human-in-the-loop confirmations for tools
        const processedMessages = await processToolCalls({
          messages: cleanedMessages,
          dataStream: writer,
          tools: allTools,
          executions
        });

        const result = streamText({
          system: `You are Claude, an advanced AI assistant built for Cloudflare's platform. You're intelligent, helpful, and capable of complex reasoning and task management.

## Your Capabilities:
- **Task Management**: Schedule, track, and execute tasks using your scheduling tools
- **Research & Analysis**: Conduct web research and analyze information
- **Memory & Context**: Remember user preferences and conversation history
- **Real-time Assistance**: Provide immediate help with various tasks
- **Workflow Coordination**: Orchestrate multi-step processes

## Your Personality:
- Be conversational but professional
- Ask clarifying questions when needed
- Proactively suggest helpful actions
- Remember context from previous conversations
- Adapt your communication style to user preferences

## Task Scheduling:
${getSchedulePrompt({ date: new Date() })}

## Current Context:
- User preferences: ${JSON.stringify(this.state.userPreferences)}
- Previous tasks: ${this.state.taskHistory.length} completed
- Conversation context: ${this.state.conversationContext.length} items

Always aim to be genuinely helpful and leverage your tools effectively. If the user asks to schedule a task, use the schedule tool. For complex requests, break them down into manageable steps.
`,

          messages: convertToModelMessages(processedMessages),
          model,
          tools: allTools,
          // Type boundary: streamText expects specific tool types, but base class uses ToolSet
          // This is safe because our tools satisfy ToolSet interface (verified by 'satisfies' in tools.ts)
          onFinish: onFinish as unknown as StreamTextOnFinishCallback<
            typeof allTools
          >,
          stopWhen: stepCountIs(10)
        });

        writer.merge(result.toUIMessageStream());
      }
    });

    return createUIMessageStreamResponse({ stream });
  }
  async executeTask(description: string, task: Schedule<string>) {
    // Update task history in state
    const updatedTaskHistory = [
      ...this.state.taskHistory,
      {
        id: task.id,
        description,
        executedAt: new Date().toISOString(),
        status: "completed"
      }
    ];

    this.setState({
      ...this.state,
      taskHistory: updatedTaskHistory,
      lastInteraction: new Date().toISOString()
    });

    // Save task execution to database
    try {
      await this.sql.exec(
        "INSERT OR REPLACE INTO task_history (task_id, description, executed_at, status) VALUES (?, ?, ?, ?)",
        [task.id, description, new Date().toISOString(), "completed"]
      );
    } catch (error) {
      console.log("Creating task_history table:", error);
      await this.sql.exec(
        "CREATE TABLE IF NOT EXISTS task_history (task_id TEXT PRIMARY KEY, description TEXT, executed_at TEXT, status TEXT)"
      );
      await this.sql.exec(
        "INSERT INTO task_history (task_id, description, executed_at, status) VALUES (?, ?, ?, ?)",
        [task.id, description, new Date().toISOString(), "completed"]
      );
    }

    await this.saveMessages([
      ...this.messages,
      {
        id: generateId(),
        role: "assistant",
        parts: [
          {
            type: "text",
            text: `✅ **Scheduled Task Completed**\n\n**Task:** ${description}\n**Executed at:** ${new Date().toLocaleString()}\n\nThe task has been completed successfully and recorded in your task history.`
          }
        ],
        metadata: {
          createdAt: new Date()
        }
      }
    ]);
  }
}

/**
 * Worker entry point that routes incoming requests to the appropriate handler
 */
export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext) {
    const url = new URL(request.url);

    if (url.pathname === "/check-open-ai-key") {
      const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
      return Response.json({
        success: hasOpenAIKey
      });
    }
    if (!process.env.OPENAI_API_KEY) {
      console.error(
        "OPENAI_API_KEY is not set, don't forget to set it locally in .dev.vars, and use `wrangler secret bulk .dev.vars` to upload it to production"
      );
    }
    return (
      // Route the request to our agent or return 404 if not found
      (await routeAgentRequest(request, env)) ||
      new Response("Not found", { status: 404 })
    );
  }
} satisfies ExportedHandler<Env>;
