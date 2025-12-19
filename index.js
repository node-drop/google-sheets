/**
 * Google Sheets Custom Node Package
 * 
 * This package provides Google Sheets integration for Node-Drop
 * Uses global Google OAuth2 credentials (shared with Google Drive)
 */

const GoogleSheetsNode = require("./nodes/GoogleSheets.node.js");

module.exports = {
  nodes: [GoogleSheetsNode],
};
