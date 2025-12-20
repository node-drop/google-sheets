/**
 * Google Sheets Node
 * 
 * Read, write, and manage Google Sheets data.
 * Supports multiple operations including:
 * - Read data from sheets
 * - Write/append data to sheets
 * - Update cells
 * - Clear ranges
 * - Create/delete sheets
 * 
 * Features:
 * - Template expressions ({{json.field}})
 * - Batch operations
 * - Automatic retry logic
 * - Rich error handling
 * - Uses global Google OAuth2 credentials (shared with Google Drive)
 */

const { google } = require("googleapis");

const GoogleSheetsNode = {
  identifier: "google-sheets",
  displayName: "Google Sheets",
  name: "google-sheets",
  group: ["data", "google"],
  version: 1,
  description: "Read, write, and manage Google Sheets data",
  icon: "file:icon.svg",
  color: "#eee",
  defaults: {
    name: "Google Sheets",
    operation: "read",
  },
  inputs: ["main"],
  outputs: ["main"],

  credentials: [
    {
      name: "googleOAuth2",
      displayName: "Google Sheets Account",
      required: false,
      properties: [
        {
          name: "services",
          value: "sheets",
        },
      ],
    },
  ],

  properties: [
    {
      displayName: "Authentication",
      name: "authentication",
      type: "credential",
      required: true,
      default: "",
      description: "Select Google Sheets credentials (uses global Google OAuth2)",
      placeholder: "Select credentials...",
      allowedTypes: ["googleOAuth2"],
    },
    {
      displayName: "Operation",
      name: "operation",
      type: "autocomplete",
      required: true,
      default: "read",
      typeOptions: {
        loadOptionsMethod: "getOperations",
      },
      tooltip: "Select the operation to perform on the spreadsheet",
    },
    
    {
      displayName: "Title",
      name: "title",
      type: "string",
      required: true,
      default: "New Spreadsheet",
      placeholder: "My Spreadsheet",
      description: "Title of the new spreadsheet",
      displayOptions: {
        show: {
          operation: ["create"],
        },
      },
    },

    // Common fields
    {
      displayName: "Spreadsheet ID",
      name: "spreadsheetId",
      type: "autocomplete",
      required: true,
      default: "",
      typeOptions: {
        loadOptionsMethod: "getSpreadsheets",
        loadOptionsDependsOn: ["authentication"],
      },
      description: "Select a Google Sheet or enter the spreadsheet ID",
      displayOptions: {
        show: {
          operation: ["read", "write", "append", "update", "clear", "createSheet", "deleteSheet", "getSheetInfo"],
        },
      },
    },

    // Read operation fields
    {
      displayName: "Sheet Name",
      name: "sheetName",
      type: "autocomplete",
      required: false,
      default: "",
      typeOptions: {
        loadOptionsMethod: "getSheets",
        loadOptionsDependsOn: ["spreadsheetId", "authentication"],
      },
      placeholder: "Select a sheet",
      tooltip: "Name of the sheet to perform the operation on",
      displayOptions: {
        show: {
          operation: ["read", "write", "append", "update", "clear"],
        },
      },
    },
    {
      displayName: "Range",
      name: "range",
      type: "expression",
      default: "",
      placeholder: "A1:D10 or {{json.range}}",
      description: "Range to read (e.g., A1:D10). Leave empty to read entire sheet",
      displayOptions: {
        show: {
          operation: ["read", "clear"],
        },
      },
    },
    {
      displayName: "Has Header Row",
      name: "hasHeaderRow",
      type: "boolean",
      default: true,
      description: "First row contains headers",
      displayOptions: {
        show: {
          operation: ["read"],
        },
      },
    },

    // Write/Append operation fields - Mapping mode selector
    {
      displayName: "Mapping Mode",
      name: "mappingMode",
      type: "options",
      default: "manual",
      description: "Choose how to map data to cells",
      displayOptions: {
        show: {
          operation: ["write", "append"],
        },
      },
      options: [
        {
          name: "Map Each Cell Manually",
          value: "manual",
          description: "Specify each cell individually",
        },
        {
          name: "Map Automatically",
          value: "automatic",
          description: "Auto-map JSON data to columns",
        },
        {
          name: "Column Mapping",
          value: "columnMap",
          description: "Map columns like in database operations",
        },
      ],
    },

    // Write/Append operation fields - Cell mapping
    {
      displayName: "Row Data",
      name: "rowData",
      type: "collection",
      required: true,
      default: [],
      description: "Map cells to values for your row",
      displayOptions: {
        show: {
          operation: ["write", "append"],
          mappingMode: ["manual"],
        },
      },
      typeOptions: {
        multipleValues: true,
        multipleValueButtonText: "Add Cell",
      },
      component: "RepeatingField",
      componentProps: {
        compact: false,
        fields: [
          {
            displayName: "Cell",
            name: "cell",
            type: "string",
            required: true,
            default: "",
            placeholder: "A, B, C, A1, B5, etc.",
            description: "Cell reference (A, B, C, AA, AB...) or with row (A1, B5, AA10...)",
          },
          {
            displayName: "Value",
            name: "value",
            type: "expression",
            required: true,
            default: "",
            placeholder: "Enter value or {{json.field}}",
            description: "Value or expression",
          },
        ],
      },
    },

    // JSON data input for direct insertion
    {
      displayName: "JSON Data",
      name: "jsonData",
      type: "expression",
      required: false,
      default: "{}",
      placeholder: '{"name": "John", "email": "john@example.com"} or {{json.data}}',
      description: "JSON object (converted to row) or 2D array of rows to insert directly. Supports expressions like {{json.data}}",
      displayOptions: {
        show: {
          operation: ["write", "append"],
          mappingMode: ["automatic"],
        },
      },
    },

    // Column mapping for structured data
    {
      displayName: "Column Mapping",
      name: "columnMapping",
      type: "columnsMap",
      required: false,
      default: {},
      description: "Map sheet columns to values using expressions. Each column will have an input field.",
      displayOptions: {
        show: {
          operation: ["write", "append"],
          mappingMode: ["columnMap"],
        },
      },
      typeOptions: {
        loadOptionsMethod: "getSheetColumns",
        loadOptionsDependsOn: ["spreadsheetId", "sheetName"],
      },
    },

    // Update operation fields
    {
      displayName: "Update Data",
      name: "updateData",
      type: "json",
      required: true,
      default: "{}",
      placeholder: '{"A1": "value", "B2": 123, "C3": true}',
      description: "Cell updates as object with cell references as keys",
      displayOptions: {
        show: {
          operation: ["update"],
        },
      },
    },

    // Create Sheet fields
    {
      displayName: "New Sheet Name",
      name: "newSheetName",
      type: "expression",
      required: true,
      default: "",
      placeholder: "New Sheet or {{json.sheetName}}",
      description: "Name for the new sheet",
      displayOptions: {
        show: {
          operation: ["createSheet"],
        },
      },
    },
    {
      displayName: "Sheet Index",
      name: "sheetIndex",
      type: "number",
      default: 0,
      description: "Position to insert the new sheet (0 = first)",
      displayOptions: {
        show: {
          operation: ["createSheet"],
        },
      },
    },

    // Delete Sheet fields
    {
      displayName: "Sheet ID",
      name: "sheetId",
      type: "expression",
      required: true,
      default: "",
      placeholder: "0 or {{json.sheetId}}",
      description: "Sheet ID to delete (get from getSheetInfo operation)",
      displayOptions: {
        show: {
          operation: ["deleteSheet"],
        },
      },
    },

    // Options
    {
      displayName: "Options",
      name: "options",
      type: "collection",
      default: {},
      placeholder: "Add Option",
      description: "Additional configuration options",
      options: [
        {
          displayName: "Timeout (ms)",
          name: "timeout",
          type: "number",
          default: 30000,
          description: "Request timeout in milliseconds",
        },
        {
          displayName: "Max Retries",
          name: "maxRetries",
          type: "number",
          default: 3,
          description: "Number of retry attempts",
        },
        {
          displayName: "Retry Delay (ms)",
          name: "retryDelay",
          type: "number",
          default: 1000,
          description: "Initial delay between retries (exponential backoff)",
        },
        {
          displayName: "Value Render Option",
          name: "valueRenderOption",
          type: "options",
          default: "FORMATTED_VALUE",
          description: "How to render values in responses",
          options: [
            {
              name: "Formatted Value",
              value: "FORMATTED_VALUE",
              description: "Values formatted according to cell format",
            },
            {
              name: "Unformatted Value",
              value: "UNFORMATTED_VALUE",
              description: "Raw values without formatting",
            },
          
            {
              name: "Formula",
              value: "FORMULA",
              description: "Formulas instead of calculated values",
            },
          ],
        },
        {
          displayName: "Value Input Option",
          name: "valueInputOption",
          type: "options",
          default: "USER_ENTERED",
          description: "How to interpret input data",
          options: [
            {
              name: "User Entered",
              value: "USER_ENTERED",
              description: "Parse values as if entered by user (numbers remain numbers, strings convert if possible)",
            },
            {
              name: "Raw",
              value: "RAW",
              description: "Store values as-is without parsing",
            },
          ],
        },
      ],
    },
  ],

  async execute(inputData) {
    const items = inputData.main?.[0] || [];
    const results = [];
    const operation = this.getNodeParameter("operation");
    const options = this.getNodeParameter("options", {});

    try {
      // Get credentials - use global googleOAuth2 like Google Drive does
      let credentials = null;
      let credentialType = null;

      try {
        credentials = await this.getCredentials("googleOAuth2");
        if (credentials && credentials.clientId && credentials.clientSecret) {
          credentialType = "oauth2";
        }
      } catch (error) {
        // OAuth2 not available
      }

      if (!credentials || !credentialType) {
        throw new Error("Google Sheets credentials are required. Please configure Google OAuth2 credentials.");
      }

      // Create auth using global googleOAuth2 credentials
      let auth;
      if (credentialType === "oauth2") {
        auth = new google.auth.OAuth2(
          credentials.clientId,
          credentials.clientSecret
        );
        auth.setCredentials({
          access_token: credentials.accessToken,
          refresh_token: credentials.refreshToken,
        });
      } else {
        throw new Error("Invalid credential type");
      }

      // Initialize Sheets API client
      const sheetsClient = google.sheets({ version: "v4", auth });

      // Configure retry settings
      const maxRetries = options.maxRetries !== undefined ? options.maxRetries : 3;
      const retryDelay = options.retryDelay || 1000;
      const timeout = options.timeout || 30000;

      // Process each input item
      const itemsToProcess = items.length > 0 ? items : [{ json: {} }];

      for (const item of itemsToProcess) {
        try {
          let result;

          switch (operation) {
            case "read":
              result = await this.readSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "write":
              result = await this.writeSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "append":
              result = await this.appendSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "update":
              result = await this.updateSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "clear":
              result = await this.clearSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "createSheet":
              result = await this.createSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "deleteSheet":
              result = await this.deleteSheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "getSheetInfo":
              result = await this.getSheetInfo(item, sheetsClient, maxRetries, retryDelay);
              break;
            case "create":
              result = await this.createSpreadsheet(item, sheetsClient, maxRetries, retryDelay);
              break;
            default:
              throw new Error(`Unknown operation: ${operation}`);
          }

          results.push({ json: result });
        } catch (error) {
          if (this.settings?.continueOnFail) {
            results.push({
              json: {
                success: false,
                error: error.message,
                operation,
              },
            });
          } else {
            throw error;
          }
        }
      }

      return [{ main: results }];
    } catch (error) {
      this.logger.error("Google Sheets Node Error:", {
        operation,
        error: error.message,
      });
      throw error;
    }
  },

  /**
   * Initialize Google Sheets API client
   */
  async initializeSheetsClient(credentials, accessToken) {
    if (credentials?.authenticationType === "serviceAccount") {
      const serviceAccount = typeof credentials.serviceAccountJson === "string"
        ? JSON.parse(credentials.serviceAccountJson)
        : credentials.serviceAccountJson;

      const auth = new JWT({
        email: serviceAccount.client_email,
        key: serviceAccount.private_key,
        scopes: [
          "https://www.googleapis.com/auth/spreadsheets",
          "https://www.googleapis.com/auth/drive",
        ],
      });

      return google.sheets({ version: "v4", auth });
    } else if (accessToken) {
      const auth = {
        getAccessToken: async () => ({ token: accessToken }),
      };
      return google.sheets({ version: "v4", auth });
    } else if (credentials?.apiKey) {
      return google.sheets({ version: "v4", key: credentials.apiKey });
    }

    throw new Error("No valid credentials found");
  },

  /**
   * Read data from a sheet
   */
  async readSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const range = this.resolveValue(this.getNodeParameter("range", ""), item.json);
    const hasHeaderRow = this.getNodeParameter("hasHeaderRow", true);
    const valueRenderOption = this.getNodeParameter("options.valueRenderOption", "FORMATTED_VALUE");

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    if (!sheetName || sheetName.trim() === "") {
      throw new Error("Sheet Name is required for read operation");
    }

    const fullRange = range ? `${sheetName}!${range}` : sheetName;

    this.logger.info("Reading from Google Sheet", {
      spreadsheetId,
      range: fullRange,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.get({
          spreadsheetId,
          range: fullRange,
          valueRenderOption,
        });
      },
      maxRetries,
      retryDelay
    );

    const values = response.data.values || [];

    // Convert to objects if header row exists
    let data = values;
    if (hasHeaderRow && values.length > 0) {
      const headers = values[0];
      data = values.slice(1).map((row) => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index] || null;
        });
        return obj;
      });
    }

    return {
      success: true,
      spreadsheetId,
      sheet: sheetName,
      range: fullRange,
      rowCount: values.length,
      data,
      raw: values,
    };
  },

  /**
   * Write data to a sheet (overwrites)
   */
  async writeSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const mappingMode = this.getNodeParameter("mappingMode", "manual");
    const rowDataParam = this.getNodeParameter("rowData", []);
    const jsonDataParam = this.getNodeParameter("jsonData", "{}");
    const columnMappingParam = this.getNodeParameter("columnMapping", {});
    const options = this.getNodeParameter("options", {});
    const valueInputOption = options.valueInputOption || "USER_ENTERED";

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    if (!sheetName || sheetName.trim() === "") {
      throw new Error("Sheet Name is required for write operation");
    }

    let data = [];

    if (mappingMode === "manual") {
      // Handle cell-by-cell mapping
      if (!Array.isArray(rowDataParam) || rowDataParam.length === 0) {
        throw new Error("Please add at least one cell mapping");
      }

      for (let i = 0; i < rowDataParam.length; i++) {
        const row = rowDataParam[i];
        if (!row.values || !row.values.cell || row.values.cell.trim() === "") {
          throw new Error(`Row ${i + 1}: Cell is required. Use cell reference (A, B, C, etc) or with row (A1, B5, etc).`);
        }
        
        const cellInput = row.values.cell.trim().toUpperCase();
        const value = this.resolveValue(row.values.value, item.json);
        
        // Validate cell reference format (e.g., A1, B5, AA10, etc.)
        if (!/^[A-Z]+(\d+)?$/.test(cellInput)) {
          throw new Error(`Row ${i + 1}: Invalid cell reference "${cellInput}". Use A, B, C, AA, AB (column only) or A1, B5, AA10 (with row).`);
        }
        
        // If only column letters provided (no row number), default to row 1
        const cellRef = /\d/.test(cellInput) ? `${sheetName}!${cellInput}` : `${sheetName}!${cellInput}1`;
        
        data.push({
          range: cellRef,
          values: [[value]],
        });
      }

      this.logger.info("Writing cell data to Google Sheet - manual mapping", {
        spreadsheetId,
        sheet: sheetName,
        cellCount: data.length,
        valueInputOption,
      });
    } else if (mappingMode === "automatic") {
      // Handle JSON data input
      // When using expression type, the value is already resolved by the framework
      let jsonData = jsonDataParam;
      
      // If it's a string (literal JSON), try to parse it
      if (typeof jsonData === "string") {
        try {
          jsonData = JSON.parse(jsonData);
        } catch (e) {
          throw new Error(`Invalid JSON data: ${e.message}`);
        }
      }
      
      // jsonData should now be an object or array
      if (!jsonData || (typeof jsonData === "object" && Object.keys(jsonData).length === 0)) {
        throw new Error("Please provide JSON data for automatic mapping");
      }

      data = this.convertJsonToSheetData(jsonData, sheetName);
      this.logger.info("Writing JSON data to Google Sheet - automatic mapping", {
        spreadsheetId,
        sheet: sheetName,
        rowCount: data.length,
        valueInputOption,
      });
    } else if (mappingMode === "columnMap") {
      // Handle column mapping
      if (!columnMappingParam || Object.keys(columnMappingParam).length === 0) {
        throw new Error("Please configure column mapping. No columns found in the sheet.");
      }

      // Convert column mapping to cell updates
      let colIndex = 0;
      for (const [columnName, value] of Object.entries(columnMappingParam)) {
        const resolvedValue = this.resolveValue(value, item.json);
        const cellRef = `${sheetName}!${this.indexToColumnLetter(colIndex)}1`;
        
        data.push({
          range: cellRef,
          values: [[resolvedValue]],
        });
        
        colIndex++;
      }

      this.logger.info("Writing data to Google Sheet - column mapping", {
        spreadsheetId,
        sheet: sheetName,
        columnCount: Object.keys(columnMappingParam).length,
        valueInputOption,
      });
    } else {
      throw new Error(`Unknown mapping mode: ${mappingMode}`);
    }

    const response = await this.retryRequest(
      async () => {
        const requestBody = {
          data,
          valueInputOption,
        };
        this.logger.info("batchUpdate request body", {
          dataCount: data.length,
          valueInputOption,
        });
        return await sheetsClient.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody,
        });
      },
      maxRetries,
      retryDelay
    );

    this.logger.info("Write response", {
      totalUpdatedCells: response.data.totalUpdatedCells,
      totalUpdatedColumns: response.data.totalUpdatedColumns,
      totalUpdatedRows: response.data.totalUpdatedRows,
      responses: response.data.responses?.length || 0,
    });

    return {
      success: true,
      spreadsheetId,
      sheet: sheetName,
      updatedCells: response.data.totalUpdatedCells,
      updatedRows: response.data.totalUpdatedRows,
      updatedColumns: response.data.totalUpdatedColumns,
      responses: response.data.responses?.length || 0,
    };
  },

  /**
   * Append data to a sheet
   */
  async appendSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const mappingMode = this.getNodeParameter("mappingMode", "manual");
    const rowDataParam = this.getNodeParameter("rowData", []);
    const jsonDataParam = this.getNodeParameter("jsonData", "{}");
    const columnMappingParam = this.getNodeParameter("columnMapping", {});
    const options = this.getNodeParameter("options", {});
    const valueInputOption = options.valueInputOption || "USER_ENTERED";

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    if (!sheetName || sheetName.trim() === "") {
      throw new Error("Sheet Name is required for append operation");
    }

    let values = [];

    if (mappingMode === "manual") {
      // Handle cell-by-cell mapping
      if (!Array.isArray(rowDataParam) || rowDataParam.length === 0) {
        throw new Error("Please add at least one cell mapping");
      }

      const columnValueMap = {};
      let maxColumnIndex = -1;

      for (let i = 0; i < rowDataParam.length; i++) {
        const row = rowDataParam[i];
        if (!row.values || !row.values.cell || row.values.cell.trim() === "") {
          throw new Error(`Row ${i + 1}: Cell is required. Use cell reference (A, B, C, etc) or with row (A1, B5, etc).`);
        }
        
        const cellInput = row.values.cell.trim().toUpperCase();
        const value = this.resolveValue(row.values.value, item.json);
        
        // Validate cell reference format (e.g., A1, B5, AA10, etc.)
        if (!/^[A-Z]+(\d+)?$/.test(cellInput)) {
          throw new Error(`Row ${i + 1}: Invalid cell reference "${cellInput}". Use A, B, C, AA, AB (column only) or A1, B5, AA10 (with row).`);
        }
        
        // Extract column letters only (remove row number if present)
        const column = cellInput.replace(/\d+$/, '');
        
        // Convert column letter to index (A=0, B=1, C=2, etc.)
        let columnIndex = 0;
        for (let j = 0; j < column.length; j++) {
          columnIndex = columnIndex * 26 + (column.charCodeAt(j) - 64);
        }
        columnIndex = columnIndex - 1; // Convert to 0-based
        
        if (columnIndex < 0) {
          throw new Error(`Row ${i + 1}: Invalid column "${column}". Use A, B, C, etc.`);
        }
        
        columnValueMap[columnIndex] = value;
        maxColumnIndex = Math.max(maxColumnIndex, columnIndex);
      }

      // Build the row array
      const rowArray = [];
      for (let i = 0; i <= maxColumnIndex; i++) {
        rowArray[i] = columnValueMap[i] !== undefined ? columnValueMap[i] : "";
      }

      values = [rowArray];

      this.logger.info("Appending cell data to Google Sheet - manual mapping", {
        spreadsheetId,
        sheet: sheetName,
        rowCount: values.length,
      });
    } else if (mappingMode === "automatic") {
      // Handle JSON data input
      // When using expression type, the value is already resolved by the framework
      let jsonData = jsonDataParam;
      
      // If it's a string (literal JSON), try to parse it
      if (typeof jsonData === "string") {
        try {
          jsonData = JSON.parse(jsonData);
        } catch (e) {
          throw new Error(`Invalid JSON data: ${e.message}`);
        }
      }
      
      // jsonData should now be an object or array
      if (!jsonData || (typeof jsonData === "object" && Object.keys(jsonData).length === 0)) {
        throw new Error("Please provide JSON data for automatic mapping");
      }

      values = this.convertJsonToRows(jsonData);
      this.logger.info("Appending JSON data to Google Sheet - automatic mapping", {
        spreadsheetId,
        sheet: sheetName,
        rowCount: values.length,
        valueInputOption,
      });
    } else if (mappingMode === "columnMap") {
      // Handle column mapping
      if (!columnMappingParam || Object.keys(columnMappingParam).length === 0) {
        throw new Error("Please configure column mapping. No columns found in the sheet.");
      }

      // Convert column mapping to row values
      const rowValues = [];
      for (const [columnName, value] of Object.entries(columnMappingParam)) {
        const resolvedValue = this.resolveValue(value, item.json);
        rowValues.push(resolvedValue);
      }

      values = [rowValues];

      this.logger.info("Appending data to Google Sheet - column mapping", {
        spreadsheetId,
        sheet: sheetName,
        columnCount: Object.keys(columnMappingParam).length,
        valueInputOption,
      });
    } else {
      throw new Error(`Unknown mapping mode: ${mappingMode}`);
    }

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.append({
          spreadsheetId,
          range: sheetName,
          valueInputOption,
          requestBody: { values },
        });
      },
      maxRetries,
      retryDelay
    );

    return {
      success: true,
      spreadsheetId,
      sheet: sheetName,
      appendedRows: response.data.updates.updatedRows,
      appendedCells: response.data.updates.updatedCells,
      tableRange: response.data.tableRange,
    };
  },

  /**
   * Update specific cells
   */
  async updateSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const updateDataParam = this.getNodeParameter("updateData");
    const valueInputOption = this.getNodeParameter("options.valueInputOption", "USER_ENTERED");

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    if (!sheetName || sheetName.trim() === "") {
      throw new Error("Sheet Name is required for update operation");
    }

    const updateData = typeof updateDataParam === "string" ? JSON.parse(updateDataParam) : updateDataParam;

    // Build requests for each cell update
    const requests = Object.entries(updateData).map(([cell, value]) => ({
      range: `${sheetName}!${cell}`,
      values: [[value]],
    }));

    this.logger.info("Updating Google Sheet cells", {
      spreadsheetId,
      sheet: sheetName,
      cellCount: requests.length,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody: { data: requests, valueInputOption },
        });
      },
      maxRetries,
      retryDelay
    );

    return {
      success: true,
      spreadsheetId,
      sheet: sheetName,
      updatedCells: requests.length,
      responses: response.data.responses,
    };
  },

  /**
   * Clear a range of cells
   */
  async clearSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const range = this.resolveValue(this.getNodeParameter("range", ""), item.json);

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    if (!sheetName || sheetName.trim() === "") {
      throw new Error("Sheet Name is required for clear operation");
    }

    const fullRange = range ? `${sheetName}!${range}` : sheetName;

    this.logger.info("Clearing Google Sheet range", {
      spreadsheetId,
      range: fullRange,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.clear({
          spreadsheetId,
          range: fullRange,
        });
      },
      maxRetries,
      retryDelay
    );

    return {
      success: true,
      spreadsheetId,
      sheet: sheetName,
      clearedRange: response.data.clearedRange,
    };
  },

  /**
   * Create a new sheet
   */
  async createSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const newSheetName = this.resolveValue(this.getNodeParameter("newSheetName"), item.json);
    const sheetIndex = this.getNodeParameter("sheetIndex", 0);

    if (!spreadsheetId || !newSheetName) {
      throw new Error("Spreadsheet ID and New Sheet Name are required");
    }

    this.logger.info("Creating new Google Sheet", {
      spreadsheetId,
      sheetName: newSheetName,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [
              {
                addSheet: {
                  properties: {
                    title: newSheetName,
                    index: sheetIndex,
                  },
                },
              },
            ],
          },
        });
      },
      maxRetries,
      retryDelay
    );

    const sheetId = response.data.replies[0].addSheet.properties.sheetId;

    return {
      success: true,
      spreadsheetId,
      sheetName: newSheetName,
      sheetId,
      index: sheetIndex,
    };
  },

  /**
   * Delete a sheet
   */
  async deleteSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetId = this.resolveValue(this.getNodeParameter("sheetId"), item.json);

    if (!spreadsheetId || sheetId === "") {
      throw new Error("Spreadsheet ID and Sheet ID are required");
    }

    this.logger.info("Deleting Google Sheet", {
      spreadsheetId,
      sheetId,
    });

    await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [
              {
                deleteSheet: {
                  sheetId: parseInt(sheetId),
                },
              },
            ],
          },
        });
      },
      maxRetries,
      retryDelay
    );

    return {
      success: true,
      spreadsheetId,
      deletedSheetId: sheetId,
    };
  },

  /**
   * Get information about sheets in a spreadsheet
   */
  async getSheetInfo(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);

    if (!spreadsheetId) {
      throw new Error("Spreadsheet ID is required");
    }

    this.logger.info("Getting Google Sheet info", {
      spreadsheetId,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.get({
          spreadsheetId,
          fields: "spreadsheetId,properties,sheets",
        });
      },
      maxRetries,
      retryDelay
    );

    const sheets = response.data.sheets.map((sheet) => ({
      sheetId: sheet.properties.sheetId,
      title: sheet.properties.title,
      index: sheet.properties.index,
      sheetType: sheet.properties.sheetType,
      gridProperties: sheet.properties.gridProperties,
    }));

    return {
      success: true,
      spreadsheetId,
      title: response.data.properties.title,
      locale: response.data.properties.locale,
      timeZone: response.data.properties.timeZone,
      sheets,
    };
  },

  /**
   * Create a new spreadsheet file
   */
  async createSpreadsheet(item, sheetsClient, maxRetries, retryDelay) {
    const title = this.getNodeParameter("title", "New Spreadsheet");

    this.logger.info("Creating new Google Spreadsheet", {
      title,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.create({
          requestBody: {
            properties: {
              title,
            },
          },
        });
      },
      maxRetries,
      retryDelay
    );

    return {
      success: true,
      spreadsheetId: response.data.spreadsheetId,
      properties: response.data.properties,
      spreadsheetUrl: response.data.spreadsheetUrl,
    };
  },

  /**
   * Normalize data to 2D array format
   */
  normalizeData(data) {
    if (!Array.isArray(data)) {
      throw new Error("Data must be an array");
    }

    if (data.length === 0) {
      return [];
    }

    // If first element is an array, assume it's already 2D
    if (Array.isArray(data[0])) {
      return data;
    }

    // If first element is an object, convert to 2D array
    if (typeof data[0] === "object" && data[0] !== null) {
      const headers = Object.keys(data[0]);
      const rows = [headers];

      for (const obj of data) {
        const row = headers.map((header) => obj[header] ?? "");
        rows.push(row);
      }

      return rows;
    }

    // Single row of values
    return [data];
  },

  /**
   * Convert JSON data to sheet data format for batchUpdate
   * Handles both objects (single row) and arrays (multiple rows)
   */
  convertJsonToSheetData(jsonData, sheetName) {
    const data = [];

    if (Array.isArray(jsonData)) {
      // If it's already a 2D array, convert each row to cell updates
      if (jsonData.length > 0 && Array.isArray(jsonData[0])) {
        for (let rowIdx = 0; rowIdx < jsonData.length; rowIdx++) {
          const row = jsonData[rowIdx];
          for (let colIdx = 0; colIdx < row.length; colIdx++) {
            const cellRef = `${sheetName}!${this.indexToColumnLetter(colIdx)}${rowIdx + 1}`;
            data.push({
              range: cellRef,
              values: [[row[colIdx]]],
            });
          }
        }
      } else {
        // Array of objects - convert to rows
        const rows = this.convertJsonToRows(jsonData);
        for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
          const row = rows[rowIdx];
          for (let colIdx = 0; colIdx < row.length; colIdx++) {
            const cellRef = `${sheetName}!${this.indexToColumnLetter(colIdx)}${rowIdx + 1}`;
            data.push({
              range: cellRef,
              values: [[row[colIdx]]],
            });
          }
        }
      }
    } else if (typeof jsonData === "object" && jsonData !== null) {
      // Single object - convert to single row
      const values = Object.values(jsonData);
      for (let colIdx = 0; colIdx < values.length; colIdx++) {
        const cellRef = `${sheetName}!${this.indexToColumnLetter(colIdx)}1`;
        data.push({
          range: cellRef,
          values: [[values[colIdx]]],
        });
      }
    }

    return data;
  },

  /**
   * Convert JSON data to 2D array rows
   * Handles both objects (single row) and arrays (multiple rows)
   */
  convertJsonToRows(jsonData) {
    if (Array.isArray(jsonData)) {
      // If it's already a 2D array, return as-is
      if (jsonData.length > 0 && Array.isArray(jsonData[0])) {
        return jsonData;
      }
      
      // Array of objects - convert to rows
      if (jsonData.length > 0 && typeof jsonData[0] === "object" && jsonData[0] !== null) {
        const headers = Object.keys(jsonData[0]);
        const rows = [headers];
        
        for (const obj of jsonData) {
          const row = headers.map((header) => obj[header] ?? "");
          rows.push(row);
        }
        
        return rows;
      }
      
      // Array of primitives - return as single row
      return [jsonData];
    } else if (typeof jsonData === "object" && jsonData !== null) {
      // Single object - convert to single row with values
      const values = Object.values(jsonData);
      return [values];
    }

    return [];
  },

  /**
   * Convert column index to letter (0=A, 1=B, 26=AA, etc.)
   */
  indexToColumnLetter(index) {
    let letter = '';
    let num = index + 1;
    
    while (num > 0) {
      num--;
      letter = String.fromCharCode(65 + (num % 26)) + letter;
      num = Math.floor(num / 26);
    }
    
    return letter;
  },

  /**
   * Retry request with exponential backoff
   */
  async retryRequest(requestFn, maxRetries, retryDelay) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;

        // Don't retry on auth errors
        if (error.status === 401 || error.status === 403) {
          throw error;
        }

        // Retry on rate limit or server errors
        if ((error.status === 429 || error.status >= 500) && attempt < maxRetries) {
          const delay = retryDelay * Math.pow(2, attempt);
          this.logger.warn(`Request failed, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries}): ${error.message}`);
          await this.sleep(delay);
          continue;
        }

        if (attempt < maxRetries) {
          const delay = retryDelay * Math.pow(2, attempt);
          this.logger.warn(`Request failed, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries}): ${error.message}`);
          await this.sleep(delay);
          continue;
        }
      }
    }

    throw lastError;
  },

  /**
   * Resolve template expressions in values
   */
  resolveValue(value, data) {
    if (typeof value !== "string") {
      return value;
    }

    return value.replace(/\{\{json\.([^}]+)\}\}/g, (match, path) => {
      const keys = path.split(".");
      let result = data;

      for (const key of keys) {
        if (result && typeof result === "object" && key in result) {
          result = result[key];
        } else {
          return match;
        }
      }

      return result !== undefined ? result : match;
    });
  },

  /**
   * Sleep utility for retry delays
   */
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  /**
   * Load options for dynamic fields
   */
  loadOptions: {
    /**
     * Get list of available operations
     */
    async getOperations() {
      return [
        {
          name: "Read",
          value: "read",
          description: "Read data from a sheet",
        },
        {
          name: "Write",
          value: "write",
          description: "Write data to a sheet (overwrites existing)",
        },
        {
          name: "Append",
          value: "append",
          description: "Append data to the end of a sheet",
        },
        {
          name: "Update",
          value: "update",
          description: "Update specific cells",
        },
        {
          name: "Clear",
          value: "clear",
          description: "Clear a range of cells",
        },
        {
          name: "Create Sheet",
          value: "createSheet",
          description: "Create a new sheet",
        },
        {
          name: "Delete Sheet",
          value: "deleteSheet",
          description: "Delete a sheet",
        },
        {
          name: "Get Sheet Info",
          value: "getSheetInfo",
          description: "Get information about sheets in a spreadsheet",
        },
        {
          name: "Create Spreadsheet",
          value: "create",
          description: "Create a new spreadsheet file",
        },
      ];
    },

    /**
     * Get list of spreadsheets for autocomplete
     * Uses Sheets API instead of Drive API to avoid permission issues
     */
    async getSpreadsheets() {
      try {
        // Get credentials
        let credentials = null;
        let credentialType = null;

        // Try OAuth2 core credential
        try {
          credentials = await this.getCredentials("googleOAuth2");
          if (credentials && credentials.clientId && credentials.clientSecret) {
            credentialType = "oauth2";
          }
        } catch (error) {
          // OAuth2 credential not available
        }

        if (!credentials || !credentialType) {
          return [
            {
              name: "No credentials configured",
              value: "",
              description: "Please configure Google Sheets credentials first",
            },
          ];
        }

        // Create auth using global googleOAuth2 credentials
        let auth;
        if (credentialType === "oauth2") {
          auth = new google.auth.OAuth2(
            credentials.clientId,
            credentials.clientSecret
          );
          auth.setCredentials({
            access_token: credentials.accessToken,
            refresh_token: credentials.refreshToken,
          });
        } else {
          return [];
        }

        // Try using Drive API first (if user has Drive scope)
        try {
          const driveClient = google.drive({ version: "v3", auth });

          const response = await driveClient.files.list({
            q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
            spaces: "drive",
            fields: "files(id,name,modifiedTime)",
            pageSize: 100,
            orderBy: "modifiedTime desc",
          });

          const spreadsheets = (response.data.files || []).map((file) => ({
            name: file.name,
            value: file.id,
            description: `Modified: ${new Date(file.modifiedTime).toLocaleDateString()}`,
          }));

          return spreadsheets;
        } catch (driveError) {
          // If Drive API fails due to permissions, return empty list with helpful message
          if (driveError.message && driveError.message.includes("Insufficient Permission")) {
            return [
              {
                name: "Permission required",
                value: "",
                description: "Add Google Drive scope to your credentials to list spreadsheets",
              },
            ];
          }
          throw driveError;
        }
      } catch (error) {
        console.error("Error getting spreadsheets:", error);
        return [
          {
            name: "Error loading spreadsheets",
            value: "",
            description: "Please enter the spreadsheet ID manually",
          },
        ];
      }
    },

    /**
     * Get list of sheets in a spreadsheet
     */
    async getSheets() {
      try {
        const spreadsheetId = this.getNodeParameter("spreadsheetId");

        if (!spreadsheetId) {
          return [
            {
              name: "Select a spreadsheet first",
              value: "",
              description: "Choose a spreadsheet to see available sheets",
            },
          ];
        }

        // Get credentials
        let credentials = null;
        let credentialType = null;

        try {
          credentials = await this.getCredentials("googleOAuth2");
          if (credentials && credentials.clientId && credentials.clientSecret) {
            credentialType = "oauth2";
          }
        } catch (error) {
          // OAuth2 credential not available
        }

        if (!credentials || !credentialType) {
          return [
            {
              name: "No credentials configured",
              value: "",
              description: "Please configure Google Sheets credentials first",
            },
          ];
        }

        // Create auth
        let auth;
        if (credentialType === "oauth2") {
          auth = new google.auth.OAuth2(
            credentials.clientId,
            credentials.clientSecret
          );
          auth.setCredentials({
            access_token: credentials.accessToken,
            refresh_token: credentials.refreshToken,
          });
        } else {
          return [];
        }

        // Get sheets from spreadsheet
        const sheetsClient = google.sheets({ version: "v4", auth });

        const response = await sheetsClient.spreadsheets.get({
          spreadsheetId,
          fields: "sheets(properties(title,sheetId))",
        });

        const sheets = (response.data.sheets || []).map((sheet) => ({
          name: sheet.properties.title,
          value: sheet.properties.title,
          description: `Sheet ID: ${sheet.properties.sheetId}`,
        }));

        return sheets.length > 0 ? sheets : [
          {
            name: "No sheets found",
            value: "",
            description: "This spreadsheet has no sheets",
          },
        ];
      } catch (error) {
        console.error("Error getting sheets:", error);
        return [
          {
            name: "Error loading sheets",
            value: "",
            description: "Please enter the sheet name manually",
          },
        ];
      }
    },

    /**
     * Get list of columns from a sheet for column mapping
     */
    async getSheetColumns() {
      try {
        const spreadsheetId = this.getNodeParameter("spreadsheetId");
        const sheetName = this.getNodeParameter("sheetName");

        if (!spreadsheetId || !sheetName) {
          return [];
        }

        // Get credentials
        let credentials = null;
        let credentialType = null;

        try {
          credentials = await this.getCredentials("googleOAuth2");
          if (credentials && credentials.clientId && credentials.clientSecret) {
            credentialType = "oauth2";
          }
        } catch (error) {
          // OAuth2 credential not available
        }

        if (!credentials || !credentialType) {
          return [];
        }

        // Create auth
        let auth;
        if (credentialType === "oauth2") {
          auth = new google.auth.OAuth2(
            credentials.clientId,
            credentials.clientSecret
          );
          auth.setCredentials({
            access_token: credentials.accessToken,
            refresh_token: credentials.refreshToken,
          });
        } else {
          return [];
        }

        // Get first row (headers) from sheet
        const sheetsClient = google.sheets({ version: "v4", auth });

        const response = await sheetsClient.spreadsheets.values.get({
          spreadsheetId,
          range: `${sheetName}!1:1`,
        });

        const headers = response.data.values?.[0] || [];

        if (headers.length === 0) {
          return [
            {
              name: "No columns found",
              value: "",
              displayName: "No columns",
              description: "No headers found in the first row of the sheet",
              type: "expression",
            },
          ];
        }

        // Convert headers to columnsMap format
        return headers
          .filter((header) => header && header.trim())
          .map((header) => ({
            name: header,
            value: header,
            displayName: header,
            description: `Column: ${header}`,
            type: "expression",
            placeholder: `Enter value for ${header}...`,
          }));
      } catch (error) {
        console.error("Error getting sheet columns:", error);
        return [
          {
            name: "Error loading columns",
            value: "",
            displayName: "Error",
            description: `Failed to load columns: ${error.message}`,
            type: "expression",
          },
        ];
      }
    },
  },
};

module.exports = GoogleSheetsNode;
