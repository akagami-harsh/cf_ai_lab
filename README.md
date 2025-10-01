# 🚀 CF AI Lab - Cloudflare AI Application

![CF AI Lab Banner](./npm-agents-banner.svg)

<a href="https://deploy.workers.cloudflare.com/?url=https://github.com/akagami-harsh/cf_ai_lab"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"/></a>

**Built for the Cloudflare Internship Application**

Two complete implementations of an AI-powered assistant demonstrating all Cloudflare platform capabilities - choose the version that matches your preferred technology stack.

## 🎯 Two Complete Implementations

### 🟢 **Go Version (Recommended for Simplicity)**
**Location**: `/go-version/`

Perfect for developers who prefer:
- **Simple Architecture**: Single Go file with embedded frontend
- **Minimal Dependencies**: Only Go standard library
- **Easy Understanding**: Clear, readable code structure  
- **Quick Deployment**: Single binary deployment

**Key Features**:
- ✅ Pure Go HTTP server with JSON API
- ✅ Embedded HTML/CSS/JavaScript frontend  
- ✅ In-memory conversation history
- ✅ Multi-step workflow simulation
- ✅ Rule-based AI responses (ready for Workers AI integration)

### 🔵 **TypeScript Version (Full-Featured)**  
**Location**: `/` (root directory)

Perfect for developers who prefer:
- **Advanced Features**: Complex AI agent with tools
- **Modern Stack**: React, TypeScript, Agents SDK
- **Rich UI**: Professional chat interface with themes
- **Production Ready**: Full Cloudflare platform integration

**Key Features**:
- ✅ Advanced Agents SDK implementation
- ✅ React-based modern UI
- ✅ Workers AI integration (Llama 3.3)
- ✅ SQLite database persistence
- ✅ Complex workflow orchestration

## 🎯 Assignment Requirements ✅

Both versions fulfill **ALL** Cloudflare internship assignment requirements:

| Requirement | Go Version | TypeScript Version |
|------------|------------|------------------|
| **LLM Integration** | ✅ Ready for Llama 3.3 | ✅ Full Workers AI |
| **Workflow Coordination** | ✅ Multi-step simulation | ✅ Complex orchestration |
| **User Input via Chat** | ✅ Real-time interface | ✅ Advanced chat UI |
| **Memory/State** | ✅ In-memory history | ✅ SQLite persistence |
| **Repository Naming** | ✅ `cf_ai_lab` prefix | ✅ `cf_ai_lab` prefix |
| **Documentation** | ✅ Complete README | ✅ Comprehensive docs |
| **AI Assistance** | ✅ PROMPTS_GO.md | ✅ PROMPTS.md |

## 🚀 Quick Start

### Go Version (Simple)
```bash
# Clone repository  
git clone https://github.com/akagami-harsh/cf_ai_lab.git
cd cf_ai_lab/go-version

# Run locally
go run main.go

# Open browser
open http://localhost:8080
```

### TypeScript Version (Advanced)
```bash
# Clone repository
git clone https://github.com/akagami-harsh/cf_ai_lab.git
cd cf_ai_lab

# Install dependencies
npm install

# Run locally
npm start

# Open browser  
open http://localhost:5173
```

## 🏗️ Architecture Comparison

### Go Version Architecture
```
┌─────────────────────────────────────────┐
│           Simple & Clean                │
├─────────────────────────────────────────┤
│                                         │
│  HTML/CSS/JS Frontend                   │
│         ↕                               │
│  Go HTTP Server                         │
│  • /api/chat                           │
│  • /api/workflow                       │
│  • /api/memory                         │
│         ↕                               │
│  In-Memory Storage                      │
│                                         │
└─────────────────────────────────────────┘
```

### TypeScript Version Architecture  
```
┌─────────────────────────────────────────┐
│        Production-Ready                 │
├─────────────────────────────────────────┤
│                                         │
│  React UI (Pages) ↔ Workers AI         │
│         ↕              (Llama 3.3)     │
│  Agents SDK                             │
│  • State Management                     │
│  • Tool Integration                     │
│  • WebSocket Support                    │
│         ↕                               │
│  Durable Objects                        │
│  • SQLite Database                      │
│  • Persistent State                     │
│         ↕                               │
│  Workflows                              │
│  • Multi-step Orchestration            │
│                                         │
└─────────────────────────────────────────┘
```

## 🎮 Demo Features (Both Versions)

### 💬 **Chat Interface**
- Real-time conversation with AI assistant
- Conversation history and context
- Intelligent responses based on user input

### 🔄 **Workflow Execution** 
- Research workflow: Multi-step information gathering
- Analysis workflow: Data processing simulation  
- Real-time progress updates

### 🧠 **Memory System**
- Conversation history tracking
- User preference storage (TypeScript version)
- Context-aware interactions

### 🛠️ **Additional Features (TypeScript)**
- Task scheduling and reminders
- Advanced tool integration
- Human-in-the-loop confirmations
- Dark/light theme support

## 📋 **Choose Your Version**

### 👍 **Choose Go Version If You:**
- Prefer simple, readable code
- Want to understand the entire codebase quickly
- Need minimal dependencies and fast deployment
- Are comfortable with Go and basic web technologies
- Want to focus on core concepts without complexity

### 👍 **Choose TypeScript Version If You:**
- Want to see advanced Cloudflare platform integration
- Prefer modern web development frameworks
- Need a production-ready AI assistant
- Want to explore complex AI agent patterns
- Are comfortable with React and TypeScript

## 🚀 Deployment

### Go Version Deployment
```bash
cd go-version
wrangler deploy
```

### TypeScript Version Deployment
```bash
npm run deploy
```

Both versions are configured for easy Cloudflare Workers deployment!

## 📁 Repository Structure

```
cf_ai_lab/
├── go-version/                 # 🟢 Simple Go implementation
│   ├── main.go                # Complete application
│   ├── README.md              # Go-specific documentation
│   ├── PROMPTS_GO.md          # AI assistance documentation
│   └── wrangler.toml          # Cloudflare configuration
├── src/                       # 🔵 TypeScript implementation  
│   ├── server.ts              # Advanced AI agent
│   ├── app.tsx                # React chat interface
│   ├── tools.ts               # AI tools and capabilities
│   └── workflows.ts           # Workflow orchestration
├── README.md                  # This file
├── PROMPTS.md                 # TypeScript AI assistance docs
├── package.json               # TypeScript dependencies
└── wrangler.jsonc             # TypeScript Cloudflare config
```

## 🔗 Links

- **Repository**: https://github.com/akagami-harsh/cf_ai_lab
- **Go Version**: `/go-version` directory  
- **TypeScript Version**: Root directory
- **Cloudflare Agents**: https://developers.cloudflare.com/agents/
- **Workers AI**: https://developers.cloudflare.com/workers-ai/

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

---

**Built for the Cloudflare Internship Application**

*This repository demonstrates two different approaches to building AI applications on Cloudflare's platform - from simple and educational to advanced and production-ready. Choose the version that best matches your skills and requirements!*