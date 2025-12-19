# Google Sheets Node

A comprehensive Google Sheets integration node for Node-Drop that enables reading, writing, and managing spreadsheet data.

## Features

- **Read Data**: Fetch data from sheets with optional header row parsing
- **Write Data**: Overwrite data in sheets starting from a specified cell
- **Append Data**: Add new rows to the end of a sheet
- **Update Cells**: Update specific cells with new values
- **Clear Range**: Clear a range of cells
- **Create Sheet**: Create new sheets in a spreadsheet
- **Delete Sheet**: Remove sheets from a spreadsheet
- **Get Sheet Info**: Retrieve metadata about sheets in a spreadsheet
- **Template Expressions**: Support for `{{json.field}}` expressions in parameters
- **Automatic Retry**: Built-in retry logic with exponential backoff
- **Multiple Auth Methods**: API Key, Service Account, or OAuth2

## Authentication

### Service Account (Recommended for automation)
1. Create a service account in Google Cloud Console
2. Download the JSON key file
3. Share the spreadsheet with the service account email
4. Use the JSON key in the node credentials

### OAuth2
1. Create OAuth2 credentials in Google Cloud Console
2. Configure the redirect URI
3. Authenticate through the OAuth2 flow

### API Key (Read-only)
1. Create an API key in Google Cloud Console
2. Use for read-only operations

## Operations

### Read
Reads data from a sheet with optional header row parsing.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet Name`: Name of the sheet (e.g., "Sheet1")
- `Range`: Optional range (e.g., "A1:D10")
- `Has Header Row`: Parse first row as headers

**Output:**
```json
{
  "success": true,
  "data": [{"Name": "John", "Age": 30}],
  "raw": [["Name", "Age"], ["John", 30]],
  "rowCount": 2
}
```

### Write
Overwrites data in a sheet starting from a specified cell.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet Name`: Name of the sheet
- `Starting Cell`: Cell to start writing (e.g., "A1")
- `Data`: 2D array or array of objects

**Output:**
```json
{
  "success": true,
  "updatedRows": 2,
  "updatedColumns": 2,
  "updatedCells": 4
}
```

### Append
Adds new rows to the end of a sheet.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet Name`: Name of the sheet
- `Data`: 2D array or array of objects

**Output:**
```json
{
  "success": true,
  "appendedRows": 2,
  "appendedCells": 4
}
```

### Update
Updates specific cells with new values.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet Name`: Name of the sheet
- `Update Data`: Object with cell references as keys (e.g., `{"A1": "value", "B2": 123}`)

**Output:**
```json
{
  "success": true,
  "updatedCells": 2
}
```

### Clear
Clears a range of cells.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet Name`: Name of the sheet
- `Range`: Optional range to clear (e.g., "A1:D10")

**Output:**
```json
{
  "success": true,
  "clearedRange": "Sheet1!A1:D10"
}
```

### Create Sheet
Creates a new sheet in the spreadsheet.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `New Sheet Name`: Name for the new sheet
- `Sheet Index`: Position to insert (0 = first)

**Output:**
```json
{
  "success": true,
  "sheetName": "New Sheet",
  "sheetId": 123456789
}
```

### Delete Sheet
Deletes a sheet from the spreadsheet.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL
- `Sheet ID`: ID of the sheet to delete

**Output:**
```json
{
  "success": true,
  "deletedSheetId": "123456789"
}
```

### Get Sheet Info
Retrieves metadata about all sheets in a spreadsheet.

**Parameters:**
- `Spreadsheet ID`: The ID from the sheet URL

**Output:**
```json
{
  "success": true,
  "title": "My Spreadsheet",
  "sheets": [
    {
      "sheetId": 0,
      "title": "Sheet1",
      "index": 0,
      "gridProperties": {
        "rowCount": 1000,
        "columnCount": 26
      }
    }
  ]
}
```

## Template Expressions

Use `{{json.field}}` syntax to reference input data:

```
Spreadsheet ID: {{json.spreadsheetId}}
Sheet Name: {{json.sheetName}}
Range: {{json.range}}
```

## Error Handling

The node includes comprehensive error handling:
- Authentication errors (401, 403)
- Rate limiting (429) with automatic retry
- Server errors (5xx) with exponential backoff
- Validation errors with helpful messages

## Examples

### Read and transform data
```javascript
// Read data from Sheet1
// Output: Array of objects with headers as keys
```

### Append user data
```javascript
// Input: {"name": "John", "email": "john@example.com"}
// Append to Sheet1 starting at A1
```

### Update specific cells
```javascript
// Update A1 with "New Value" and B2 with 123
// Use Update Data: {"A1": "New Value", "B2": 123}
```

## Scopes Required

- `https://www.googleapis.com/auth/spreadsheets` - Full access to spreadsheets
- `https://www.googleapis.com/auth/drive` - Drive access for file operations
- `https://www.googleapis.com/auth/drive.readonly` - Read-only drive access

## Troubleshooting

### "Spreadsheet not found"
- Verify the Spreadsheet ID is correct
- Ensure the service account has access to the spreadsheet
- Check that the spreadsheet hasn't been deleted

### "Sheet not found"
- Verify the sheet name matches exactly (case-sensitive)
- Use Get Sheet Info to see available sheets

### "Permission denied"
- Share the spreadsheet with the service account email
- Ensure OAuth2 token has required scopes

### Rate limiting
- The node automatically retries with exponential backoff
- Adjust Max Retries and Retry Delay in options if needed
