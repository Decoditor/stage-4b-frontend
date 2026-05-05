# WhisperBox Frontend

End-to-end encrypted messaging application with WhatsApp-style interface. Messages are encrypted on your device before being sent - the server never sees your plaintext messages.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Encryption Flow](#encryption-flow)
- [Components Overview](#components-overview)
- [Security Implementation](#security-implementation)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Browser Support](#browser-support)

## ✨ Features

- 🔐 **End-to-End Encryption** - RSA-4096 + AES-256-GCM hybrid encryption
- 👤 **Secure Authentication** - JWT-based login/register system
- 🔑 **Local Key Storage** - Private keys encrypted with password, stored in browser
- 💬 **Real-time Messaging** - Auto-refresh every 5 seconds
- 🎨 **Modern UI** - WhatsApp-style interface with Tailwind CSS
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🔍 **User Search** - Find and start conversations with other users
- 💾 **Message Persistence** - Messages survive page refresh
- 🛡️ **Security Badges** - Visual indicators for encrypted messages

## 🛠️ Tech Stack

| Technology     | Purpose                   |
| -------------- | ------------------------- |
| React 18       | UI framework              |
| Vite           | Build tool and dev server |
| Tailwind CSS   | Styling                   |
| Web Crypto API | Encryption/decryption     |
| Axios          | HTTP requests             |
| shadcn/ui      | UI components             |
| Lucide React   | Icons                     |
| Sonner         | Toast notifications       |

## 📦 Installation

### Prerequisites

- Node.js (v18 or higher)
- Backend server running on `http://localhost:3000`

### Setup Instructions

1. **Clone the repository**

```bash
git clone <your-repo-url>
cd whisperbox-frontend
```
