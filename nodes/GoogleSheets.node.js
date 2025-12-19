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
      type: "options",
      required: true,
      default: "read",
      description: "Operation to perform",
      options: [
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
      ],
    },

    // Common fields
    {
      displayName: "Spreadsheet ID",
      name: "spreadsheetId",
      type: "expression",
      required: true,
      default: "",
      placeholder: "1BxiMVs0XRA5nFMKUVfIrZskL1xtSnQEP2RJlklct5Zw or {{json.spreadsheetId}}",
      description: "Google Sheets spreadsheet ID (from the URL)",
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
      type: "expression",
      required: true,
      default: "Sheet1",
      placeholder: "Sheet1 or {{json.sheetName}}",
      description: "Name of the sheet to read from",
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

    // Write/Append operation fields
    {
      displayName: "Data",
      name: "data",
      type: "json",
      required: true,
      default: "[]",
      placeholder: '[["Name", "Age"], ["John", 30], ["Jane", 25]]',
      description: "Data to write/append as 2D array or array of objects",
      displayOptions: {
        show: {
          operation: ["write", "append"],
        },
      },
    },
    {
      displayName: "Starting Cell",
      name: "startingCell",
      type: "expression",
      default: "A1",
      placeholder: "A1 or {{json.startingCell}}",
      description: "Cell to start writing from (e.g., A1)",
      displayOptions: {
        show: {
          operation: ["write", "append"],
        },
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

    if (!spreadsheetId || !sheetName) {
      throw new Error("Spreadsheet ID and Sheet Name are required");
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
    const startingCell = this.resolveValue(this.getNodeParameter("startingCell", "A1"), item.json);
    const dataParam = this.getNodeParameter("data");

    if (!spreadsheetId || !sheetName) {
      throw new Error("Spreadsheet ID and Sheet Name are required");
    }

    const data = typeof dataParam === "string" ? JSON.parse(dataParam) : dataParam;
    const values = this.normalizeData(data);

    const range = `${sheetName}!${startingCell}`;

    this.logger.info("Writing to Google Sheet", {
      spreadsheetId,
      range,
      rowCount: values.length,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.update({
          spreadsheetId,
          range,
          valueInputOption: "USER_ENTERED",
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
      range,
      updatedRows: response.data.updatedRows,
      updatedColumns: response.data.updatedColumns,
      updatedCells: response.data.updatedCells,
    };
  },

  /**
   * Append data to a sheet
   */
  async appendSheet(item, sheetsClient, maxRetries, retryDelay) {
    const spreadsheetId = this.resolveValue(this.getNodeParameter("spreadsheetId"), item.json);
    const sheetName = this.resolveValue(this.getNodeParameter("sheetName"), item.json);
    const dataParam = this.getNodeParameter("data");

    if (!spreadsheetId || !sheetName) {
      throw new Error("Spreadsheet ID and Sheet Name are required");
    }

    const data = typeof dataParam === "string" ? JSON.parse(dataParam) : dataParam;
    const values = this.normalizeData(data);

    this.logger.info("Appending to Google Sheet", {
      spreadsheetId,
      sheet: sheetName,
      rowCount: values.length,
    });

    const response = await this.retryRequest(
      async () => {
        return await sheetsClient.spreadsheets.values.append({
          spreadsheetId,
          range: sheetName,
          valueInputOption: "USER_ENTERED",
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

    if (!spreadsheetId || !sheetName) {
      throw new Error("Spreadsheet ID and Sheet Name are required");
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
          requestBody: { data: requests, valueInputOption: "USER_ENTERED" },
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

    if (!spreadsheetId || !sheetName) {
      throw new Error("Spreadsheet ID and Sheet Name are required");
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
};

module.exports = GoogleSheetsNode;
