import { TriggerClient } from "@trigger.dev/sdk";

export const triggerClient = new TriggerClient({
    baseURL: process.env.TRIGGER_API_URL!,
    accessToken: process.env.TRIGGER_API_KEY!,
});