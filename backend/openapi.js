const error = {
  description: "Fel",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
    },
  },
};

const auth = [{ clerk: [] }];

export const openApi = {
  openapi: "3.0.3",
  info: {
    title: "Cooksphere API",
    version: "0.1.0",
    description:
      "Inköpslista och receptsamtal för den inloggade användaren. Gränssnittet körs på http://localhost:5173. Skicka Clerk-sessionens token som Bearer.",
  },
  servers: [{ url: "http://localhost:3001" }],
  tags: [
    { name: "Status" },
    { name: "Inköp" },
    { name: "Samtal" },
  ],
  components: {
    securitySchemes: {
      clerk: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Token från Clerk, samma som gränssnittet skickar i Authorization.",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: { error: { type: "string" } },
        required: ["error"],
      },
      ShoppingItem: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          amount: { type: "string" },
          note: { type: "string" },
          checked: { type: "boolean" },
          createdAt: { type: "integer", description: "Tidpunkt i millisekunder." },
        },
        required: ["id", "name", "amount", "note", "checked", "createdAt"],
      },
      ShoppingInput: {
        type: "object",
        properties: {
          name: { type: "string" },
          amount: { type: "string" },
          note: { type: "string" },
        },
        required: ["name"],
      },
      ShoppingPatch: {
        type: "object",
        properties: {
          name: { type: "string" },
          amount: { type: "string" },
          note: { type: "string" },
          checked: { type: "boolean" },
        },
      },
      ConversationSummary: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          title: { type: "string" },
          updatedAt: { type: "integer", description: "Tidpunkt i millisekunder." },
        },
        required: ["id", "title", "updatedAt"],
      },
      Conversation: {
        allOf: [
          { $ref: "#/components/schemas/ConversationSummary" },
          {
            type: "object",
            properties: {
              messages: { type: "array", items: { type: "object" } },
            },
            required: ["messages"],
          },
        ],
      },
    },
  },
  paths: {
    "/api/status": {
      get: {
        tags: ["Status"],
        summary: "Visar om Grok-nyckeln är satt",
        security: auth,
        responses: {
          200: {
            description: "Status",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { grok: { type: "boolean" } },
                  required: ["grok"],
                },
              },
            },
          },
          401: error,
        },
      },
    },
    "/api/shopping": {
      get: {
        tags: ["Inköp"],
        summary: "Listar inköpen för den inloggade användaren",
        security: auth,
        responses: {
          200: {
            description: "Inköpslistan",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/ShoppingItem" } },
              },
            },
          },
          401: error,
        },
      },
      post: {
        tags: ["Inköp"],
        summary: "Lägger till en vara",
        security: auth,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ShoppingInput" } },
          },
        },
        responses: {
          201: {
            description: "Varan skapades",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ShoppingItem" } },
            },
          },
          400: error,
          401: error,
        },
      },
    },
    "/api/shopping/clear-checked": {
      post: {
        tags: ["Inköp"],
        summary: "Tar bort avbockade varor",
        security: auth,
        responses: {
          200: {
            description: "Antal borttagna varor",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { removed: { type: "integer" } },
                  required: ["removed"],
                },
              },
            },
          },
          401: error,
        },
      },
    },
    "/api/shopping/{id}": {
      patch: {
        tags: ["Inköp"],
        summary: "Ändrar en vara",
        security: auth,
        parameters: [{ $ref: "#/components/parameters/id" }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ShoppingPatch" } },
          },
        },
        responses: {
          200: {
            description: "Den uppdaterade varan",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/ShoppingItem" } },
            },
          },
          400: error,
          401: error,
          404: error,
        },
      },
      delete: {
        tags: ["Inköp"],
        summary: "Tar bort en vara",
        security: auth,
        parameters: [{ $ref: "#/components/parameters/id" }],
        responses: {
          204: { description: "Varan togs bort" },
          401: error,
          404: error,
        },
      },
    },
    "/api/conversations": {
      get: {
        tags: ["Samtal"],
        summary: "Listar samtalen",
        security: auth,
        responses: {
          200: {
            description: "Samtalen, nyast först",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/ConversationSummary" } },
              },
            },
          },
          401: error,
        },
      },
      post: {
        tags: ["Samtal"],
        summary: "Skapar ett tomt samtal",
        security: auth,
        responses: {
          201: {
            description: "Det nya samtalet",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Conversation" } },
            },
          },
          401: error,
        },
      },
    },
    "/api/conversations/{id}": {
      get: {
        tags: ["Samtal"],
        summary: "Hämtar ett samtal med meddelanden",
        security: auth,
        parameters: [{ $ref: "#/components/parameters/id" }],
        responses: {
          200: {
            description: "Samtalet",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Conversation" } },
            },
          },
          401: error,
          404: error,
        },
      },
      delete: {
        tags: ["Samtal"],
        summary: "Tar bort ett samtal",
        security: auth,
        parameters: [{ $ref: "#/components/parameters/id" }],
        responses: {
          204: { description: "Samtalet togs bort" },
          401: error,
          404: error,
        },
      },
    },
    "/api/chat": {
      post: {
        tags: ["Samtal"],
        summary: "Skickar ett meddelande till Grok",
        description:
          "Svaret är en ström, inte JSON. Utan XAI_API_KEY svarar servern 503 med vanlig text.",
        security: auth,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  conversationId: { type: "string", format: "uuid" },
                  messages: { type: "array", items: { type: "object" } },
                },
                required: ["conversationId", "messages"],
              },
            },
          },
        },
        responses: {
          200: { description: "Strömmat svar från Grok" },
          400: error,
          401: error,
          404: error,
          503: {
            description: "Grok-nyckeln saknas",
            content: { "text/plain": { schema: { type: "string" } } },
          },
        },
      },
    },
  },
};

openApi.components.parameters = {
  id: {
    name: "id",
    in: "path",
    required: true,
    schema: { type: "string", format: "uuid" },
  },
};
