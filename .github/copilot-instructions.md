<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Next.js Socket.IO Real-time User Counter

This workspace contains a Next.js application with TypeScript that displays real-time user count using Socket.IO.

## Key Technologies

- Next.js 16.1.0 with App Router
- TypeScript for type safety
- Socket.IO for real-time communication
- Tailwind CSS for styling
- pnpm for package management

## Project Structure

- `server.js` - Custom server with Socket.IO integration
- `app/components/UserCounter.tsx` - Real-time user counter component
- `app/hooks/useSocket.ts` - Socket.IO client management hook
- `app/page.tsx` - Main page with user counter display

## Development Commands

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
