/**
 * Enhanced tool definitions for the CF AI Lab Assistant
 * Includes task management, research, memory, and workflow tools
 */
import { tool, type ToolSet } from "ai";
import { z } from "zod/v3";

import type { Chat } from "./server";
import { getCurrentAgent } from "agents";
import { scheduleSchema } from "agents/schedule";

/**
 * Weather information tool that requires human confirmation
 * When invoked, this will present a confirmation dialog to the user
 */
const getWeatherInformation = tool({
  description: "show the weather in a given city to the user",
  inputSchema: z.object({ city: z.string() })
  // Omitting execute function makes this tool require human confirmation
});

/**
 * Local time tool that executes automatically
 * Since it includes an execute function, it will run without user confirmation
 * This is suitable for low-risk operations that don't need oversight
 */
const getLocalTime = tool({
  description: "get the local time for a specified location",
  inputSchema: z.object({ location: z.string() }),
  execute: async ({ location }) => {
    console.log(`Getting local time for ${location}`);
    return "10am";
  }
});

const scheduleTask = tool({
  description: "A tool to schedule a task to be executed at a later time",
  inputSchema: scheduleSchema,
  execute: async ({ when, description }) => {
    // we can now read the agent context from the ALS store
    const { agent } = getCurrentAgent<Chat>();

    function throwError(msg: string): string {
      throw new Error(msg);
    }
    if (when.type === "no-schedule") {
      return "Not a valid schedule input";
    }
    const input =
      when.type === "scheduled"
        ? when.date // scheduled
        : when.type === "delayed"
          ? when.delayInSeconds // delayed
          : when.type === "cron"
            ? when.cron // cron
            : throwError("not a valid schedule input");
    try {
      agent!.schedule(input!, "executeTask", description);
    } catch (error) {
      console.error("error scheduling task", error);
      return `Error scheduling task: ${error}`;
    }
    return `Task scheduled for type "${when.type}" : ${input}`;
  }
});

/**
 * Tool to list all scheduled tasks
 * This executes automatically without requiring human confirmation
 */
const getScheduledTasks = tool({
  description: "List all tasks that have been scheduled",
  inputSchema: z.object({}),
  execute: async () => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      const tasks = agent!.getSchedules();
      if (!tasks || tasks.length === 0) {
        return "No scheduled tasks found.";
      }
      return tasks;
    } catch (error) {
      console.error("Error listing scheduled tasks", error);
      return `Error listing scheduled tasks: ${error}`;
    }
  }
});

/**
 * Tool to cancel a scheduled task by its ID
 * This executes automatically without requiring human confirmation
 */
const cancelScheduledTask = tool({
  description: "Cancel a scheduled task using its ID",
  inputSchema: z.object({
    taskId: z.string().describe("The ID of the task to cancel")
  }),
  execute: async ({ taskId }) => {
    const { agent } = getCurrentAgent<Chat>();
    try {
      await agent!.cancelSchedule(taskId);
      return `Task ${taskId} has been successfully canceled.`;
    } catch (error) {
      console.error("Error canceling scheduled task", error);
      return `Error canceling task ${taskId}: ${error}`;
    }
  }
});

/**
 * Research tool for conducting web research and gathering information
 * Requires human confirmation for external requests
 */
const conductResearch = tool({
  description:
    "Conduct research on a topic by searching for information online",
  inputSchema: z.object({
    topic: z.string().describe("The topic to research"),
    depth: z
      .enum(["basic", "detailed", "comprehensive"])
      .describe("How thorough the research should be")
  })
  // No execute function - requires confirmation
});

/**
 * Memory management tool for storing important information
 * Executes automatically as it's safe internal state management
 */
const saveToMemory = tool({
  description: "Save important information to memory for future reference",
  inputSchema: z.object({
    key: z.string().describe("A unique identifier for this information"),
    value: z.string().describe("The information to store"),
    category: z
      .enum(["personal", "work", "preference", "fact", "other"])
      .describe("Category of information")
  }),
  execute: async ({ key, value, category }) => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      await agent!.sql.exec(
        "INSERT OR REPLACE INTO memory_store (key, value, category, created_at) VALUES (?, ?, ?, ?)",
        [key, value, category, new Date().toISOString()]
      );

      return `Information saved to memory under key "${key}" in category "${category}".`;
    } catch (error) {
      console.log("Creating memory_store table:", error);
      await agent!.sql.exec(
        "CREATE TABLE IF NOT EXISTS memory_store (key TEXT PRIMARY KEY, value TEXT, category TEXT, created_at TEXT)"
      );
      await agent!.sql.exec(
        "INSERT INTO memory_store (key, value, category, created_at) VALUES (?, ?, ?, ?)",
        [key, value, category, new Date().toISOString()]
      );
      return `Memory store initialized and information saved under key "${key}".`;
    }
  }
});

/**
 * Retrieve information from memory
 */
const retrieveFromMemory = tool({
  description: "Retrieve previously saved information from memory",
  inputSchema: z.object({
    key: z.string().describe("The key to look up").optional(),
    category: z
      .enum(["personal", "work", "preference", "fact", "other"])
      .describe("Category to search in")
      .optional(),
    search: z
      .string()
      .describe("Search term to find in stored values")
      .optional()
  }),
  execute: async ({ key, category, search }) => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      let query = "SELECT * FROM memory_store WHERE 1=1";
      const params: (string | number)[] = [];

      if (key) {
        query += " AND key = ?";
        params.push(key);
      }

      if (category) {
        query += " AND category = ?";
        params.push(category);
      }

      if (search) {
        query += " AND (value LIKE ? OR key LIKE ?)";
        params.push(`%${search}%`, `%${search}%`);
      }

      query += " ORDER BY created_at DESC LIMIT 10";

      const results = await agent!.sql.exec(query, params);

      if (results.results.length === 0) {
        return "No matching information found in memory.";
      }

      return results.results
        .map(
          (row) =>
            `**${row.key}** (${row.category}): ${row.value} [${new Date(row.created_at as string).toLocaleDateString()}]`
        )
        .join("\n\n");
    } catch (error) {
      console.error("Error retrieving from memory:", error);
      return "Memory store not yet initialized or error occurred.";
    }
  }
});

/**
 * Update user preferences
 */
const updatePreferences = tool({
  description: "Update user preferences and settings",
  inputSchema: z.object({
    preference: z
      .string()
      .describe(
        "The preference to update (e.g., 'communication_style', 'theme', 'reminder_frequency')"
      ),
    value: z.string().describe("The new value for this preference")
  }),
  execute: async ({ preference, value }) => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      // Get current preferences
      const currentPrefs = agent!.state.userPreferences || {};
      const updatedPrefs = { ...currentPrefs, [preference]: value };

      // Update state
      agent!.setState({
        ...agent!.state,
        userPreferences: updatedPrefs
      });

      // Save to database
      await agent!.sql.exec(
        "UPDATE user_preferences SET data = ? WHERE id = 1",
        [JSON.stringify(updatedPrefs)]
      );

      return `Preference "${preference}" updated to "${value}". I'll remember this for our future interactions.`;
    } catch (error) {
      console.error("Error updating preferences:", error);
      return `Error updating preference: ${error}`;
    }
  }
});

/**
 * Get task history and analytics
 */
const getTaskHistory = tool({
  description: "Get history of completed tasks and basic analytics",
  inputSchema: z.object({
    limit: z
      .number()
      .min(1)
      .max(50)
      .default(10)
      .describe("Number of recent tasks to retrieve"),
    includeStats: z
      .boolean()
      .default(true)
      .describe("Whether to include completion statistics")
  }),
  execute: async ({ limit, includeStats }) => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      const tasks = await agent!.sql.exec(
        "SELECT * FROM task_history ORDER BY executed_at DESC LIMIT ?",
        [limit]
      );

      let response = `## Recent Task History (${tasks.results.length} tasks)\n\n`;

      if (tasks.results.length === 0) {
        response += "No completed tasks found.";
        return response;
      }

      tasks.results.forEach((task, index) => {
        const date = new Date(task.executed_at as string).toLocaleDateString();
        response += `${index + 1}. **${task.description}** - ${date} \u2705\n`;
      });

      if (includeStats) {
        const total = await agent!.sql.exec(
          "SELECT COUNT(*) as count FROM task_history"
        );
        const thisWeek = await agent!.sql.exec(
          "SELECT COUNT(*) as count FROM task_history WHERE executed_at > datetime('now', '-7 days')"
        );

        response += `\n## Statistics\n`;
        response += `- **Total completed tasks:** ${total.results[0].count}\n`;
        response += `- **This week:** ${thisWeek.results[0].count}\n`;
      }

      return response;
    } catch (error) {
      console.error("Error getting task history:", error);
      return "Task history not available yet - no tasks have been completed.";
    }
  }
});

/**
 * Execute a complex workflow for multi-step tasks
 * Requires confirmation as it involves external processing
 */
const executeWorkflow = tool({
  description:
    "Execute a multi-step workflow for complex tasks like research + analysis + reporting",
  inputSchema: z.object({
    workflowType: z
      .enum([
        "research_and_report",
        "data_analysis",
        "task_automation",
        "custom"
      ])
      .describe("Type of workflow to execute"),
    description: z
      .string()
      .describe("Description of what the workflow should accomplish"),
    parameters: z.object({
      topic: z.string().optional().describe("Main topic or subject"),
      depth: z
        .enum(["basic", "detailed", "comprehensive"])
        .optional()
        .describe("Depth of analysis"),
      format: z
        .enum(["summary", "detailed", "presentation"])
        .optional()
        .describe("Output format"),
      steps: z
        .array(z.string())
        .optional()
        .describe("Custom steps for the workflow")
    })
  })
  // No execute function - requires confirmation for complex workflows
});

/**
 * Export all available tools
 * These will be provided to the AI model to describe available capabilities
 */
export const tools = {
  getWeatherInformation,
  getLocalTime,
  scheduleTask,
  getScheduledTasks,
  cancelScheduledTask,
  conductResearch,
  saveToMemory,
  retrieveFromMemory,
  updatePreferences,
  getTaskHistory,
  executeWorkflow
} satisfies ToolSet;

/**
 * Implementation of confirmation-required tools
 * This object contains the actual logic for tools that need human approval
 * Each function here corresponds to a tool above that doesn't have an execute function
 */
export const executions = {
  getWeatherInformation: async ({ city }: { city: string }) => {
    console.log(`Getting weather information for ${city}`);
    return `The weather in ${city} is sunny and 72°F with light clouds. Perfect for outdoor activities!`;
  },

  conductResearch: async ({
    topic,
    depth
  }: {
    topic: string;
    depth: "basic" | "detailed" | "comprehensive";
  }) => {
    console.log(`Conducting ${depth} research on: ${topic}`);

    // Simulate research based on depth level
    let response = `# Research Results: ${topic}\n\n`;

    if (depth === "basic") {
      response += `## Overview\n`;
      response += `Here's a basic overview of ${topic}:\n\n`;
      response += `- **Definition**: ${topic} is an important concept that involves multiple aspects\n`;
      response += `- **Key Points**: Research indicates several important factors\n`;
      response += `- **Current Status**: The field is actively developing\n\n`;
      response += `*Note: This is a simulated research result. In a production environment, this would integrate with real APIs.*`;
    } else if (depth === "detailed") {
      response += `## Detailed Analysis\n\n`;
      response += `### Background\n`;
      response += `${topic} has evolved significantly over recent years with various developments.\n\n`;
      response += `### Key Findings\n`;
      response += `- **Primary aspects**: Multiple factors contribute to understanding\n`;
      response += `- **Recent developments**: New research has emerged\n`;
      response += `- **Industry impact**: Significant implications for various sectors\n\n`;
      response += `### Recommendations\n`;
      response += `Based on the research, consider these approaches for ${topic}.\n\n`;
      response += `*Note: This is a simulated research result. Production version would use real data sources.*`;
    } else {
      // comprehensive
      response += `## Comprehensive Research Report\n\n`;
      response += `### Executive Summary\n`;
      response += `${topic} represents a complex field with multiple interconnected aspects.\n\n`;
      response += `### Methodology\n`;
      response += `This research examined multiple sources and perspectives on ${topic}.\n\n`;
      response += `### Detailed Findings\n`;
      response += `1. **Historical Context**: Evolution and development over time\n`;
      response += `2. **Current State**: Present situation and key players\n`;
      response += `3. **Future Trends**: Projected developments and opportunities\n\n`;
      response += `### Analysis & Insights\n`;
      response += `- Critical success factors identified\n`;
      response += `- Potential risks and mitigation strategies\n`;
      response += `- Best practices and recommendations\n\n`;
      response += `### Conclusion\n`;
      response += `${topic} shows promising potential with careful consideration of the identified factors.\n\n`;
      response += `*Note: This comprehensive research simulation would integrate with multiple APIs and databases in production.*`;
    }

    return response;
  },

  executeWorkflow: async ({
    workflowType,
    description,
    parameters
  }: {
    workflowType:
      | "research_and_report"
      | "data_analysis"
      | "task_automation"
      | "custom";
    description: string;
    parameters: {
      topic?: string;
      depth?: "basic" | "detailed" | "comprehensive";
      format?: "summary" | "detailed" | "presentation";
      steps?: string[];
    };
  }) => {
    console.log(`Executing ${workflowType} workflow: ${description}`);

    // Get the current agent to access workflow bindings
    const { agent } = getCurrentAgent<Chat>();

    // Define workflow steps based on type
    let workflowSteps: Array<{
      name: string;
      action: string;
      parameters: Record<string, any>;
    }>;

    switch (workflowType) {
      case "research_and_report":
        workflowSteps = [
          {
            name: "Initial Research",
            action: "research",
            parameters: { topic: parameters.topic || "general topic" }
          },
          {
            name: "Data Analysis",
            action: "analyze",
            parameters: { type: parameters.depth || "detailed" }
          },
          {
            name: "Generate Report",
            action: "generate_report",
            parameters: { format: parameters.format || "summary" }
          },
          {
            name: "Save Results",
            action: "save_results",
            parameters: { key: `research_${Date.now()}` }
          }
        ];
        break;

      case "data_analysis":
        workflowSteps = [
          {
            name: "Data Collection",
            action: "research",
            parameters: { topic: parameters.topic }
          },
          {
            name: "Statistical Analysis",
            action: "analyze",
            parameters: { type: "statistical" }
          },
          {
            name: "Visualization",
            action: "generate_report",
            parameters: { format: "presentation" }
          }
        ];
        break;

      case "task_automation":
        workflowSteps = [
          {
            name: "Task Planning",
            action: "analyze",
            parameters: { type: "planning" }
          },
          {
            name: "Execute Tasks",
            action: "research", // Generic execution
            parameters: { topic: "task execution" }
          },
          {
            name: "Send Notification",
            action: "notify",
            parameters: { channel: "chat" }
          }
        ];
        break;

      case "custom":
        workflowSteps = parameters.steps?.map((step, index) => ({
          name: `Custom Step ${index + 1}`,
          action: "research", // Default action
          parameters: { topic: step }
        })) || [
          {
            name: "Custom Processing",
            action: "research",
            parameters: { topic: "custom workflow" }
          }
        ];
        break;

      default:
        throw new Error(`Unknown workflow type: ${workflowType}`);
    }

    try {
      // In a real implementation, this would trigger the Cloudflare Workflow
      // For demonstration, we'll simulate the workflow execution
      const workflowId = `workflow_${Date.now()}`;

      let response = `🚀 **Workflow Initiated**\n\n`;
      response += `**Type:** ${workflowType}\n`;
      response += `**Description:** ${description}\n`;
      response += `**Workflow ID:** ${workflowId}\n`;
      response += `**Steps:** ${workflowSteps.length} planned\n\n`;

      response += `### Planned Steps:\n`;
      workflowSteps.forEach((step, index) => {
        response += `${index + 1}. **${step.name}** (${step.action})\n`;
      });

      response += `\n⏳ **Status:** Workflow is now running in the background.\n`;
      response += `You'll receive updates as each step completes.\n\n`;
      response += `*Note: This is a demonstration. In production, this would integrate with Cloudflare Workflows for actual execution.*`;

      // Simulate saving workflow info to memory
      await agent?.sql
        .exec(
          "INSERT OR REPLACE INTO workflow_history (workflow_id, type, description, status, created_at) VALUES (?, ?, ?, ?, ?)",
          [
            workflowId,
            workflowType,
            description,
            "running",
            new Date().toISOString()
          ]
        )
        .catch(async () => {
          // Create table if it doesn't exist
          await agent?.sql.exec(
            "CREATE TABLE IF NOT EXISTS workflow_history (workflow_id TEXT PRIMARY KEY, type TEXT, description TEXT, status TEXT, created_at TEXT)"
          );
          await agent?.sql.exec(
            "INSERT INTO workflow_history (workflow_id, type, description, status, created_at) VALUES (?, ?, ?, ?, ?)",
            [
              workflowId,
              workflowType,
              description,
              "running",
              new Date().toISOString()
            ]
          );
        });

      return response;
    } catch (error) {
      console.error("Workflow execution error:", error);
      return `❌ **Workflow Error**\n\nFailed to execute ${workflowType} workflow: ${error.message}`;
    }
  }
};
