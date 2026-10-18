import { query } from '../config/db.js';

export const SiteContentModel = {
  all: () => query('SELECT content_key, title, body FROM site_contents'),
  upsert: (key, title, body) =>
    query(
      'INSERT INTO site_contents (content_key, title, body) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), body = VALUES(body)',
      [key, title, body],
    ),
};
