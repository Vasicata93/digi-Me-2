
import { Integration, IntegrationProvider } from '../types';

// This service acts as the "Backend" and "Action Router" for integrations.
// It mocks OAuth flows, stores tokens (in memory/localstorage), and executes actions.

// --- 1. Registry & Configuration ---

export const AVAILABLE_INTEGRATIONS: Integration[] = [
    {
        id: IntegrationProvider.GOOGLE_CALENDAR,
        name: 'Google Calendar',
        description: 'Schedule events and manage your calendar.',
        icon: 'Calendar',
        isConnected: false,
        permissions: ['read_events', 'create_events']
    },
    {
        id: IntegrationProvider.GMAIL,
        name: 'Gmail',
        description: 'Read and send emails directly from the assistant.',
        icon: 'Mail',
        isConnected: false,
        permissions: ['read_mail', 'send_mail']
    },
    {
        id: IntegrationProvider.GITHUB,
        name: 'GitHub',
        description: 'Sync repositories, create issues, and push code.',
        icon: 'Github',
        isConnected: false,
        permissions: ['repo', 'read:user']
    },
    {
        id: IntegrationProvider.SLACK,
        name: 'Slack',
        description: 'Send messages to channels and teammates.',
        icon: 'MessageSquare',
        isConnected: false,
        permissions: ['chat:write']
    },
    {
        id: IntegrationProvider.SUPABASE,
        name: 'Supabase',
        description: 'Query your database and manage users.',
        icon: 'Database',
        isConnected: false,
        permissions: ['read_rows', 'write_rows']
    }
];

// --- 2. Auth Manager (Mock) ---

export const authenticateService = async (provider: IntegrationProvider): Promise<boolean> => {
    // Simulate OAuth2 Pop-up and Token Exchange
    return new Promise((resolve) => {
        const width = 500;
        const height = 600;
        const left = (window.innerWidth - width) / 2;
        const top = (window.innerHeight - height) / 2;
        
        // In a real app, this would point to /api/integrations/{provider}/auth
        const popup = window.open(
            '', 
            'Connect Service', 
            `width=${width},height=${height},top=${top},left=${left}`
        );

        if (popup) {
            popup.document.write(`
                <html>
                    <body style="background:#18181b; color:white; font-family:sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%;">
                        <h2>Connecting to ${provider}...</h2>
                        <p>Simulating OAuth2 Handshake</p>
                        <div style="margin-top:20px; width:40px; height:40px; border:4px solid #333; border-top:4px solid #3b82f6; border-radius:50%; animation: spin 1s linear infinite;"></div>
                        <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
                    </body>
                </html>
            `);
            
            setTimeout(() => {
                popup.close();
                resolve(true); // Success
            }, 1500);
        } else {
            // Popup blocked
            resolve(false);
        }
    });
};

// --- 3. Action Executors (Mock) ---

interface ActionResponse {
    success: boolean;
    data?: any;
    message: string;
}

export const executeAction = async (provider: IntegrationProvider, action: string, payload: any): Promise<ActionResponse> => {
    console.log(`[IntegrationService] Executing ${action} on ${provider} with`, payload);
    
    // Simulate API Latency
    await new Promise(r => setTimeout(r, 1000));

    switch (provider) {
        case IntegrationProvider.GOOGLE_CALENDAR:
            if (action === 'create_event') {
                return {
                    success: true,
                    message: `Event "${payload.title}" scheduled for ${payload.date} at ${payload.time}.`,
                    data: { eventLink: 'https://calendar.google.com/mock-event-id' }
                };
            }
            break;

        case IntegrationProvider.GMAIL:
            if (action === 'send_email') {
                return {
                    success: true,
                    message: `Email sent to ${payload.to} with subject "${payload.subject}".`
                };
            }
            break;

        case IntegrationProvider.GITHUB:
            if (action === 'create_issue') {
                return {
                    success: true,
                    message: `Issue #${Math.floor(Math.random() * 1000)} created in ${payload.repo}.`
                };
            }
            break;
            
        case IntegrationProvider.SLACK:
            if (action === 'send_message') {
                return {
                    success: true,
                    message: `Message sent to ${payload.channel}.`
                };
            }
            break;
    }

    return { success: false, message: "Unknown action or provider." };
};

// --- 4. Tool Definitions for Gemini (Function Calling) ---

import { FunctionDeclaration, Type } from "@google/genai";

export const getGeminiTools = (connectedProviders: IntegrationProvider[]): FunctionDeclaration[] => {
    const tools: FunctionDeclaration[] = [];

    if (connectedProviders.includes(IntegrationProvider.GOOGLE_CALENDAR)) {
        tools.push({
            name: "create_calendar_event",
            description: "Schedules a new event in the user's Google Calendar.",
            parameters: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING, description: "Title of the event" },
                    date: { type: Type.STRING, description: "Date in YYYY-MM-DD format" },
                    time: { type: Type.STRING, description: "Time of the event (e.g., 10:00 AM)" },
                    description: { type: Type.STRING, description: "Description or agenda for the event" }
                },
                required: ["title", "date", "time"]
            }
        });
    }

    if (connectedProviders.includes(IntegrationProvider.GMAIL)) {
        tools.push({
            name: "send_email",
            description: "Sends an email using Gmail.",
            parameters: {
                type: Type.OBJECT,
                properties: {
                    to: { type: Type.STRING, description: "Recipient email address" },
                    subject: { type: Type.STRING, description: "Subject of the email" },
                    body: { type: Type.STRING, description: "Body content of the email" }
                },
                required: ["to", "subject", "body"]
            }
        });
    }

    if (connectedProviders.includes(IntegrationProvider.GITHUB)) {
        tools.push({
            name: "create_github_issue",
            description: "Creates a new issue in a GitHub repository.",
            parameters: {
                type: Type.OBJECT,
                properties: {
                    repo: { type: Type.STRING, description: "Repository name (e.g., owner/repo)" },
                    title: { type: Type.STRING, description: "Issue title" },
                    body: { type: Type.STRING, description: "Issue description" }
                },
                required: ["repo", "title"]
            }
        });
    }
    
    if (connectedProviders.includes(IntegrationProvider.SLACK)) {
        tools.push({
            name: "send_slack_message",
            description: "Sends a message to a Slack channel.",
            parameters: {
                type: Type.OBJECT,
                properties: {
                    channel: { type: Type.STRING, description: "Channel name (e.g. #general) or User ID" },
                    message: { type: Type.STRING, description: "The message content to send" }
                },
                required: ["channel", "message"]
            }
        });
    }

    return tools;
};
