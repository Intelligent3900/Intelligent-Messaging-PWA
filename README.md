
# In-telligent Messaging PWA

A Progressive Web App (PWA) for managing community messages with real-time sync capabilities, audio notifications, and offline functionality.

## 🚀 Features

### Core Functionality
- **Real-time Message Sync**: Automatic synchronization with backend messaging system
- **PWA Support**: Install as native app on mobile and desktop devices
- **Offline Capability**: View messages and maintain state when offline
- **Audio Notifications**: Custom alert sounds for new messages
- **Media Support**: Inline image display and media viewer with download fallback
- **Read State Persistence**: Message read states persist across sessions and syncs

### User Interface
- **Community Color Coding**: Visual distinction between different communities
- **Responsive Design**: Optimized for mobile, tablet, and desktop
- **Search & Filter**: Find messages by content or community
- **Clean, Modern UI**: Professional interface built with Tailwind CSS
- **Dark/Light Theme Support**: Automatic theme detection

### Background Sync
- **Smart Sync**: Intelligent background synchronization with timeout handling
- **Error Recovery**: Automatic retry and manual reset capabilities  
- **Status Indicators**: Real-time sync status with debugging information
- **Visibility Detection**: Sync optimization based on app visibility

## 🏗️ Architecture

### Tech Stack
- **Frontend**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS with Radix UI components
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **State Management**: React Context + Local Storage
- **Audio**: HTML5 Audio API with Web Audio fallback
- **PWA**: Next.js PWA configuration with service worker

### Key Components
- **SyncService**: Handles background synchronization and status management
- **AudioService**: Manages notification sounds with browser compatibility
- **ApiService**: Centralized API communication with CORS proxy support
- **MessageInterface**: Main messaging interface with filtering and search
- **MediaViewer**: Modal for viewing images and media attachments

## 🛠️ Setup Instructions

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- Yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/messaging-pwa.git
   cd messaging-pwa/app
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your configuration (see Environment Variables section)

4. **Database setup**
   ```bash
   # Generate Prisma client
   yarn prisma generate
   
   # Run database migrations
   yarn prisma db push
   
   # Seed database (optional)
   yarn prisma db seed
   ```

5. **Development server**
   ```bash
   yarn dev
   ```
   
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Deployment

1. **Build the application**
   ```bash
   yarn build
   ```

2. **Start production server**
   ```bash
   yarn start
   ```

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

### Database Configuration
```bash
# PostgreSQL connection string
DATABASE_URL="postgresql://username:password@localhost:5432/messaging_pwa?schema=public"
```

### Authentication
```bash
# NextAuth configuration
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret-key-here"
```

### API Configuration
```bash
# External messaging API endpoint
EXTERNAL_API_ENDPOINT="https://your-backend-api.vercel.app/api/messages"
EXTERNAL_API_BYPASS_KEY="your-vercel-protection-bypass-key"
```

### Optional Configuration
```bash
# LLM API access (if using AI features)
ABACUSAI_API_KEY="your-abacus-ai-key"
```

## 📱 PWA Installation

### Mobile (iOS/Android)
1. Open the app in Safari (iOS) or Chrome (Android)
2. Tap the share button and select "Add to Home Screen"
3. Follow the prompts to install

### Desktop
1. Open the app in Chrome/Edge
2. Look for the install icon in the address bar
3. Click "Install" to add to your applications

## 🔊 Audio Notifications

### Browser Compatibility
- **Safari (macOS/iOS)**: Full support with automatic playback
- **Chrome (Desktop)**: Requires user interaction before first notification
- **Chrome (Mobile)**: PWA installation recommended for best experience

### Troubleshooting Audio Issues
1. Ensure PWA is installed (not just browser tab)
2. Click anywhere in the app before expecting notifications
3. Check browser's site permissions for sound
4. Verify audio notifications are enabled in Settings

## 🏢 Backend Integration

### API Requirements
The PWA expects a backend API with the following endpoint:
```
GET /api/messages?retrieve=true
```

### Expected Response Format
```json
{
  "messages": [
    {
      "id": "string",
      "title": "string",
      "content": "string", 
      "timestamp": "ISO8601",
      "community_name": "string",
      "community_color": "#hexcolor",
      "sender": "string",
      "media_attachments": [
        {
          "id": "string",
          "url": "string",
          "type": "image|video|document",
          "name": "string"
        }
      ],
      "readStates": [
        {
          "isRead": boolean
        }
      ]
    }
  ]
}
```

## 🔒 Security Considerations

### Data Protection
- Environment variables contain sensitive information
- Never commit `.env.local` or `.env` files to version control
- Use environment-specific configuration for different deployments

### CORS Handling
- Built-in proxy routes handle CORS issues with external APIs
- Image proxy prevents mixed content warnings
- API proxy manages authentication headers securely

## 🚀 Deployment Options

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Other Platforms
- **Netlify**: Configure build settings for Next.js
- **Railway**: Use PostgreSQL addon for database
- **Docker**: Dockerfile included for containerized deployment

## 🛠️ Development

### Code Structure
```
app/
├── app/                 # Next.js app directory
│   ├── api/            # API routes
│   ├── globals.css     # Global styles
│   └── layout.tsx      # Root layout
├── components/         # React components
│   ├── ui/            # Reusable UI components
│   ├── messaging-interface.tsx
│   ├── message-card.tsx
│   └── sync-status.tsx
├── lib/               # Utility libraries
│   ├── sync-service.ts
│   ├── audio-service.ts
│   ├── api-service.ts
│   └── types.ts
├── public/            # Static assets
│   ├── icons/         # PWA icons
│   └── manifest.json  # PWA manifest
└── prisma/            # Database schema
    └── schema.prisma
```

### Available Scripts
```bash
yarn dev          # Start development server
yarn build        # Build for production
yarn start        # Start production server
yarn lint         # Run ESLint
yarn prisma:push  # Push database schema changes
yarn prisma:seed  # Seed database with test data
```

## 🐛 Troubleshooting

### Common Issues

**Messages not syncing:**
- Check network connectivity
- Verify API endpoint configuration
- Look for CORS errors in browser console

**Audio notifications not working:**
- Install PWA instead of using browser tab
- Interact with app (click anywhere) before expecting audio
- Check browser audio permissions

**PWA not installing:**
- Ensure HTTPS is enabled (required for PWA)
- Verify manifest.json is accessible
- Check browser console for PWA errors

### Debug Mode
Enable debug logging by opening browser console. The app provides detailed logs for:
- Sync operations and status
- Audio notification attempts
- API request/response cycles
- Read state management

## 📄 License

This project is proprietary software. All rights reserved.

## 🤝 Support

For technical support or questions about deployment:
1. Check the troubleshooting section above
2. Review browser console for error messages
3. Verify environment variables are correctly configured
4. Ensure all dependencies are installed with correct versions

---

**Built with ❤️ for seamless community messaging**
