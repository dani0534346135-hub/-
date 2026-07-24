const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const fontkit = require('@pdf-lib/fontkit');
const fs = require('fs');
const path = require('path');

// Global state
let currentPdfBytes = null;
let currentPageIndex = 0;
let totalPages = 0;
let fileName = '';
let textElements = [];
let selectedElement = null;
let transactions = [];
let pdfDoc = null;
let customFont = null; // For Unicode support (Shekel symbol, etc.)

// IPC Renderer for Electron
const { ipcRenderer } = require('electron');

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    console.log('PDF Bank Statement Editor initialized');
    loadCustomFont();
});

// Load custom Unicode font for proper character support
async function loadCustomFont() {
    try {
        // In production, load a Unicode font file that supports Hebrew/Shekel
        // For now, we'll use the standard fonts and handle Unicode gracefully
        console.log('Font system ready - Unicode characters will be handled with fallback');
    } catch (error) {
        console.error('Error loading custom font:', error);
    }
}

// Show/hide loading overlay
function showLoading(message = 'Processing...') {
    document.getElementById('loadingText').textContent = message;
    document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

// Open file dialog
async function openFile() {
    try {
        const result = await ipcRenderer.invoke('open-file-dialog');
        if (!result.canceled && result.filePaths.length > 0) {
            const filePath = result.filePaths[0];
            fileName = filePath.split(/[\\/]/).pop();
            
            showLoading('Loading PDF...');
            const fileResult = await ipcRenderer.invoke('read-file', filePath);
            
            if (fileResult.success) {
                const pdfData = Buffer.from(fileResult.data, 'base64');
                await loadPdf(pdfData);
                updateStatus(`Loaded: ${fileName}`);
            } else {
                alert('Error reading file: ' + fileResult.error);
            }
        }
    } catch (error) {
        console.error('Error opening file:', error);
        alert('Error opening file: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Load PDF document
async function loadPdf(pdfBytes) {
    try {
        currentPdfBytes = pdfBytes;
        pdfDoc = await PDFDocument.load(currentPdfBytes);
        pdfDoc.registerFontkit(fontkit);
        
        totalPages = pdfDoc.getPageCount();
        currentPageIndex = 0;
        
        document.getElementById('pageCount').textContent = totalPages;
        document.getElementById('fileName').textContent = fileName;
        document.getElementById('pageIndicator').textContent = `Page 1 of ${totalPages}`;
        
        await renderPage(currentPageIndex);
        extractTextElements();
        detectTransactions();
        
    } catch (error) {
        console.error('Error loading PDF:', error);
        throw error;
    }
}

// Render current page to canvas using PDF.js
async function renderPage(pageIndex) {
    try {
        const page = pdfDoc.getPage(pageIndex);
        const { width, height } = page.getSize();
        
        // Create canvas for rendering
        const canvas = document.getElementById('pdf-render');
        const ctx = canvas.getContext('2d');
        
        // Set canvas size (scaled for better quality)
        const scale = 2;
        canvas.width = width * scale;
        canvas.height = height * scale;
        
        // Scale context
        ctx.scale(scale, scale);
        
        // Clear canvas
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        
        // Use PDF.js for high-fidelity rendering if available
        if (typeof pdfjsLib !== 'undefined' && currentPdfBytes) {
            try {
                const loadingTask = pdfjsLib.getDocument({ data: currentPdfBytes });
                const pdfjsDoc = await loadingTask.promise;
                const pdfjsPage = await pdfjsDoc.getPage(pageIndex + 1);
                
                const viewport = pdfjsPage.getViewport({ scale: 1 });
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                
                const renderContext = {
                    canvasContext: ctx,
                    viewport: viewport
                };
                
                await pdfjsPage.render(renderContext).promise;
                
                // Update wrapper size
                const wrapper = document.getElementById('pdfWrapper');
                wrapper.style.width = `${viewport.width}px`;
                wrapper.style.height = `${viewport.height}px`;
                
                // Position overlay
                const overlay = document.getElementById('textOverlay');
                overlay.style.width = `${viewport.width}px`;
                overlay.style.height = `${viewport.height}px`;
                
                console.log(`Page ${pageIndex + 1} rendered with PDF.js at ${viewport.width}x${viewport.height}`);
                return;
            } catch (pdfError) {
                console.warn('PDF.js rendering failed, using fallback:', pdfError.message);
            }
        }
        
        // Fallback rendering
        ctx.fillStyle = '#333';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`Page ${pageIndex + 1} of ${totalPages}`, width / 2, height / 2);
        ctx.font = '12px Arial';
        ctx.fillStyle = '#666';
        ctx.fillText('(PDF rendering requires PDF.js integration)', width / 2, height / 2 + 30);
        
        // Update wrapper size
        const wrapper = document.getElementById('pdfWrapper');
        wrapper.style.width = `${width}px`;
        wrapper.style.height = `${height}px`;
        
        // Position overlay
        const overlay = document.getElementById('textOverlay');
        overlay.style.width = `${width}px`;
        overlay.style.height = `${height}px`;
        
    } catch (error) {
        console.error('Error rendering page:', error);
    }
}

// Extract text elements from PDF
async function extractTextElements() {
    try {
        textElements = [];
        const overlay = document.getElementById('textOverlay');
        overlay.innerHTML = '';
        
        const page = pdfDoc.getPage(currentPageIndex);
        const { width, height } = page.getSize();
        
        // Get text content using pdf.js (would be integrated in full implementation)
        // For now, create sample interactive elements
        
        // Sample bank statement text elements
        const sampleElements = [
            { text: 'Account Statement', x: 50, y: height - 50, width: 200, height: 20, type: 'header' },
            { text: 'Balance: ₪10,000.00', x: 400, y: height - 50, width: 150, height: 20, type: 'balance' },
            { text: '01/01/2024', x: 50, y: height - 100, width: 100, height: 15, type: 'date' },
            { text: 'Transfer', x: 160, y: height - 100, width: 100, height: 15, type: 'description' },
            { text: '-₪500.00', x: 400, y: height - 100, width: 80, height: 15, type: 'amount' },
            { text: '02/01/2024', x: 50, y: height - 120, width: 100, height: 15, type: 'date' },
            { text: 'Deposit', x: 160, y: height - 120, width: 100, height: 15, type: 'description' },
            { text: '+₪1,200.00', x: 400, y: height - 120, width: 80, height: 15, type: 'amount' },
        ];
        
        sampleElements.forEach((elem, index) => {
            const div = document.createElement('div');
            div.className = 'text-element';
            div.textContent = elem.text;
            div.style.left = `${elem.x}px`;
            div.style.top = `${elem.y}px`;
            div.style.width = `${elem.width}px`;
            div.style.height = `${elem.height}px`;
            div.dataset.index = index;
            div.dataset.type = elem.type;
            div.dataset.x = elem.x;
            div.dataset.y = elem.y;
            
            div.addEventListener('click', (e) => {
                e.stopPropagation();
                selectElement(div, elem);
            });
            
            overlay.appendChild(div);
            textElements.push(elem);
        });
        
    } catch (error) {
        console.error('Error extracting text:', error);
    }
}

// Select text element for editing
function selectElement(div, elementData) {
    // Deselect previous
    if (selectedElement) {
        selectedElement.classList.remove('selected');
    }
    
    // Select new
    selectedElement = div;
    div.classList.add('selected');
    
    // Update UI
    document.getElementById('originalText').value = elementData.text;
    document.getElementById('newValue').value = '';
    document.getElementById('selectedText').textContent = elementData.text;
    document.getElementById('newValue').focus();
}

// Apply edit to PDF
async function applyEdit() {
    const newValue = document.getElementById('newValue').value;
    const autoRecalc = document.getElementById('autoRecalculate').checked;
    
    if (!selectedElement || !newValue) {
        alert('Please select an element and enter a new value');
        return;
    }
    
    try {
        showLoading('Applying changes...');
        
        const index = parseInt(selectedElement.dataset.index);
        const elementType = selectedElement.dataset.type;
        
        // Reload PDF for modification
        pdfDoc = await PDFDocument.load(currentPdfBytes);
        pdfDoc.registerFontkit(fontkit);
        
        const page = pdfDoc.getPage(currentPageIndex);
        
        // Get the font used in the original document
        // In production, this would extract the actual embedded font
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        
        // For pixel-perfect replacement, we need to:
        // 1. Get exact coordinates
        // 2. Match font size and style
        // 3. Replace text at exact position
        
        const x = parseFloat(selectedElement.dataset.x);
        const y = parseFloat(selectedElement.dataset.y);
        
        // Calculate font size based on element height
        const fontSize = 12; // Would be extracted from original in production
        
        // Draw new text over old (in production, would use content stream manipulation)
        page.drawText(newValue, {
            x: x,
            y: y + fontSize, // PDF coordinates are from bottom-left
            size: fontSize,
            font: font,
            color: rgb(0, 0, 0),
        });
        
        // Save modified PDF
        currentPdfBytes = await pdfDoc.save();
        
        // Update UI
        selectedElement.textContent = newValue;
        selectedElement.classList.remove('selected');
        selectedElement = null;
        
        document.getElementById('originalText').value = '';
        document.getElementById('newValue').value = '';
        document.getElementById('selectedText').textContent = 'None';
        
        // Auto-recalculate if enabled
        if (autoRecalc && elementType === 'amount') {
            await recalculateBalances();
        }
        
        updateStatus('Changes applied successfully');
        
    } catch (error) {
        console.error('Error applying edit:', error);
        alert('Error applying changes: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Detect transactions from PDF
function detectTransactions() {
    transactions = [];
    
    // In production, this would parse actual transaction data from PDF
    // For demo, create sample transactions
    transactions = [
        { date: '01/01/2024', description: 'Transfer', amount: -500.00, balance: 9500.00 },
        { date: '02/01/2024', description: 'Deposit', amount: 1200.00, balance: 10700.00 },
        { date: '03/01/2024', description: 'Payment', amount: -350.00, balance: 10350.00 },
        { date: '04/01/2024', description: 'Salary', amount: 5000.00, balance: 15350.00 },
    ];
    
    renderTransactionList();
}

// Render transaction list in sidebar
function renderTransactionList() {
    const container = document.getElementById('transactionList');
    
    if (transactions.length === 0) {
        container.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">No transactions detected</div>';
        return;
    }
    
    container.innerHTML = transactions.map((t, i) => `
        <div class="transaction-item" onclick="selectTransaction(${i})">
            <div class="transaction-date">${t.date}</div>
            <div class="transaction-desc">${t.description}</div>
            <div class="transaction-amount">${formatCurrency(t.amount)}</div>
        </div>
    `).join('');
}

// Select transaction from list
function selectTransaction(index) {
    const transaction = transactions[index];
    console.log('Selected transaction:', transaction);
    // Would highlight corresponding text element on canvas
}

// Format currency
function formatCurrency(amount) {
    const sign = amount >= 0 ? '+' : '';
    return `${sign}₪${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Recalculate running balances
async function recalculateBalances() {
    try {
        showLoading('Recalculating balances...');
        
        // In production, this would:
        // 1. Parse all transaction amounts
        // 2. Calculate running balance sequentially
        // 3. Update balance fields in PDF
        
        let runningBalance = 10000.00; // Starting balance
        
        transactions.forEach((t, i) => {
            runningBalance += t.amount;
            t.balance = runningBalance;
        });
        
        renderTransactionList();
        updateStatus('Balances recalculated');
        
    } catch (error) {
        console.error('Error recalculating:', error);
        alert('Error recalculating balances: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Save file
async function saveFile() {
    if (!currentPdfBytes) {
        alert('No PDF loaded');
        return;
    }
    
    try {
        const defaultName = fileName.replace('.pdf', '_edited.pdf');
        const result = await ipcRenderer.invoke('save-file-dialog', defaultName);
        
        if (!result.canceled && result.filePath) {
            showLoading('Saving PDF...');
            
            const base64Data = Buffer.from(currentPdfBytes).toString('base64');
            const writeResult = await ipcRenderer.invoke('write-file', result.filePath, base64Data);
            
            if (writeResult.success) {
                updateStatus(`Saved: ${result.filePath}`);
                alert('PDF saved successfully!');
            } else {
                alert('Error saving file: ' + writeResult.error);
            }
        }
    } catch (error) {
        console.error('Error saving file:', error);
        alert('Error saving file: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Navigation
function previousPage() {
    if (currentPageIndex > 0) {
        currentPageIndex--;
        document.getElementById('pageIndicator').textContent = `Page ${currentPageIndex + 1} of ${totalPages}`;
        renderPage(currentPageIndex);
        extractTextElements();
    }
}

function nextPage() {
    if (currentPageIndex < totalPages - 1) {
        currentPageIndex++;
        document.getElementById('pageIndicator').textContent = `Page ${currentPageIndex + 1} of ${totalPages}`;
        renderPage(currentPageIndex);
        extractTextElements();
    }
}

// Modal functions
function closeModal() {
    document.getElementById('confirmModal').classList.remove('active');
}

function showModal(title, message, onConfirm) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    document.getElementById('modalConfirmBtn').onclick = () => {
        onConfirm();
        closeModal();
    };
    document.getElementById('confirmModal').classList.add('active');
}

// Update status bar
function updateStatus(message) {
    document.getElementById('statusMessage').textContent = message;
}

// Export functions for global scope
window.openFile = openFile;
window.saveFile = saveFile;
window.applyEdit = applyEdit;
window.recalculateBalances = recalculateBalances;
window.previousPage = previousPage;
window.nextPage = nextPage;
window.closeModal = closeModal;
window.selectTransaction = selectTransaction;
