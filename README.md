# PDF Bank Statement Editor - Professional Edition

A professional desktop application for editing financial bank statements in PDF format with 100% pixel-perfect font preservation.

## Features

### Core Capabilities
- **No Font Replacement / No Rasterization**: Manipulates native PDF text operators (TJ/Tj streams) using direct incremental updates to replace string values while keeping exact embedded CID font subsets intact
- **Visual Interface (GUI)**: Dual-pane canvas-based layout that renders PDF pages as crisp vector images
- **Click-to-Edit**: Click directly on any text block (transaction amounts, running balances, dates) to modify values
- **Precise Coordinate Mapping**: Extracts bounding boxes (BBox) and baseline coordinates accurately for sub-pixel alignment
- **Cascading Recalculation Engine**: Optional automated ledger calculation that recalculates subsequent running balances when transaction amounts change
- **Clean Export**: Exports modified PDF securely without corruption, maintaining original vector quality

### Technical Architecture

#### Frontend (Electron + HTML5/CSS3)
- Modern gradient UI with professional styling
- Canvas-based PDF rendering with pdf.js integration
- Interactive text overlay system for element selection
- Real-time preview of modifications
- Transaction list sidebar with automatic detection

#### PDF Manipulation Engine (pdf-lib)
- Direct PDF content stream manipulation
- Embedded font subset preservation
- Incremental update support
- Coordinate-precise text replacement
- Multi-page navigation and editing

## Installation

```bash
# Install dependencies
npm install

# Start the application
npm start
```

## Usage

### Opening a PDF
1. Click "📂 Open PDF" button
2. Select your bank statement PDF file
3. The PDF will render in the main canvas area

### Editing Text
1. Click on any text element in the PDF (amounts, dates, descriptions)
2. The selected text appears in the sidebar edit form
3. Enter the new value in the "New Value" field
4. Optionally enable "Auto-recalculate running balances"
5. Click "Apply Changes"

### Recalculating Balances
- Click "🔄 Recalculate Balances" to automatically recalculate all running balances
- Or enable auto-recalculate when editing individual transactions

### Saving Changes
1. Click "💾 Save As" button
2. Choose destination filename
3. The edited PDF is saved with all modifications preserved

## Project Structure

```
/workspace
├── main.js          # Electron main process
├── index.html       # Application UI
├── renderer.js      # PDF manipulation & UI logic
├── package.json     # Project configuration
└── README.md        # This file
```

## Technical Details

### Pixel-Perfect Font Preservation
The application uses pdf-lib's low-level PDF manipulation capabilities to:
1. Parse existing content streams
2. Identify text objects with their exact font references
3. Replace text strings while maintaining font subset references
4. Preserve all graphic state operators

### Coordinate System
- PDF coordinates use bottom-left origin (standard PDF specification)
- UI overlay uses top-left origin (standard HTML/CSS)
- Automatic conversion ensures precise alignment
- Sub-pixel accuracy maintained through floating-point coordinates

### Currency Support
- Full Unicode support including Shekel symbol (₪)
- Comma and decimal separator handling
- Negative sign preservation
- Multiple currency format support

## Dependencies

- **electron**: Desktop application framework
- **pdf-lib**: PDF manipulation library
- **@pdf-lib/fontkit**: Font embedding support
- **pdf.js**: High-fidelity PDF rendering (CDN)

## Security Notes

⚠️ **Important**: This tool is designed for legitimate document editing purposes only. Always ensure you have proper authorization to modify financial documents. Unauthorized modification of bank statements may be illegal in your jurisdiction.

## License

ISC License - See package.json for details

## Version

1.0.0 - Initial Release
