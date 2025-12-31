import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { Server } from 'socket.io'
import os from 'os'

const dev = process.env.NODE_ENV !== 'production'
const hostname = '0.0.0.0' // Changed from 'localhost' to accept all interfaces
const port = 3000

const getLocalIP = () => {
    const interfaces = os.networkInterfaces()
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address
            }
        }
    }
    return 'localhost'
}

const localIP = getLocalIP()

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

let persistedUsers = new Map();
let connectedUsers = new Map() // Map of socketId -> { id, name, joinedAt }

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true)
            await handle(req, res, parsedUrl)
        } catch (err) {
            console.error('Error occurred handling', req.url, err)
            res.statusCode = 500
            res.end('internal server error')
        }
    })

    const io = new Server(httpServer, {
        cors: {
            origin: [
                "http://localhost:3000",
                `http://${localIP}:3000`,
                "http://192.168.*:3000", // Allow any 192.168.x.x
                "http://10.*:3000"       // Allow any 10.x.x.x
            ],
            methods: ["GET", "POST"],
            credentials: true
        }
    })

    // Voting state
    let currentTopic = null;
    let votingResults = new Map(); // userId -> { value, reason }
    let adminSettings = {
        currentSlide: 0,
        votingEnabled: false
    };

    const broadcastUserUpdate = () => {
        const activeUsers = Array.from(persistedUsers.values())
            .filter(user => user.socketId)
            .filter(user => user.name)
            .map(user => ({
                id: user.userId,
                name: user.name,
                joinedAt: user.joinedAt
            }));

        const activeUserCount = Array.from(persistedUsers.values()).filter(user => user.socketId).length;

        io.emit('userUpdate', {
            count: activeUserCount,
            users: activeUsers
        });
    }

    const broadcastVotingState = () => {
        const results = Array.from(votingResults.entries()).map(([userId, data]) => {
            const user = persistedUsers.get(userId);
            return {
                userId,
                userName: user?.name || 'Anonymous',
                value: data.value,
                reason: data.reason
            };
        });

        io.emit('votingUpdate', {
            currentTopic,
            results,
            votingEnabled: adminSettings.votingEnabled,
            currentSlide: adminSettings.currentSlide
        });
    }

    io.on('connection', (socket) => {
        const { userId, userName } = socket.handshake.auth;

        console.log(`User connected: ${socket.id}, userId: ${userId}, stored name: ${userName}`)

        // Add user to connected users (initially with no name)
        connectedUsers.set(socket.id, userId);

        let user = persistedUsers.get(userId);
        if (user) {
            user.socketId = socket.id;
            user.lastSeen = new Date().toISOString();
            console.log(`Restored existing user: ${userId} with name: ${user.name}`);
        } else {
            user = {
                userId: userId,
                name: userName || '',
                socketId: socket.id,
                joinedAt: new Date().toISOString(),
                lastSeen: new Date().toISOString()
            };
            persistedUsers.set(userId, user);
            console.log(`Created new user: ${userId} with name: ${user.name}`);
        }

        broadcastUserUpdate();

        // Handle user setting their name
        socket.on('setUserName', (name) => {
            if (name && name.trim()) {
                const userId = connectedUsers.get(socket.id)
                const user = persistedUsers.get(userId);

                if (user) {
                    user.name = name.trim()
                    persistedUsers.set(user.userId, user)

                    console.log(`User ${socket.id} set name: ${name}`)
                    broadcastUserUpdate();
                }
            }
        })

        socket.on('toggleStartButton', (isEnabled) => {
            console.log(`Toggling start button to: ${isEnabled}`);
            io.emit('toggleStartButton', isEnabled);
        });

        socket.on('redirectUser', (url) => {
            console.log(`Redirecting user ${socket.id} to: ${url}`);
            io.emit('redirect', url);
        });

        // Voting handlers
        socket.on('setCurrentTopic', (topic) => {
            console.log(`Admin set current topic: ${topic}`);
            currentTopic = topic;
            votingResults.clear(); // Clear previous votes
            broadcastVotingState();
        });

        socket.on('enableVoting', (enabled) => {
            console.log(`Admin ${enabled ? 'enabled' : 'disabled'} voting`);
            adminSettings.votingEnabled = enabled;
            broadcastVotingState();
        });

        socket.on('setCurrentSlide', (slideIndex) => {
            console.log(`Admin set current slide: ${slideIndex}`);
            adminSettings.currentSlide = slideIndex;
            broadcastVotingState();
        });

        socket.on('submitVote', (data) => {
            const userId = connectedUsers.get(socket.id);
            const user = persistedUsers.get(userId);

            if (user && adminSettings.votingEnabled) {
                votingResults.set(userId, {
                    value: data.value,
                    reason: data.reason
                });
                console.log(`User ${user.name} voted: ${data.value} - ${data.reason}`);
                broadcastVotingState();
            }
        });

        socket.on('clearVotes', () => {
            console.log(`Admin cleared all votes`);
            votingResults.clear();
            broadcastVotingState();
        });

        socket.on('getPresentationVotes', (requestedTopic) => {
            console.log(`Admin requested presentation votes for topic: ${requestedTopic}`);

            // Get all votes for the requested topic
            // Note: In this implementation, we're using the current votingResults
            // In a full implementation, you'd store votes per topic in a database
            const topicVotes = [];

            votingResults.forEach((vote, userId) => {
                const user = persistedUsers.get(userId);
                if (user && vote) {
                    topicVotes.push({
                        userId: userId,
                        userName: user.name,
                        value: vote.value,
                        reason: vote.reason
                    });
                }
            });

            // Send presentation votes back to the requesting client
            socket.emit('presentationVotes', {
                topic: requestedTopic,
                votes: topicVotes
            });

            console.log(`Sent ${topicVotes.length} votes for topic ${requestedTopic}`);
        });

        socket.on('disconnect', () => {
            const userId = connectedUsers.get(socket.id)
            const user = persistedUsers.get(userId)
            if (user) {
                user.socketId = null;
                user.lastSeen = new Date().toISOString();
                persistedUsers.set(userId, user);
                console.log(`User disconnected: ${socket.id} ${user?.name ? `(${user.name})` : ''}. Total users: ${connectedUsers.size}`)
            }

            connectedUsers.delete(socket.id)
            broadcastUserUpdate();
        })
    })

    httpServer
        .once('error', (err) => {
            console.error(err)
            process.exit(1)
        })
        .listen(port, hostname, () => {
            console.log(`> Ready on http://${localIP}:${port}`)
            console.log(`> Local: http://localhost:${port}`)
            console.log(`> Network: http://${localIP}:${port}`)
            console.log(`> Share this URL with devices on your WiFi: http://${localIP}:${port}`)
        })
})