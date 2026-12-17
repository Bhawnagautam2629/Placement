const Notification = require('../models/Notification');

async function createNotification({ userId, title, message, type = 'system', relatedEntityId = null }) {
  if (!userId) return null;
  return Notification.create({
    userId,
    title,
    message,
    type,
    relatedEntityId,
  });
}

async function createBulkNotifications(userIds, { title, message, type = 'system', relatedEntityId = null }) {
  if (!Array.isArray(userIds) || userIds.length === 0) return [];
  const docs = userIds.map((userId) => ({
    userId,
    title,
    message,
    type,
    relatedEntityId,
  }));
  return Notification.insertMany(docs);
}

module.exports = { createNotification, createBulkNotifications };
