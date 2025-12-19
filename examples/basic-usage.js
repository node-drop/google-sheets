/**
 * Google Sheets Node - Basic Usage Examples
 */

// Example 1: Read data from a sheet
const readExample = {
  operation: "read",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetName: "Sheet1",
  range: "A1:D10",
  hasHeaderRow: true,
};

// Example 2: Write data to a sheet
const writeExample = {
  operation: "write",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetName: "Sheet1",
  startingCell: "A1",
  data: [
    ["Name", "Email", "Age"],
    ["John Doe", "john@example.com", 30],
    ["Jane Smith", "jane@example.com", 28],
  ],
};

// Example 3: Append data to a sheet
const appendExample = {
  operation: "append",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetName: "Sheet1",
  data: [
    { Name: "Bob Johnson", Email: "bob@example.com", Age: 35 },
    { Name: "Alice Brown", Email: "alice@example.com", Age: 32 },
  ],
};

// Example 4: Update specific cells
const updateExample = {
  operation: "update",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetName: "Sheet1",
  updateData: {
    A1: "Updated Name",
    B2: "updated@example.com",
    C3: 25,
  },
};

// Example 5: Clear a range
const clearExample = {
  operation: "clear",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetName: "Sheet1",
  range: "A1:D10",
};

// Example 6: Create a new sheet
const createSheetExample = {
  operation: "createSheet",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  newSheetName: "Archive",
  sheetIndex: 1,
};

// Example 7: Delete a sheet
const deleteSheetExample = {
  operation: "deleteSheet",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
  sheetId: 123456789,
};

// Example 8: Get sheet information
const getSheetInfoExample = {
  operation: "getSheetInfo",
  spreadsheetId: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw",
};

module.exports = {
  readExample,
  writeExample,
  appendExample,
  updateExample,
  clearExample,
  createSheetExample,
  deleteSheetExample,
  getSheetInfoExample,
};
