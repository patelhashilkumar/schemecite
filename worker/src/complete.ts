export interface Message {
  role: "system" | "user";
  content: string;
}

/** The only way this app talks to a language model. Returns the parsed JSON, or null if it was not JSON. */
export type Complete = (messages: Message[], schema: object, maxTokens: number) => Promise<unknown>;

interface ChatReply {
  choices?: { message?: { content?: string | null } }[];
  usage?: { neurons?: number };
}

const GROQ = "https://api.groq.com/openai/v1/chat/completions";

/**
 * MODEL_PROVIDER picks the service: "workers-ai", or "groq" as a manual backup, which needs the GROQ_API_KEY
 * secret. onCost gets the Neurons that Cloudflare charged (Groq has none).
 */
export function completer(env: Env & { GROQ_API_KEY?: string }, onCost: (neurons: number) => void): Complete {
  return async (messages, schema, maxTokens) => {
    const body = {
      messages,
      temperature: 0,
      max_completion_tokens: maxTokens,
      response_format: { type: "json_schema" as const, json_schema: { name: "reply", schema, strict: true } },
    };
    let reply: ChatReply;
    if ((env.MODEL_PROVIDER as string) === "groq") {
      const response = await fetch(GROQ, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.MODEL, ...body }),
      });
      if (!response.ok) throw new Error(`groq ${response.status}`);
      reply = await response.json();
    } else {
      // Thinking is off: it would spend most of the free quota on text nobody sees.
      const options = { ...body, chat_template_kwargs: { enable_thinking: false } };
      reply = (await env.AI.run(env.MODEL as "@cf/google/gemma-4-26b-a4b-it", options as never)) as ChatReply;
    }
    onCost(reply.usage?.neurons ?? 0);
    try {
      return JSON.parse(reply.choices?.[0]?.message?.content ?? "");
    } catch {
      return null;
    }
  };
}
