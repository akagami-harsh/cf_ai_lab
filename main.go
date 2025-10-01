package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

// Simple in-memory storage for conversation history
var conversationHistory []Message

// Message represents a chat message
type Message struct {
	Role      string    `json:"role"`
	Content   string    `json:"content"`
	Timestamp time.Time `json:"timestamp"`
}

// ChatRequest represents the incoming chat request
type ChatRequest struct {
	Message string `json:"message"`
}

// ChatResponse represents the response from our AI
type ChatResponse struct {
	Response string    `json:"response"`
	History  []Message `json:"history"`
}

// WorkersAIRequest represents the request to Cloudflare Workers AI
type WorkersAIRequest struct {
	Messages []AIMessage `json:"messages"`
}

// AIMessage represents a message for Workers AI
type AIMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// WorkersAIResponse represents the response from Workers AI
type WorkersAIResponse struct {
	Result struct {
		Response string `json:"response"`
	} `json:"result"`
}

func main() {
	http.HandleFunc("/", handleHome)
	http.HandleFunc("/api/chat", handleChat)
	http.HandleFunc("/api/workflow", handleWorkflow)
	http.HandleFunc("/api/memory", handleMemory)

	fmt.Println("CF AI Lab (Go Version) starting on :8080")
	http.ListenAndServe(":8080", nil)
}

// handleHome serves the main chat interface
func handleHome(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	html := `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CF AI Lab - Go Version</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            border-radius: 10px;
            padding: 20px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #e0e0e0;
        }
        .chat-container {
            height: 400px;
            border: 1px solid #ddd;
            border-radius: 5px;
            overflow-y: auto;
            padding: 15px;
            margin-bottom: 20px;
            background: #fafafa;
        }
        .message {
            margin-bottom: 15px;
            padding: 10px;
            border-radius: 8px;
            max-width: 70%;
        }
        .user {
            background: #007bff;
            color: white;
            margin-left: auto;
            text-align: right;
        }
        .assistant {
            background: #e9ecef;
            color: #333;
        }
        .input-container {
            display: flex;
            gap: 10px;
        }
        input[type="text"] {
            flex: 1;
            padding: 12px;
            border: 1px solid #ddd;
            border-radius: 5px;
            font-size: 16px;
        }
        button {
            padding: 12px 20px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-size: 16px;
        }
        button:hover {
            background: #0056b3;
        }
        .workflow-buttons {
            margin: 20px 0;
            text-align: center;
        }
        .workflow-btn {
            margin: 5px;
            background: #28a745;
        }
        .workflow-btn:hover {
            background: #1e7e34;
        }
        .status {
            text-align: center;
            margin: 10px 0;
            font-style: italic;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 CF AI Lab</h1>
            <p>Simple AI Assistant built with Go & Cloudflare Workers</p>
            <p><strong>Features:</strong> Chat with AI • Memory • Workflows • Go Backend</p>
        </div>
        
        <div class="chat-container" id="chat-container">
            <div class="message assistant">
                <strong>AI Assistant:</strong> Hello! I'm your CF AI Lab assistant built with Go. I can chat with you, remember our conversation, and execute simple workflows. Try asking me something or use the workflow buttons below!
            </div>
        </div>
        
        <div class="workflow-buttons">
            <button class="workflow-btn" onclick="runWorkflow('research')">🔍 Research Task</button>
            <button class="workflow-btn" onclick="runWorkflow('analysis')">📊 Data Analysis</button>
            <button class="workflow-btn" onclick="showMemory()">🧠 Show Memory</button>
        </div>
        
        <div class="status" id="status"></div>
        
        <div class="input-container">
            <input type="text" id="message-input" placeholder="Type your message here..." onkeypress="if(event.key==='Enter') sendMessage()">
            <button onclick="sendMessage()">Send</button>
        </div>
    </div>

    <script>
        async function sendMessage() {
            const input = document.getElementById('message-input');
            const message = input.value.trim();
            if (!message) return;
            
            // Add user message to chat
            addMessage('user', message);
            input.value = '';
            
            // Show loading
            setStatus('Thinking...');
            
            try {
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: message })
                });
                
                const data = await response.json();
                addMessage('assistant', data.response);
                setStatus('');
            } catch (error) {
                addMessage('assistant', 'Sorry, I encountered an error: ' + error.message);
                setStatus('');
            }
        }
        
        async function runWorkflow(type) {
            setStatus('Running ' + type + ' workflow...');
            
            try {
                const response = await fetch('/api/workflow', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ type: type })
                });
                
                const data = await response.json();
                addMessage('assistant', '🔄 **Workflow Result:**\n\n' + data.result);
                setStatus('');
            } catch (error) {
                addMessage('assistant', 'Workflow error: ' + error.message);
                setStatus('');
            }
        }
        
        async function showMemory() {
            setStatus('Retrieving memory...');
            
            try {
                const response = await fetch('/api/memory');
                const data = await response.json();
                addMessage('assistant', '🧠 **Conversation Memory:**\n\n' + data.summary);
                setStatus('');
            } catch (error) {
                addMessage('assistant', 'Memory error: ' + error.message);
                setStatus('');
            }
        }
        
        function addMessage(role, content) {
            const container = document.getElementById('chat-container');
            const div = document.createElement('div');
            div.className = 'message ' + role;
            div.innerHTML = '<strong>' + (role === 'user' ? 'You' : 'AI Assistant') + ':</strong> ' + 
                           content.replace(/\n/g, '<br>');
            container.appendChild(div);
            container.scrollTop = container.scrollHeight;
        }
        
        function setStatus(message) {
            document.getElementById('status').textContent = message;
        }
    </script>
</body>
</html>`

	w.Header().Set("Content-Type", "text/html")
	w.Write([]byte(html))
}

// handleChat processes chat messages and responds using AI
func handleChat(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req ChatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	// Add user message to history
	userMessage := Message{
		Role:      "user",
		Content:   req.Message,
		Timestamp: time.Now(),
	}
	conversationHistory = append(conversationHistory, userMessage)

	// Get AI response (simplified - in real deployment this would use Workers AI)
	aiResponse := getAIResponse(req.Message)

	// Add AI response to history
	assistantMessage := Message{
		Role:      "assistant",
		Content:   aiResponse,
		Timestamp: time.Now(),
	}
	conversationHistory = append(conversationHistory, assistantMessage)

	// Keep only last 20 messages to prevent memory issues
	if len(conversationHistory) > 20 {
		conversationHistory = conversationHistory[len(conversationHistory)-20:]
	}

	response := ChatResponse{
		Response: aiResponse,
		History:  conversationHistory,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// getAIResponse simulates AI response - in production this would call Workers AI
func getAIResponse(message string) string {
	// Simple rule-based responses for demo
	message = strings.ToLower(message)

	if strings.Contains(message, "hello") || strings.Contains(message, "hi") {
		return "Hello! I'm your CF AI Lab assistant built with Go. How can I help you today?"
	}

	if strings.Contains(message, "weather") {
		return "I can help with weather information! In a full implementation, I would integrate with weather APIs to give you real-time data."
	}

	if strings.Contains(message, "schedule") || strings.Contains(message, "task") {
		return "I can help you schedule tasks! In the full version, I would use Cloudflare Durable Objects to persist scheduled tasks and execute them at the right time."
	}

	if strings.Contains(message, "workflow") {
		return "I support complex workflows! Try clicking the workflow buttons below to see multi-step processes in action."
	}

	if strings.Contains(message, "memory") || strings.Contains(message, "remember") {
		return fmt.Sprintf("I'm keeping track of our conversation! We've exchanged %d messages so far. I can remember context and preferences across our chat.", len(conversationHistory))
	}

	if strings.Contains(message, "go") || strings.Contains(message, "golang") {
		return "Yes! This AI assistant is built with Go and designed to run on Cloudflare Workers. It's much simpler than the TypeScript version but demonstrates all the core concepts!"
	}

	// Default intelligent response
	return fmt.Sprintf("I understand you're asking about '%s'. In a full implementation with Workers AI, I would use Llama 3.3 to provide intelligent responses. For now, I'm demonstrating the architecture with Go! We have %d messages in our conversation history.", message, len(conversationHistory))
}

// WorkflowRequest represents a workflow execution request
type WorkflowRequest struct {
	Type string `json:"type"`
}

// WorkflowResponse represents the workflow execution result
type WorkflowResponse struct {
	Result string `json:"result"`
}

// handleWorkflow demonstrates multi-step workflow execution
func handleWorkflow(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req WorkflowRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	result := executeWorkflow(req.Type)

	response := WorkflowResponse{
		Result: result,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// executeWorkflow simulates a multi-step workflow
func executeWorkflow(workflowType string) string {
	var steps []string
	var result strings.Builder

	switch workflowType {
	case "research":
		steps = []string{
			"🔍 Initializing research parameters",
			"📚 Gathering information from sources",
			"📊 Analyzing collected data",
			"📝 Generating research summary",
			"✅ Research workflow completed",
		}
	case "analysis":
		steps = []string{
			"📈 Loading data for analysis",
			"🧮 Running statistical calculations",
			"📊 Creating visualizations",
			"💡 Extracting key insights",
			"✅ Analysis workflow completed",
		}
	default:
		return "Unknown workflow type: " + workflowType
	}

	result.WriteString(fmt.Sprintf("**%s Workflow Execution**\n\n", strings.Title(workflowType)))

	// Simulate step-by-step execution
	for i, step := range steps {
		result.WriteString(fmt.Sprintf("Step %d: %s\n", i+1, step))
		
		// In a real implementation, each step would have actual logic
		if i == len(steps)-1 {
			result.WriteString("\n🎉 **Workflow completed successfully!**\n\n")
			result.WriteString("*In a production environment, this would integrate with Cloudflare Workflows for real multi-step orchestration, state persistence, and error handling.*")
		}
	}

	return result.String()
}

// MemoryResponse represents the conversation memory summary
type MemoryResponse struct {
	Summary string `json:"summary"`
}

// handleMemory returns a summary of the conversation history
func handleMemory(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var summary strings.Builder
	
	summary.WriteString(fmt.Sprintf("**Conversation Summary**\n\n"))
	summary.WriteString(fmt.Sprintf("Total messages: %d\n", len(conversationHistory)))
	
	if len(conversationHistory) == 0 {
		summary.WriteString("\nNo conversation history yet. Start chatting to build memory!")
	} else {
		userMessages := 0
		assistantMessages := 0
		
		for _, msg := range conversationHistory {
			if msg.Role == "user" {
				userMessages++
			} else {
				assistantMessages++
			}
		}
		
		summary.WriteString(fmt.Sprintf("User messages: %d\n", userMessages))
		summary.WriteString(fmt.Sprintf("Assistant messages: %d\n\n", assistantMessages))
		
		summary.WriteString("**Recent conversation:**\n")
		start := len(conversationHistory) - 4
		if start < 0 {
			start = 0
		}
		
		for _, msg := range conversationHistory[start:] {
			role := "You"
			if msg.Role == "assistant" {
				role = "AI"
			}
			summary.WriteString(fmt.Sprintf("- **%s**: %s\n", role, 
				truncateString(msg.Content, 60)))
		}
		
		summary.WriteString("\n*In production, this would be stored in Cloudflare Durable Objects for persistence across sessions.*")
	}

	response := MemoryResponse{
		Summary: summary.String(),
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// truncateString truncates a string to maxLen characters
func truncateString(s string, maxLen int) string {
	if len(s) <= maxLen {
		return s
	}
	return s[:maxLen] + "..."
}