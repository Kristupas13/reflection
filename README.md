# Next.js Socket.IO Real-time User Counter

A Next.js application with TypeScript that displays real-time user count using Socket.IO.

## Features

- **Real-time User Tracking**: See how many people are currently viewing the page
- **Live Updates**: User count updates instantly when people join or leave
- **TypeScript Support**: Full type safety throughout the application
- **Modern Design**: Clean UI with Tailwind CSS and dark mode support
- **Socket.IO Integration**: Custom server setup for real-time communication

## Tech Stack

- **Next.js 16.1.0**: React framework with App Router
- **TypeScript**: Type-safe development
- **Socket.IO**: Real-time bidirectional event-based communication
- **Tailwind CSS**: Utility-first CSS framework
- **pnpm**: Fast, disk space efficient package manager

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Installation

1. Install dependencies:

```bash
pnpm install
```

2. Start the development server:

```bash
pnpm dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

The user counter will appear in the top-right corner of the page. Open multiple browser tabs or windows to see the count increase in real-time!

## How It Works

### Server Side

- Custom Express server with Socket.IO integration (server.js)
- Tracks active connections and broadcasts user count updates
- Handles user connect/disconnect events

### Client Side

- React hook for Socket.IO client management (app/hooks/useSocket.ts)
- UserCounter component with real-time updates (app/components/UserCounter.tsx)
- Connection status indicator (green dot when connected)

### Key Components

- **UserCounter**: Displays current user count with connection status
- **useSocket**: Custom hook managing Socket.IO client connection
- **Custom Server**: Node.js server handling both Next.js and Socket.IO

## Project Structure

```
reflect-nextjs/
├── app/
│   ├── components/
│   │   └── UserCounter.tsx     # Real-time user counter component
│   ├── hooks/
│   │   └── useSocket.ts        # Socket.IO client hook
│   └── page.tsx                # Main page with user counter
├── server.js                   # Custom server with Socket.IO
├── package.json               # Dependencies and scripts
└── next.config.ts             # Next.js configuration
```

## Scripts

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build the application for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint

## Development

The application uses a custom server setup to integrate Socket.IO with Next.js. The user counter updates in real-time across all connected clients.

To test the real-time functionality:

1. Open the application in multiple browser tabs
2. Watch the user count increase/decrease as you open/close tabs
3. The green indicator shows active connection status
