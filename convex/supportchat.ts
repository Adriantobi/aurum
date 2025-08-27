import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Create a new support ticket
export const createSupportTicket = mutation({
  args: {
    issue: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userId = identity.subject;

    const ticketId = await ctx.db.insert("supportChat", {
      issue: args.issue,
      userId: userId,
      status: "open",
    });

    // Create initial message
    await ctx.db.insert("supportChatMessages", {
      supportChatId: ticketId,
      message: args.issue,
      fromUser: true,
    });

    return ticketId;
  },
});

// Get all support tickets for a user
export const getUserTickets = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const userId = identity.subject;

    return await ctx.db
      .query("supportChat")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
  },
});

// Get all messages for a specific ticket
export const getTicketMessages = query({
  args: { ticketId: v.id("supportChat") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // Verify ticket ownership
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket || ticket.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    return await ctx.db
      .query("supportChatMessages")
      .filter((q) => q.eq(q.field("supportChatId"), args.ticketId))
      .collect();
  },
});

// Send a message in a support ticket
export const sendMessage = mutation({
  args: {
    ticketId: v.id("supportChat"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // Verify ticket ownership
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket || ticket.userId !== identity.subject) {
      throw new Error("Unauthorized");
    }

    return await ctx.db.insert("supportChatMessages", {
      supportChatId: args.ticketId,
      message: args.message,
      fromUser: true,
    });
  },
});

// Admin functions (need to be protected by admin authentication)
export const getAllTickets = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity || !isAdmin(identity)) {
      throw new Error("Unauthorized");
    }

    return await ctx.db.query("supportChat").collect();
  },
});

export const adminSendMessage = mutation({
  args: {
    ticketId: v.id("supportChat"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity || !isAdmin(identity)) {
      throw new Error("Unauthorized");
    }

    return await ctx.db.insert("supportChatMessages", {
      supportChatId: args.ticketId,
      message: args.message,
      fromUser: false,
    });
  },
});

export const getSupportChat = query({
  args: {
    ticketId: v.id("supportChat"),
  },
  handler: async (ctx, { ticketId }) => {
    return await ctx.db.get(ticketId);
  },
});

// Helper function to check if user is admin
function isAdmin(identity: any): boolean {
  // Implement your admin check logic here
  // For example, check if user email is in admin list or has admin role
  return identity.email?.endsWith("@jeffreyai.com") ?? false;
}
